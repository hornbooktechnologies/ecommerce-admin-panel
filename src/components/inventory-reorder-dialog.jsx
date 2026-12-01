"use client";
import {useEffect,useState} from "react";
import {useLocalization} from "@/localization/provider";
import {inventoryBalanceRequest,procurementOptionsRequest} from "@/lib/api-client";
import {prepareInventoryReorder} from "@/lib/inventory-reorder";
import {SizeGuideModal} from "./size-guide-modal";
import styles from "./size-guide-modal.module.css";
import {PurchaseOrderDialog} from "./purchase-order-dialog";

export function InventoryReorderDialog({item,tenantId,accessToken,onClose,onSaved}) {
  const {t}=useLocalization();
  const [loaded,setLoaded]=useState(null),[error,setError]=useState("");
  useEffect(()=>{
    let active=true;
    Promise.all([inventoryBalanceRequest(item.id,accessToken,tenantId),procurementOptionsRequest(accessToken,tenantId)])
      .then(([{balance},options])=>{
        if(active)setLoaded({options,form:prepareInventoryReorder(balance,options)});
      }).catch(cause=>{if(active)setError(cause.message || "Cannot prepare this purchase order.");});
    return ()=>{active=false;};
  },[accessToken,item.id,tenantId]);
  if(loaded)return <PurchaseOrderDialog accessToken={accessToken} tenantId={tenantId} options={loaded.options}
    reorderForm={loaded.form} onClose={onClose} onSaved={onSaved}/>;
  return <SizeGuideModal title={t("Create purchase order")} eyebrow={item.sku} entityLabel={t("Create purchase order")} onClose={onClose}>
    {({dismiss})=><><div className={styles.body}>{error?<p role="alert">{t(error)}</p>:<p role="status">{t("Checking stock and purchasing options…")}</p>}</div>
    <footer className={styles.footer}><button type="button" className="button button-secondary" onClick={()=>dismiss()}>{t("Close")}</button></footer></>}
  </SizeGuideModal>;
}
