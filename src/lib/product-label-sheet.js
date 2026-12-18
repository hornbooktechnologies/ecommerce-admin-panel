import JsBarcode from "jsbarcode";

export const PER_PAGE = 10;
export const MAX_LABELS = 200;
export const validCopies = n => Number.isInteger(Number(n)) && Number(n) >= 1 && Number(n) <= 99;

export function variantLabel(product, variant) {
  const value = variant.barcode;
  const label = { id: variant.id, name: product.name, sku: variant.sku,
    description: [variant.colorName, variant.sizeName].filter(Boolean).join(" / ") || variant.name || "",
    barcode: value, copies: 1 };
  if (!value || !String(value).trim()) return {...label, issue: "Missing barcode"};
  if (typeof value !== "string" || !/^[ -~]+$/.test(value)) return {...label, issue: "Unsupported barcode characters"};
  const target = {};
  JsBarcode(target, value, { format: "CODE128", displayValue: false });
  const bars = target.encodings.map(encoding => encoding.data).join("");
  // 84 mm of usable width, including a ten-module quiet zone on each side.
  if ((bars.length + 20) * 0.33 > 84) return {...label, issue: "Barcode too long for this label"};
  return {...label, bars};
}

const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);

function labelMarkup(row) {
  const bars = row.bars, width = bars.length + 20;
  const path = [...bars.matchAll(/1+/g)].map(m => `M${m.index+10} 0h${m[0].length}v36h-${m[0].length}z`).join("");
  return `<article><strong>${escape(row.name)}</strong><div>${escape(row.description)}</div><small>SKU: ${escape(row.sku)}</small><svg aria-hidden="true" viewBox="0 0 ${width} 36" style="width:${width*0.33/84*100}%" xmlns="http://www.w3.org/2000/svg"><path d="${path}" /></svg><code>${escape(row.barcode)}</code></article>`;
}

export function labelDocument(rows, title = "Product labels", language = "en") {
  const count = rows.reduce((n,r) => n + Number(r.copies), 0);
  if (!count || count > MAX_LABELS || rows.some(r => !validCopies(r.copies) || r.issue || !r.bars)) throw new Error("Invalid label selection");
  const labels = rows.flatMap(row => Array(Number(row.copies)).fill(labelMarkup(row)));
  const sheets = [];
  for (let i=0; i<labels.length; i+=PER_PAGE) sheets.push('<section>'+labels.slice(i,i+PER_PAGE).join("")+'</section>');
  return `<!doctype html><html lang="${escape(language)}"><meta charset="utf-8"><title>${escape(title)}</title><style>
    @page{size:A4 portrait;margin:10mm}*{box-sizing:border-box}
    body{margin:0;background:#dedede;color:#121212;font-family:Arial,sans-serif}
    section{container-type:inline-size;background:white;width:min(100%,190mm);margin:0 auto 12px;aspect-ratio:190/276;display:grid;align-content:start;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:19.5%;gap:.5% 1%}
    article{border:1px dashed #aaa;padding:2cqw;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;overflow:hidden;overflow-wrap:anywhere;font-size:1.7cqw;line-height:1.15}
    strong,article div,small{max-width:100%;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
    strong{font-size:2.1cqw}small{font-size:1.6cqw;margin-top:.5cqw}svg{display:block;flex:none;margin:1cqw 0 .4cqw}code{white-space:pre;font-size:1.7cqw}
    @media print{body{background:white}section{width:190mm;height:276mm;margin:0;break-after:page}section:last-child{break-after:auto}article{break-inside:avoid}}
    </style>${sheets.join("")}</html>`;
}
