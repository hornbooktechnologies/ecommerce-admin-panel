"use client";
import {useEffect,useState} from "react";
import {getProductDeliveryPolicy,saveProductDeliveryPolicy} from "@/lib/api-client";

export default function ProductDeliveryPolicy({tenantId,accessToken,canManage}) {
  const [policy,setPolicy]=useState(null), [amount,setAmount]=useState("");
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  useEffect(()=>{
    let active=true;
    if(accessToken) getProductDeliveryPolicy(accessToken,tenantId).then(data=>{
      if(active){setPolicy(data);setAmount(data.aboveInr==null?"":String(data.aboveInr));setError("");}
    }).catch(e=>{if(active)setError(e.message || "Unable to load the delivery policy.");});
    return ()=>{active=false;};
  },[accessToken,tenantId]);
  async function save(event){
    event.preventDefault();setBusy(true);setError("");setNotice("");
    try{
      const data=await saveProductDeliveryPolicy(amount===""?null:Number(amount),accessToken,tenantId);
      setPolicy(data);setNotice("Delivery rule saved for all stores in this business.");
    }catch(e){setError(e.message || "Unable to save the delivery rule.");}finally{setBusy(false);}
  }
  return <section className="tenant-directory" aria-labelledby="delivery-price-policy">
    <p className="eyebrow">All stores in this business</p><h2 id="delivery-price-policy">Product free delivery</h2>
    <p>Offer free delivery when one unit sells for more than the amount below. Leave blank to turn off this rule. Products marked for free delivery still qualify.</p>
    {policy && <form onSubmit={save}><label className="form-field"><span>Unit selling price above (₹)</span>
      <input type="number" min="0" max="9999999999.99" step="0.01" placeholder="e.g. 500" value={amount}
        disabled={!canManage||busy} onChange={event=>{setAmount(event.target.value);setNotice("");}} /></label>
      {canManage && <button className="button button-primary" type="submit" disabled={busy}>{busy?"Saving…":"Save delivery rule"}</button>}</form>}
    {error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}
  </section>;
}
