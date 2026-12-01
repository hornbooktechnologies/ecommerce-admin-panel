"use client";
import {useRef,useState} from "react";
import {SizeGuideModal} from "./size-guide-modal";
import styles from "./size-guide-modal.module.css";
import {duplicateCatalogProductRequest} from "@/lib/api-client";
import {useLocalization} from "@/localization/provider";

export function ProductDuplicateDialog({product,accessToken,tenantId,onClose,onCreated}) {
  const {t}=useLocalization();
  const [name,setName]=useState(()=>t("Copy of {name}",{name:product.name}).slice(0,255));
  const [code,setCode]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const pending=useRef(false);
  async function submit(event) {
    event.preventDefault();
    if(pending.current)return;
    pending.current=true;setBusy(true);setError("");
    try {
      const result=await duplicateCatalogProductRequest(product.id,{name:name.trim(),productCode:code.trim()},accessToken,tenantId);
      onCreated(result.product);
    } catch(e) {setError(e.message || t("Could not create draft."));}
    finally {pending.current=false;setBusy(false);}
  }
  return <SizeGuideModal title={t("Duplicate as draft")} eyebrow={product.name} entityLabel={t("Duplicate as draft")} busy={busy} onClose={onClose}>
    {({dismiss})=><form onSubmit={submit}>
      <div className={styles.body}>
        <p className={styles.note}>{t("Copies product details, variants, specifications and photos. Prices, stock, seller offers and approval are not copied.")}</p>
        <div className={styles.fields}>
          <label className="form-field"><span>{t("New product name")}</span><input required minLength={2} maxLength={255} value={name} onChange={e=>setName(e.target.value)} disabled={busy}/></label>
          <label className="form-field"><span>{t("New product code")}</span><input required minLength={2} maxLength={60} pattern="[A-Z0-9][A-Z0-9_\-]*" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} disabled={busy} aria-describedby="duplicate-sku-hint"/></label>
        </div>
        <p id="duplicate-sku-hint" className={styles.note}>{t("Each variant gets a new SKU starting at {sku}.",{sku:(code || "NEW")+"-001"})}</p>
        {error && <p role="alert" className="form-error">{error}</p>}
      </div>
      <footer className={styles.footer}><button className="button button-secondary" type="button" disabled={busy} onClick={()=>dismiss()}>{t("Cancel")}</button>
        <button className="button button-primary" type="submit" disabled={busy}>{busy?t("Creating draft…"):t("Create draft")}</button></footer>
    </form>}
  </SizeGuideModal>;
}
