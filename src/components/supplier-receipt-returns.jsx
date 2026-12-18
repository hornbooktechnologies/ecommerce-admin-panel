"use client";

import {useRef,useState} from "react";
import {postSupplierReturnRequest} from "@/lib/api-client";
import {useLocalization} from "@/localization/provider";

const sourceLabel={AVAILABLE:"Available stock",QUARANTINED:"Quarantined stock"};
const rounded=n=>Number(n.toFixed(6));

export function SupplierReceiptReturns({order,tenantId,accessToken,canReturn,reload}) {
  const {t}=useLocalization();
  const [draft,setDraft]=useState(null),[review,setReview]=useState(false),[busy,setBusy]=useState(false);
  const [error,setError]=useState(""),[notice,setNotice]=useState("");
  const lock=useRef(false);
  function start(r) {
    setDraft({id:r.id,expected:r.returned,stockSource:"AVAILABLE",quantity:"",reason:"",serials:[],key:crypto.randomUUID()});
    setReview(false);setError("");setNotice("");
  }
  async function confirm() {
    if(lock.current||!review)return;
    lock.current=true;setBusy(true);setError("");
    try {
      await postSupplierReturnRequest(order.id,{receiptItemId:draft.id,requestKey:draft.key,quantity:Number(draft.quantity),
        stockSource:draft.stockSource,expectedReturned:Number(draft.expected),reason:draft.reason.trim(),serialNumbers:draft.serials},accessToken,tenantId);
      setDraft(null);setReview(false);setNotice(t("Supplier return recorded."));
      try {await reload();} catch {setError(t("Reopen this order to refresh the receipt history."));}
    } catch(e){setError(e.message);}
    finally{lock.current=false;setBusy(false);}
  }
  if(!order.receipts?.length)return null;
  return <section aria-label={t("Supplier returns")} className="procurement-order-notes">
    <h3>{t("Receipts and supplier returns")}</h3>
    {order.receipts.map(r=>{
      const line=order.items.find(i=>i.id===r.lineId);
      const active=draft?.id===r.id;
      const max=Number((Number(r.accepted)-Number(r.returned)).toFixed(6));
      const source=active?draft.stockSource:"AVAILABLE";
      const limit=Math.min(max,r.stock?.limits[source] ?? 0);
      const quantity=active?Number(draft.quantity):0;
      const valid=quantity>0 && quantity<=limit && !!draft?.reason.trim();
      const used=new Set(r.history.flatMap(h=>h.serials));
      return <section key={r.id} className="catalog-fieldset">
        <h4>{r.number} · {line?.productName} · {line?.sku}</h4>
        <p>{t("Received")}: {Number(r.accepted)} · {t("Returned")}: {Number(r.returned)}{r.lot && <> · {t("Batch")}: {r.lot}</>}</p>
        {!!r.history.length && <ul>{r.history.map(h=><li key={h.id}>{new Date(h.createdAt).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"})} · {Number(h.quantity)} · {t(sourceLabel[h.stockSource || "AVAILABLE"])} · {h.reason}{h.serials.length>0 && <> · {h.serials.join(", ")}</>}</li>)}</ul>}
        {canReturn && !draft && max>0 && !r.stock && <p>{t("Original stock could not be identified.")}</p>}
        {canReturn && !draft && max>0 && r.stock && <button type="button" className="button button-secondary" onClick={()=>start(r)}>{t("Return to supplier")}</button>}
        {active && !review && <form onSubmit={e=>{e.preventDefault();if(!valid)return;setReview(true);setError("");}}>
          <div className="form-grid">
            <label className="form-field"><span>{t("Return from")}</span><select value={source} onChange={e=>setDraft({...draft,stockSource:e.target.value,quantity:"",serials:[]})}>
              {Object.entries(sourceLabel).map(([key,label])=><option key={key} value={key}>{t(label)}</option>)}
            </select><small>{t("Returnable from this source")}: {r.serials.length?Math.min(limit,r.stock.eligibleSerials[source].filter(s=>!used.has(s)).length):limit}</small></label>
            {r.serials.length ? <fieldset className="catalog-span-2"><legend>{t("Select serial numbers")}</legend>
              {r.stock.eligibleSerials[source].filter(s=>!used.has(s)).map(s=><label key={s} style={{display:"block",overflowWrap:"anywhere"}}><input type="checkbox" disabled={!draft.serials.includes(s) && draft.serials.length>=limit} checked={draft.serials.includes(s)} onChange={e=>{
                const serials=e.target.checked?[...draft.serials,s]:draft.serials.filter(x=>x!==s);setDraft({...draft,serials,quantity:String(serials.length)});
              }}/> {s}</label>)}</fieldset> :
            <label className="form-field"><span>{t("Return quantity")}</span><input type="number" required min="0.000001" max={limit} step="0.000001" value={draft.quantity} onChange={e=>setDraft({...draft,quantity:e.target.value})}/></label>}
            <label className="form-field"><span>{t("Reason for return")}</span><input required maxLength={500} value={draft.reason} onChange={e=>setDraft({...draft,reason:e.target.value})}/></label>
          </div>
          <div className="page-actions"><button className="button button-secondary" type="button" onClick={()=>setDraft(null)}>{t("Cancel")}</button>
            <button className="button button-primary" disabled={!valid} type="submit">{t("Review return")}</button></div>
        </form>}
        {active && review && <div><p>{t("Confirm return to {supplier} from {warehouse}.",{supplier:order.supplierName,warehouse:order.warehouseName})}</p>
          <p>{t("Return quantity")}: {draft.quantity} · {draft.reason}{draft.serials.length>0 && <> · {draft.serials.join(", ")}</>}</p>
          <p>{t("Return from")}: <strong>{t(sourceLabel[source])}</strong></p>
          <fieldset className="catalog-fieldset"><legend>{t("Warehouse stock: before → after")}</legend>
            {[["On hand",r.stock.onHand,quantity],["Available stock",r.stock.available,source==="AVAILABLE"?quantity:0],
              ["Quarantined stock",r.stock.quarantined,source==="QUARANTINED"?quantity:0]].map(([label,before,decrease])=>
              <p key={label}>{t(label)}: {before} → <strong>{rounded(before-decrease)}</strong></p>)}
          </fieldset>
          <p>{t("Stock will decrease. No refund or tax note will be issued.")}</p>
          <div className="page-actions"><button className="button button-secondary" type="button" disabled={busy} onClick={()=>{setReview(false);setError("");}}>{t("Back")}</button>
          <button className="button button-danger" type="button" disabled={busy} onClick={confirm}>{t("Confirm supplier return")}</button></div></div>}
      </section>;
    })}
    {notice && <p role="status">{notice}</p>}{error && <p role="alert" className="form-error">{error}</p>}
  </section>;
}
