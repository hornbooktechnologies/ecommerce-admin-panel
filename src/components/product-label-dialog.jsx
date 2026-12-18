"use client";

import {useEffect, useMemo, useRef, useState} from "react";
import {Printer} from "lucide-react";
import {SizeGuideModal} from "./size-guide-modal";
import modal from "./size-guide-modal.module.css";
import styles from "./product-label-dialog.module.css";
import {getCatalogProductVariantsRequest, listCatalogProductsRequest} from "@/lib/api-client";
import {labelDocument, MAX_LABELS, PER_PAGE, validCopies, variantLabel} from "@/lib/product-label-sheet";
import {useLocalization} from "@/localization/provider";

export function ProductLabelDialog({accessToken, tenantId, onClose}) {
  const {t, language} = useLocalization();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState({search:"", page:1});
  const [catalog, setCatalog] = useState(null);
  const [product, setProduct] = useState(null);
  const [variants, setVariants] = useState(null);
  const [basket, setBasket] = useState({});
  const [preview, setPreview] = useState(false);
  const [ready, setReady] = useState(false);
  const [printError, setPrintError] = useState(false);
  const frame = useRef(null);
  useEffect(() => {
    let live = true;
    listCatalogProductsRequest({...query,pageSize:10},accessToken,tenantId)
      .then(data => {if(live) setCatalog({query,data});})
      .catch(error => {if(live) setCatalog({query,error:error.message});});
    return () => {live=false;};
  }, [query, accessToken, tenantId]);
  useEffect(() => {
    if(!product) return;
    let live = true;
    getCatalogProductVariantsRequest(product.id,accessToken,tenantId)
      .then(data => {if(live) setVariants({product, rows:data.variants.map(v=>variantLabel(product,v))});})
      .catch(error => {if(live) setVariants({product,error:error.message});});
    return () => {live=false;};
  }, [product, accessToken, tenantId]);
  const page = catalog?.query === query ? catalog : null;
  const details = product && variants?.product === product ? variants : null;
  const rows = useMemo(()=>Object.values(basket),[basket]);
  const count = rows.reduce((n,r)=>n+Number(r.copies),0);
  const valid = rows.length > 0 && rows.every(r=>validCopies(r.copies)) && count <= MAX_LABELS;
  const sheet = useMemo(()=>preview && valid ? labelDocument(rows,t("Product labels"),language) : "",[preview,valid,rows,t,language]);
  function changeQuery(next) {setQuery(next);setProduct(null);}
  function remove(id) {setBasket(current=>{const next={...current};delete next[id];return next;});}
  function editPreview() {setPreview(false);setReady(false);setPrintError(false);}
  return <SizeGuideModal title={t(preview?"A4 label preview":"Print labels")} eyebrow={t("Product catalog")} entityLabel={t("Product labels")} onClose={onClose}>
    {({dismiss})=><>
      <div className={modal.body}>
        {preview ? <>
          <p className={modal.note}>{t("Print on A4 at 100% scale. Turn off browser headers and footers.")}</p>
          <iframe ref={frame} className={styles.preview} title={t("A4 label preview")} srcDoc={sheet} onLoad={()=>setReady(true)}/>
          {printError && <p className="form-error" role="alert">{t("Printing is unavailable in this browser.")}</p>}
        </> : <>
          <p className={modal.note}>{t("Choose products and add the variants you want to label. Your selection stays when you switch products.")}</p>
          <form className={styles.search} onSubmit={e=>{e.preventDefault();changeQuery({search:search.trim(),page:1});}}>
            <label className="form-field"><span>{t("Name, code or SKU")}</span><input value={search} onChange={e=>setSearch(e.target.value)}/></label>
            <button type="submit" className="button button-secondary">{t("Search")}</button>
          </form>
          {!page ? <p role="status">{t("Loading products")}</p> : page.error ? <p role="alert">{page.error}</p> : <>
            <label className="form-field"><span>{t("Product")}</span><select value={product?.id || ""} onChange={e=>setProduct(page.data.items.find(p=>p.id===e.target.value) || null)}>
              <option value="">{t("Select product")}</option>{page.data.items.map(p=><option key={p.id} value={p.id}>{p.name} · {p.productCode}</option>)}
            </select></label>
            {!page.data.items.length && <p role="status">{t("No matching products")}</p>}
            {page.data.totalPages>1 && <div className={modal.tools}>
              <button type="button" className="button button-secondary" disabled={query.page<=1} onClick={()=>changeQuery({...query,page:query.page-1})}>{t("Previous")}</button>
              <span className={styles.page}>{query.page} / {page.data.totalPages}</span>
              <button type="button" className="button button-secondary" disabled={query.page>=page.data.totalPages} onClick={()=>changeQuery({...query,page:query.page+1})}>{t("Next")}</button>
            </div>}
          </>}
          {product && (!details ? <p role="status">{t("Loading variants")}</p> : details.error ? <p role="alert">{details.error}</p> : <fieldset>
            <legend>{t("Variants")}</legend>
            {!details.rows.length && <p>{t("No variants")}</p>}
            {details.rows.map(v=><label key={v.id} className={styles.variant}>
              <input type="checkbox" checked={Boolean(basket[v.id])} disabled={Boolean(v.issue)} onChange={e=>e.target.checked?setBasket(b=>({...b,[v.id]:v})):remove(v.id)}/>
              <span><strong>{v.description || v.sku}</strong><small>{v.sku} · {v.issue ? t(v.issue) : v.barcode}</small></span>
            </label>)}
          </fieldset>)}
          {rows.length>0 && <section><h3>{t("Selected labels")}</h3>{rows.map(row=><div key={row.id} className={styles.line}>
            <span><strong>{row.name}</strong><small>{[row.description,row.sku].filter(Boolean).join(" · ")}</small></span>
            <label>{t("Copies")}<input aria-label={t("Copies for {sku}",{sku:row.sku})} type="number" min="1" max="99" step="1" value={row.copies}
              aria-invalid={!validCopies(row.copies)} onChange={e=>{const copies=e.target.value;setBasket(b=>({...b,[row.id]:{...b[row.id],copies}}));}}/></label>
            <button type="button" aria-label={t("Remove {sku}",{sku:row.sku})} className="button button-secondary" onClick={()=>remove(row.id)}>{t("Remove")}</button>
          </div>)}</section>}
          {rows.some(r=>!validCopies(r.copies)) && <p role="alert">{t("Enter 1 to 99 whole copies per variant.")}</p>}
          {count>MAX_LABELS && <p role="alert">{t("Print up to 200 labels at a time.")}</p>}
        </>}
      </div>
      <footer className={modal.footer}>
        <span className={styles.total} role="status">{valid?t("{count} labels · {pages} sheets",{count,pages:Math.ceil(count/PER_PAGE)}):null}</span>
        <button type="button" className="button button-secondary" onClick={()=>preview?editPreview():dismiss()}>{t(preview?"Edit selection":"Cancel")}</button>
        {preview ? <button type="button" className="button button-primary" disabled={!ready} onClick={()=>{try{frame.current.contentWindow.focus();frame.current.contentWindow.print();}catch{setPrintError(true);}}}><Printer size={16} aria-hidden="true"/>{t("Print labels")}</button> :
          <button type="button" className="button button-primary" disabled={!valid} onClick={()=>setPreview(true)}>{t("Preview labels")}</button>}
      </footer>
    </>}
  </SizeGuideModal>;
}
