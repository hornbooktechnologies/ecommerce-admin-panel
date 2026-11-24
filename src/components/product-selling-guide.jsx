"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useLocalization} from "@/localization/provider";
import {getProductReadiness} from "@/lib/api-client";
import {canUser} from "@/lib/auth-routing";
import {SizeGuideModal} from "./size-guide-modal";
import modal from "./size-guide-modal.module.css";
import styles from "./product-selling-guide.module.css";

const choices = [
  ["Product type", "Controls how stock is handled, such as expiry for groceries or serial numbers for electronics."],
  ["Category and brand", "Category is the shelf (Trousers); brand is the label on the product. Neither creates another SKU."],
  ["Variant", "A version the shopper can buy. Blue / M and Blue / L are two SKUs, each with its own stock and price."],
  ["Specification", "A detail that describes the product, such as Fabric: Cotton. It does not create a size, price or stock record."],
  ["Size guide", "Measurements that help shoppers choose a size. Adding a guide does not create sizes for sale."],
  ["Seller offer", "Connects one SKU to a seller, a store and a price. Receive stock against that same offer."]
];
export function ProductChoiceGuide(){
  const {t}=useLocalization();
  return <details className={styles.guide}><summary>{t("Which product field should I use?")}</summary>
    <dl>{choices.map(([name,help])=><div key={name}><dt>{t(name)}</dt><dd>{t(help)}</dd></div>)}</dl></details>;
}
const reasons={
  READY:"Ready to sell", STOCK:"Not enough sellable stock for the minimum order.",
  INACTIVE_SKU:"This SKU is inactive.", NO_OFFER:"No seller offer for this SKU in this store.",
  INACTIVE_OFFER:"This seller offer is inactive.", NO_PRICE:"No current default selling price for this offer.",
  NOT_PUBLISHED:"This product is not published and approved.", NOT_ELIGIBLE:"Not visible on this storefront. Check the product type, seller approval and store assignment.",
  ORDER_LIMIT:"The maximum order quantity is below the minimum."
};
export function ProductReadiness({product,user,tenantId,accessToken,onClose,onPrices,onLifecycle}){
  const {t}=useLocalization();
  const [selection,select]=useState(""),[attempt,retry]=useState(0),[load,setLoad]=useState(null);
  useEffect(()=>{
    const controller=new AbortController();
    getProductReadiness(product.id,selection,accessToken,tenantId,controller.signal)
      .then(data=>{if(!controller.signal.aborted)setLoad({selection,attempt,data});})
      .catch(error=>{if(!controller.signal.aborted)setLoad({selection,attempt,error:error.message});});
    return ()=>controller.abort();
  },[selection,attempt,tenantId,product.id,accessToken]);
  const current=load?.selection===selection && load?.attempt===attempt ? load:null;
  const data=current?.data, allowed=key=>canUser(user,"admin",key,tenantId);
  const action=product.publicationStatus==="ARCHIVED"?"restore":product.approvalStatus==="PENDING"?"approve":product.approvalStatus==="APPROVED"?"publish":"submit";
  const canTransition=allowed(["approve","publish"].includes(action)?"catalog.product.approve":"catalog.product.update");
  return <SizeGuideModal title={product.name} eyebrow={t("Ready to sell?")} entityLabel={t("Ready to sell?")} onClose={onClose}>{({dismiss})=><>
    <div className={modal.body} aria-busy={!current}>
      {!current && <p role="status">{t("Checking seller offers…")}</p>}
      {current?.error && <div role="alert">{current.error} <button type="button" className="button button-secondary" onClick={()=>retry(n=>n+1)}>{t("Retry")}</button></div>}
      {data && <>
        <p className={modal.note}>{t("Check one store at a time. Stock on a different size or seller does not make this offer available.")}</p>
        {data.stores.length>0 && <label className="form-field"><span>{t("Store")}</span><select value={data.storeId} onChange={e=>select(e.target.value)}>{data.stores.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
        <section className={styles.publication}><strong>{data.published?t("Published"):t("This product is not published and approved.")}</strong>
          {!data.published && canTransition && <button className={`button button-primary ${styles.textAction}`} type="button" onClick={()=>onLifecycle(action)}>{t({restore:"Restore",approve:"Approve",publish:"Publish",submit:"Submit for approval"}[action])}</button>}
        </section>
        {!data.storeId?<p>{t("No active store. Activate a store before checking offers.")}</p>:!data.rows.length?<p>{t("No SKUs found for this product.")}</p>:
          <ul className={styles.offers}>{data.rows.map(r=><li key={r.offerId || r.sku}>
            <div><strong>{r.variant || r.sku}</strong><small>{r.sku} · {r.seller || t("No seller")}</small></div>
            <div><strong>{t(reasons[r.status])}</strong>
            {r.available!=null && <small>{t("Sellable: {available} · Minimum order: {minimum}",{available:r.available,minimum:r.minimum})}</small>}
            {r.status==="STOCK" && allowed("inventory.stock.read") && <Link href="/admin/inventory">{t("Check inventory")}</Link>}
            {r.status==="STOCK" && product.productKind==="BUNDLE" && <Link href="/admin/catalog/bundles">{t("Check bundle components")}</Link>}
            {["NO_OFFER","NO_PRICE","INACTIVE_OFFER","ORDER_LIMIT","NOT_ELIGIBLE"].includes(r.status) && (r.merchantType==="VENDOR" || !r.offerId) && allowed("vendor.read") && <Link href="/admin/vendors">{t("Check seller offers")}</Link>}
            {r.status==="NO_PRICE" && r.merchantType==="FIRST_PARTY" && allowed("catalog.product.update") && <button type="button" className={`button button-secondary ${styles.textAction}`} onClick={onPrices}>{t("Check default store prices")}</button>}
            </div></li>)}</ul>}
      </>}
    </div><footer className={modal.footer}><button type="button" className="button button-secondary" onClick={()=>dismiss()}>{t("Close")}</button></footer>
  </>}</SizeGuideModal>;
}
