"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { TablePagination } from "@/components/table-pagination";
import { platformAuditRequest } from "@/lib/api-client";
import { canUser } from "@/lib/auth-routing";
import { useLocalization } from "@/localization/provider";
import styles from "./timeline.module.css";

const areas = { ALL: "All activity", TENANT: "Businesses (tenants)", PLATFORM_USER: "Platform operators", PLATFORM_ROLE: "Platform roles" };
const actions = { "platform.tenant.created":"Business created", "platform.tenant.updated":"Business updated",
  "platform.tenant.activated":"Business activated", "platform.tenant.suspended":"Business suspended",
  "platform.tenant.restored":"Business restored", "platform.user.invited":"Operator invited",
  "platform.user.active":"Operator activated", "platform.user.suspended":"Operator suspended",
  "platform.role.assigned":"Operator roles assigned", "platform.role.created":"Platform role created",
  "platform.role.updated":"Platform role updated", "platform.role.deleted":"Platform role deleted" };
const fields = { name:"Name", legalName:"Legal name", displayName:"Display name", timezone:"Time zone",
  code:"Code", status:"Status", catalogVerticals:"Product types", roleIds:"Assigned role IDs", permissionKeys:"Permissions" };
const initial = { area:"ALL", search:"", page:1, pageSize:10 };

function Timeline({ accessToken }) {
  const { t, language } = useLocalization();
  const [filters,setFilters] = useState(initial);
  const [search,setSearch] = useState("");
  const [result,setResult] = useState(null);
  const [error,setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setResult(null); setError("");
    platformAuditRequest(filters, { accessToken, signal:controller.signal })
      .then(data => { if (!controller.signal.aborted) setResult(data); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message || "Could not load activity."); });
    return () => controller.abort();
  }, [filters,accessToken]);
  const change = values => setFilters(prev => ({ ...prev, page:1, ...values }));
  const dates = new Intl.DateTimeFormat(language, { dateStyle:"medium", timeStyle:"short", timeZone:"Asia/Kolkata" });
  return <section className={styles.panel} aria-label={t("Platform audit log")}>
    <form className={styles.filters} onSubmit={e => { e.preventDefault(); change({search:search.trim()}); }}>
      <label>{t("Search by operator, business, role or action")}<input type="search" maxLength={100} value={search} onChange={e=>setSearch(e.target.value)} /></label>
      <label>{t("Activity type")}<select value={filters.area} onChange={e=>change({area:e.target.value,search:search.trim()})}>
        {Object.entries(areas).map(([key,label])=><option key={key} value={key}>{t(label)}</option>)}</select></label>
      <button type="submit" className="button button-primary">{t("Search")}</button>
      <button type="button" className="button button-secondary" onClick={()=>{setSearch(""); change({search:"",area:"ALL"});}}>{t("Reset filters")}</button>
    </form>
    {error ? <div role="alert"><p>{error}</p><button type="button" className="button button-secondary" onClick={()=>change({page:filters.page})}>{t("Try again")}</button></div>
      : !result ? <p role="status">{t("Loading activity…")}</p>
      : !result.items.length ? <p role="status">{t("No matching activity.")}</p>
      : <><p className={styles.note}>{t("Newest first · India Standard Time")}</p><ol className={styles.events}>
        {result.items.map(event => {
          const time = new Date(event.occurredAt);
          return <li key={event.id}><div className={styles.row}><div><small>{t(areas[event.area])}</small><h2>{t(actions[event.action] || event.action)}</h2></div>
            <time dateTime={event.occurredAt}>{Number.isFinite(time.getTime()) ? dates.format(time) : "—"}</time></div>
            <p><strong>{t("Operator")}:</strong> {event.actor || t("Not recorded")} · <strong>{t("Affected record")}:</strong> {event.target}</p>
            {event.changes.length > 0 && <details><summary>{t("Recorded changes")}</summary><dl>{event.changes.map(({field,from,to})=>
              <div key={field}><dt>{t(fields[field] || field)}</dt><dd>{from !== null && <>{t("Before")}: {from || "—"}<br/></>}{to !== null && <>{t("After")}: {to || "—"}</>}</dd></div>)}</dl></details>}
          </li>;
        })}
      </ol><TablePagination itemLabel={t("events")} page={result.page} pageSize={result.pageSize} total={result.total} totalPages={result.totalPages}
        pageSizeOptions={[10,20,50]} onPageChange={page=>change({page})} onPageSizeChange={pageSize=>change({pageSize})}/></>}
  </section>;
}

export default function AuditLogPage() {
  const { user,accessToken } = useAuth();
  return <AppShell area="platform" currentPath="/platform/audit-log" eyebrow="Platform security" title="Platform audit log"
    description="See who changed a business, operator or platform role, and when.">
    {canUser(user,"platform","platform.audit.read") && <Timeline key={user.id} accessToken={accessToken}/>}
  </AppShell>;
}
