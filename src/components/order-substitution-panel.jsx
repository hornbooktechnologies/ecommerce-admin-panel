'use client';
import {useEffect,useRef,useState} from 'react';
import {Shuffle,Check,ArrowRight} from 'lucide-react';
import {useAuth} from '@/components/auth-provider';
import {canUser} from '@/lib/auth-routing';
import {orderSubstitutionsRequest} from '@/lib/api-client';
import styles from './order-substitution-panel.module.css';
const money=value=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(value);

export function OrderSubstitutionPanel({details,orderId,tenantId,accessToken,onChanged,onBusyChange}) {
  const {user}=useAuth();
  const allowed=canUser(user,'admin','order.substitute',tenantId)&&canUser(user,'admin','order.manage',tenantId);
  const items=details.items.filter(item=>item.product?.vertical==='GROCERY');
  const [itemId,setItemId]=useState(''),[warehouseId,setWarehouseId]=useState(''),[data,setData]=useState(null);
  const [loading,setLoading]=useState(false),[error,setError]=useState(''),[saving,setSaving]=useState(false);
  const [selection,setSelection]=useState(''),[reason,setReason]=useState(''),[approval,setApproval]=useState('');
  const [approved,setApproved]=useState(false),[suitable,setSuitable]=useState(false),[fieldErrors,setFieldErrors]=useState({});
  const errorRef=useRef(null),pending=useRef(false),keyRef=useRef('');
  useEffect(()=>{onBusyChange(Boolean(itemId)||saving);return()=>onBusyChange(false);},[itemId,saving,onBusyChange]);
  useEffect(()=>{
    if(!itemId)return;
    const controller=new AbortController();let current=true;
    setLoading(true);setData(null);setSelection('');setApproved(false);setApproval('');setSuitable(false);setError('');setFieldErrors({});keyRef.current='';
    orderSubstitutionsRequest(orderId,itemId,{accessToken,tenantId,signal:controller.signal},warehouseId)
      .then(result=>{if(current)setData(result);})
      .catch(failure=>{if(current&&!controller.signal.aborted)setError(failure.message||'Unable to load replacement options. Close and try again.');})
      .finally(()=>{if(current)setLoading(false);});
    return()=>{current=false;controller.abort();};
  },[orderId,itemId,warehouseId,accessToken,tenantId]);
  useEffect(()=>{if(error)errorRef.current?.focus();},[error]);
  const chosen=data?.candidates.find(entry=>entry.offerId===selection);
  function close(){if(saving)return;setItemId('');setWarehouseId('');setData(null);setError('');setReason('');}
  function changeSelection(value){setSelection(value);setApproved(false);setApproval('');setSuitable(false);keyRef.current='';setError('');setFieldErrors({});}
  async function apply(event){
    event.preventDefault();if(pending.current)return;
    const errors={};
    if(!chosen?.eligible)errors.selection='Select an eligible replacement.';
    if(reason.trim().length<8)errors.reason='Explain the stock shortage in at least 8 characters.';
    if(!suitable)errors.suitable='Confirm the product and customer requirements have been reviewed.';
    if(data?.requiresApproval&&(!approved||approval.trim().length<8))errors.approval='Record explicit customer approval and a reference of at least 8 characters.';
    setFieldErrors(errors);
    if(Object.keys(errors).length){setError('Check the highlighted replacement details.');return;}
    pending.current=true;setSaving(true);setError('');
    keyRef.current||=crypto.randomUUID();
    try{
      await orderSubstitutionsRequest(orderId,itemId,{accessToken,tenantId,method:'POST',body:{requestKey:keyRef.current,
        orderVersion:data.orderVersion,offerId:selection,warehouseId:data.warehouseId,expectedSalePrice:chosen.salePrice,
        reason:reason.trim(),customerApproved:approved,approvalReference:approval.trim(),suitabilityConfirmed:suitable}});
      setItemId('');setWarehouseId('');setData(null);setReason('');
      await onChanged();
    }catch(failure){setError(failure.message||'The replacement could not be recorded. Try again with the same details, or close and reload options.');}
    finally{pending.current=false;setSaving(false);}
  }
  if(!items.length)return null;
  return <section className={`order-panel ${styles.panel}`} aria-labelledby="grocery-replacements-title">
    <header><div><p className="eyebrow">Grocery operations</p><h3 id="grocery-replacements-title">Approved replacements</h3></div><Shuffle size={20} aria-hidden="true"/></header>
    <div className={styles.content}><p className={styles.help}>Replace an unavailable item before warehouse allocation. Same seller, store, quantity and selling unit only. The bill never increases; normal allocation still reserves the replacement stock.</p>
      {items.map(item=><div className={styles.item} key={item.id}><div><strong>{item.productName}</strong><small>{item.sku} · {item.quantity} units</small>
        {item.product.substitution?<p>Originally ordered: <strong>{item.product.substitution.original.productName}</strong> · {item.product.substitution.original.sku}<br/>Replaced under {item.product.substitution.consentBasis==='CUSTOMER_APPROVED'?'recorded customer approval':'the customer’s Allow similar preference'}.</p>:<small>Customer choice: {(item.substitutionPreference||'Not provided').toLowerCase().replaceAll('_',' ')}</small>}</div>
        {allowed&&!item.product.substitution&&['PLACED','CONFIRMED'].includes(details.order.status)?<button type="button" className="button button-secondary" disabled={Boolean(itemId)} onClick={()=>{setWarehouseId('');setItemId(item.id);}}>Review replacements<ArrowRight size={16} aria-hidden="true"/></button>:null}</div>)}
      {itemId?<form onSubmit={apply} className={styles.form} noValidate aria-label="Grocery replacement review">
        <h4>Review replacement</h4>
        {error?<div className="inline-state inline-state-error" role="alert" tabIndex={-1} ref={errorRef}><div><strong>{error}</strong>{Object.keys(fieldErrors).length?<ul>{Object.entries(fieldErrors).map(([field,message])=><li key={field}><a href={`#replacement-${field}`}>{message}</a></li>)}</ul>:null}</div></div>:null}
        {loading?<p role="status">Checking the order, approved rules and usable warehouse stock…</p>:data?<>
          {data.warehouses.length?<label className="form-field"><span>Warehouse</span><select value={data.warehouseId||''} disabled={saving} onChange={event=>setWarehouseId(event.target.value)}>{data.warehouses.map(warehouse=><option value={warehouse.id} key={warehouse.id}>{warehouse.name}</option>)}</select></label>:null}
          {data.blockedReason?<p className={styles.notice} role="status">{data.blockedReason}</p>:<>
            <p className={styles.help}>Ordered: {data.productName} · {data.quantity} units · {money(data.originalLineTotal)}. {data.requiresApproval?'Contact the customer before continuing.':'The customer selected Allow similar; review suitability before continuing.'}</p>
            <label className="form-field"><span>Approved replacement</span><select id="replacement-selection" value={selection} disabled={saving} onChange={event=>changeSelection(event.target.value)} aria-invalid={Boolean(fieldErrors.selection)} aria-describedby={fieldErrors.selection?'replacement-selection-error':undefined}><option value="">Select replacement</option>{data.candidates.map(candidate=><option key={candidate.offerId} value={candidate.offerId} disabled={!candidate.eligible}>Priority {candidate.priority} · {candidate.productName} · {candidate.sku}{candidate.eligible?` · ${money(candidate.unitPrice)} each`:` · ${candidate.reason}`}</option>)}</select>{fieldErrors.selection?<small id="replacement-selection-error">{fieldErrors.selection}</small>:null}</label>
            {!data.candidates.length?<p className={styles.notice}>No active same-seller replacement is configured. Add a rule in Catalog → Substitutions, then close and reload this review.</p>:null}
            {chosen?<p className={styles.notice}>Replacement line: <strong>{money(chosen.lineTotal)}</strong> · New order total: <strong>{money(data.orderTotal-data.originalLineTotal+chosen.lineTotal)}</strong>. {chosen.merchantAbsorbsIncrease?'The store absorbs the higher replacement price; the customer pays no extra.':''} Stock is checked again on apply and allocation; it is not reserved by this review.</p>:null}
            <label className="form-field"><span>Stock-shortage reason</span><textarea id="replacement-reason" value={reason} disabled={saving} maxLength={500} onChange={event=>{setReason(event.target.value);keyRef.current='';}} aria-invalid={Boolean(fieldErrors.reason)} aria-describedby={fieldErrors.reason?'replacement-reason-error':undefined}/>{fieldErrors.reason?<small id="replacement-reason-error">{fieldErrors.reason}</small>:null}</label>
            {data.requiresApproval?<fieldset className={styles.approval}><legend>Customer approval</legend><label className={styles.check}><input type="checkbox" checked={approved} disabled={saving} onChange={event=>{setApproved(event.target.checked);keyRef.current='';}}/><span>The customer explicitly approved this replacement at the displayed price.</span></label><label className="form-field"><span>Approval reference (staff-only)</span><input id="replacement-approval" value={approval} disabled={saving} maxLength={300} onChange={event=>{setApproval(event.target.value);keyRef.current='';}} aria-invalid={Boolean(fieldErrors.approval)} aria-describedby="replacement-approval-help"/><small id="replacement-approval-help">Record when/how approval was received. Do not enter sensitive customer details. {fieldErrors.approval}</small></label></fieldset>:null}
            <label className={styles.check}><input id="replacement-suitable" type="checkbox" checked={suitable} disabled={saving} onChange={event=>{setSuitable(event.target.checked);keyRef.current='';}} aria-invalid={Boolean(fieldErrors.suitable)} aria-describedby={fieldErrors.suitable?'replacement-suitable-error':undefined}/><span>I checked the pack size, ingredients/allergens and customer requirements. No automatic suitability guarantee is provided.</span></label>{fieldErrors.suitable?<small id="replacement-suitable-error">{fieldErrors.suitable}</small>:null}
          </>}
        </>:null}
        <div className={styles.actions}><button type="button" className="button button-secondary" disabled={saving} onClick={close}>Close review</button>{data&&!data.blockedReason?<button type="submit" className="button button-success" disabled={saving||loading||!chosen?.eligible}><Check size={16} aria-hidden="true"/>{saving?'Applying…':'Apply replacement'}</button>:null}</div>
      </form>:null}
    </div>
  </section>;
}
