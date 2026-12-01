import { spawn, spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

// Leave the user's active Node version alone; only Next and its children use this runtime.
const compatible = (version) => {
  const match = /^v?(\d+)\.(\d+)\.\d+$/.exec(version);
  return match && (+match[1] > 20 || (+match[1] === 20 && +match[2] >= 9));
};

function selectRuntime() {
  if (compatible(process.versions.node)) return process.execPath;
  const windows = process.platform === "win32";
  const root = windows ? process.env.NVM_HOME : process.env.NVM_DIR && path.join(process.env.NVM_DIR, "versions", "node");
  if (root) {
    let versions = [];
    try { versions = readdirSync(root).filter(compatible); } catch { /* Missing nvm installation. */ }
    versions.sort((a,b) => b.localeCompare(a,"en",{numeric:true}));
    for (const version of versions) {
      const executable = path.join(root, version, windows ? "node.exe" : "bin/node");
      const probe = spawnSync(executable, ["--version"], {encoding:"utf8", windowsHide:true});
      if (probe.status === 0 && compatible(probe.stdout.trim())) return executable;
    }
  }
  console.error("Admin: Next.js needs Node >=20.9.0. Install a compatible version with nvm (no global switch needed), or run npm with Node >=20.9.0.");
  process.exit(1);
}

const node = selectRuntime();
const cli = createRequire(import.meta.url).resolve("next/dist/bin/next");
const env = { ...process.env };
const pathKey = Object.keys(env).find(key => key.toLowerCase() === "path") || "PATH";
env[pathKey] = path.dirname(node) + path.delimiter + (env[pathKey] || "");
const child = spawn(node, [cli, ...process.argv.slice(2)], { env, stdio:"inherit" });
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => child.kill(signal));
child.once("error", error => { console.error("Admin: could not launch Next.js:", error.message); process.exitCode = 1; });
child.once("exit", (code, signal) => { process.exitCode = code ?? (signal === "SIGINT" ? 130 : 1); });
