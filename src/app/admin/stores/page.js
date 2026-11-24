"use client";

import {useLocalization as useUiLocalization} from '@/localization/provider';
import { useCallback, useEffect, useState } from "react";
import { Building2, Check, ChevronRight, Edit3, IndianRupee,
  MapPinned, PackageCheck, Plus, Search, Sparkles, Store, Truck, Warehouse, X } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useAuth } from "@/components/auth-provider";
import { GlobalLoader } from "@/components/global-loader";
import { Status } from "@/components/dashboard-primitives";
import { TablePagination } from "@/components/table-pagination";
import { StorePayments } from "@/components/store-payments";
import ProductDeliveryPolicy from "@/components/product-delivery-policy";
import {StoreLocalization} from '@/components/store-localization';
import { canUser, tenantIdForUser } from "@/lib/auth-routing";
import { assignStoreWarehousesRequest, createStoreRequest,
  createStoreZoneRequest, listStoresRequest, storeDetailsRequest,
  updateStoreRequest, updateStoreZoneRequest } from "@/lib/api-client";

const emptyStore = { code: "", name: "", legalName: "", status: "ACTIVE", supportEmail: "",
  supportPhone: "", substitutionsEnabled: true, substitutionPolicy: "CONTACT_ME", slotHorizonDays: 14,
  line1: "", line2: "", landmark: "", city: "", stateCode: "KA", stateName: "Karnataka", postalCode: "" };
const emptyZone = { name: "", status: "ACTIVE", minimumOrderAmount: "", deliveryFee: "0",
  deliveryDays:3, freeDeliveryThreshold: "", postalCodes: "" };
const storeTextFields = ["code", "name", "legalName", "supportEmail", "supportPhone", "line1",
  "line2", "landmark", "city", "stateCode", "stateName", "postalCode"];
function numberOrNull(value) { return value === "" ? null : Number(value); }
function storeFormValues(item) {
  const values = { ...emptyStore, ...(item || {}) };
  storeTextFields.forEach((field) => { values[field] = values[field] ?? ""; });
  values.status = values.status || emptyStore.status;
  values.substitutionPolicy = values.substitutionPolicy || emptyStore.substitutionPolicy;
  values.slotHorizonDays = values.slotHorizonDays ?? emptyStore.slotHorizonDays;
  values.substitutionsEnabled = Boolean(values.substitutionsEnabled);
  return values;
}

function DialogFrame({ children, eyebrow, icon: Icon, onClose, saving, title }) {
  return <div className="dialog-backdrop store-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}><section aria-modal="true" className="catalog-dialog store-dialog" role="dialog"><header className="access-dialog-head catalog-dialog-head"><div className="dialog-icon" data-tone="positive"><Icon aria-hidden="true" size={19} /></div><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div><button aria-label="Close dialog" className="icon-button" disabled={saving} onClick={onClose} type="button"><X aria-hidden="true" size={18} /></button></header>{children}</section></div>;
}

function StoreDialog({ accessToken, item, onClose, onSaved, tenantId }) {
 const {t: _uiText}=useUiLocalization();

  const [form, setForm] = useState(() => storeFormValues(item));
  const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  const set = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    try { if (item) await updateStoreRequest(item.id, form, accessToken, tenantId);
      else await createStoreRequest(form, accessToken, tenantId); onSaved(); }
    catch (requestError) { setError(requestError.message || "Store could not be saved."); }
    finally { setSaving(false); }
  }
  return <DialogFrame eyebrow={item ? "Store profile" : _uiText("Retail network")} icon={Store} onClose={onClose} saving={saving} title={item ? "Edit store" : "Create store"}><form onSubmit={submit}><div className="catalog-form-scroll"><div className="store-form-section"><h3>Store identity</h3><div className="form-grid store-form-grid">{!item ? <label className="form-field"><span>Store code <em>*</em></span><input autoFocus maxLength={40} required value={form.code} onChange={(event) => set("code", event.target.value.toUpperCase())} /></label> : null}<label className={`form-field ${item ? "catalog-span-2" : ""}`}><span>Store name <em>*</em></span><input autoFocus={Boolean(item)} required value={form.name} onChange={(event) => set("name", event.target.value)} /></label><label className="form-field"><span>{_uiText("Legal name")}</span><input value={form.legalName} onChange={(event) => set("legalName", event.target.value)} /></label><label className="form-field"><span>{_uiText("Status")}</span><select value={form.status} onChange={(event) => set("status", event.target.value)}><option value="ACTIVE">{_uiText("Active")}</option><option value="INACTIVE">{_uiText("Inactive")}</option></select></label><label className="form-field"><span>{_uiText("Support email")}</span><input type="email" value={form.supportEmail} onChange={(event) => set("supportEmail", event.target.value)} /></label><label className="form-field"><span>{_uiText("Support phone")}</span><input inputMode="tel" value={form.supportPhone} onChange={(event) => set("supportPhone", event.target.value)} /></label></div></div><div className="store-form-section"><h3>{_uiText("Business address")}</h3><div className="form-grid store-form-grid"><label className="form-field catalog-span-2"><span>{_uiText("Address line 1")} <em>*</em></span><input required value={form.line1} onChange={(event) => set("line1", event.target.value)} /></label><label className="form-field"><span>{_uiText("Address line 2")}</span><input value={form.line2} onChange={(event) => set("line2", event.target.value)} /></label><label className="form-field"><span>{_uiText("Landmark")}</span><input value={form.landmark} onChange={(event) => set("landmark", event.target.value)} /></label><label className="form-field"><span>{_uiText("City")} <em>*</em></span><input required value={form.city} onChange={(event) => set("city", event.target.value)} /></label><label className="form-field"><span>{_uiText("PIN code")} <em>*</em></span><input inputMode="numeric" maxLength={6} pattern="[0-9]{6}" required value={form.postalCode} onChange={(event) => set("postalCode", event.target.value.replace(/\D/g, ""))} /></label><label className="form-field"><span>State code <em>*</em></span><input maxLength={2} required value={form.stateCode} onChange={(event) => set("stateCode", event.target.value.toUpperCase())} /></label><label className="form-field"><span>State name <em>*</em></span><input required value={form.stateName} onChange={(event) => set("stateName", event.target.value)} /></label></div></div><div className="store-form-section"><h3>Grocery delivery policy</h3><div className="form-grid store-form-grid"><label className="form-field"><span>Substitution policy</span><select disabled={!form.substitutionsEnabled} value={form.substitutionPolicy} onChange={(event) => set("substitutionPolicy", event.target.value)}><option value="CONTACT_ME">Contact customer</option><option value="BEST_MATCH">Use best match</option><option value="NO_SUBSTITUTIONS">No substitutions</option></select></label><label className="store-check catalog-span-2"><input checked={form.substitutionsEnabled} onChange={(event) => set("substitutionsEnabled", event.target.checked)} type="checkbox" /><span><strong>Allow grocery substitutions</strong><small>Order-level customer preference still takes priority.</small></span></label></div></div>{error ? <div className="inline-state inline-state-error" role="alert">{error}</div> : null}</div><footer className="dialog-actions catalog-dialog-actions"><span>India, INR and English (India) are fixed for this release.</span><div><button className="button button-secondary" disabled={saving} onClick={onClose} type="button">{_uiText("Cancel")}</button><button className="button button-success" disabled={saving} type="submit">{saving ? _uiText("Saving...") : item ? _uiText("Save store") : "Create store"}</button></div></footer></form></DialogFrame>;
}

function ZoneDialog({ accessToken, item, onClose, onSaved, storeId, tenantId }) {
 const {t: _uiText}=useUiLocalization();

  const [form, setForm] = useState(item ? { ...item, minimumOrderAmount: item.minimumOrderAmount ?? "", deliveryFee: item.deliveryFee ?? 0, freeDeliveryThreshold: item.freeDeliveryThreshold ?? "", postalCodes: item.postalCodes.join(", ") } : emptyZone);
  const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  const set = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  async function submit(event) { event.preventDefault(); setSaving(true); setError(""); const input = { name:form.name, status:form.status, deliveryDays:Number(form.deliveryDays),
      minimumOrderAmount: numberOrNull(form.minimumOrderAmount), deliveryFee: Number(form.deliveryFee || 0),
      freeDeliveryThreshold: numberOrNull(form.freeDeliveryThreshold), postalCodes: form.postalCodes.split(/[,\s]+/).filter(Boolean) };
    try { if (item) await updateStoreZoneRequest(storeId, item.id, input, accessToken, tenantId);
      else await createStoreZoneRequest(storeId, input, accessToken, tenantId); onSaved(); }
    catch (requestError) { setError(requestError.message || "Delivery zone could not be saved."); }
    finally { setSaving(false); } }
  return <DialogFrame eyebrow="Service coverage" icon={MapPinned} onClose={onClose} saving={saving} title={item ? "Edit delivery zone" : "New delivery zone"}><form onSubmit={submit}><div className="catalog-form-scroll"><div className="form-grid store-form-grid"><label className="form-field"><span>Delivery time (calendar days)</span><input type="number" min="0" max="90" required value={form.deliveryDays} onChange={event=>set("deliveryDays",event.target.value)} /></label><label className="form-field"><span>Zone name <em>*</em></span><input autoFocus required value={form.name} onChange={(event) => set("name", event.target.value)} /></label><label className="form-field"><span>{_uiText("Status")}</span><select value={form.status} onChange={(event) => set("status", event.target.value)}><option value="ACTIVE">{_uiText("Active")}</option><option value="INACTIVE">{_uiText("Inactive")}</option></select></label><label className="form-field catalog-span-2"><span>Covered PIN codes <em>*</em></span><textarea placeholder="560001, 560025, 560038" required rows={3} value={form.postalCodes} onChange={(event) => set("postalCodes", event.target.value)} /><small>Separate PIN codes with commas or spaces.</small></label><label className="form-field"><span>Minimum order (INR)</span><input min="0" step="0.01" type="number" value={form.minimumOrderAmount} onChange={(event) => set("minimumOrderAmount", event.target.value)} /></label><label className="form-field"><span>Delivery fee (INR)</span><input min="0" required step="0.01" type="number" value={form.deliveryFee} onChange={(event) => set("deliveryFee", event.target.value)} /></label><label className="form-field catalog-span-2"><span>Free delivery above (INR)</span><input min="0" step="0.01" type="number" value={form.freeDeliveryThreshold} onChange={(event) => set("freeDeliveryThreshold", event.target.value)} /></label></div>{error ? <div className="inline-state inline-state-error" role="alert">{error}</div> : null}</div><footer className="dialog-actions catalog-dialog-actions"><span>PIN coverage is validated when an order selects a slot.</span><div><button className="button button-secondary" disabled={saving} onClick={onClose} type="button">{_uiText("Cancel")}</button><button className="button button-success" disabled={saving} type="submit">{saving ? _uiText("Saving...") : _uiText("Save zone")}</button></div></footer></form></DialogFrame>;
}


function WarehouseDialog({ accessToken, items, onClose, onSaved, storeId, tenantId }) {
 const {t: _uiText}=useUiLocalization();

  const [selected, setSelected] = useState(() => items.filter((item) => item.assigned).map((item) => item.id));
  const [saving, setSaving] = useState(false); const [error, setError] = useState("");
  function toggle(id) { setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]); }
  async function submit(event) { event.preventDefault(); setSaving(true); setError("");
    try { await assignStoreWarehousesRequest(storeId, selected, accessToken, tenantId); onSaved(); }
    catch (requestError) { setError(requestError.message || "Warehouse assignments could not be saved."); }
    finally { setSaving(false); } }
  return <DialogFrame eyebrow="Fulfilment network" icon={Warehouse} onClose={onClose} saving={saving} title="Assign warehouses"><form onSubmit={submit}><div className="catalog-form-scroll"><div className="store-warehouse-picker">{items.map((item) => <label className={selected.includes(item.id) ? "is-selected" : ""} key={item.id}><input checked={selected.includes(item.id)} onChange={() => toggle(item.id)} type="checkbox" /><span className="store-picker-icon"><Warehouse aria-hidden="true" size={18} /></span><span><strong>{item.name}</strong><small>{item.code} · {item.city} · {item.postalCode}</small></span><Check aria-hidden="true" size={17} /></label>)}</div>{error ? <div className="inline-state inline-state-error" role="alert">{error}</div> : null}</div><footer className="dialog-actions catalog-dialog-actions"><span>A warehouse can serve one store at a time.</span><div><button className="button button-secondary" disabled={saving} onClick={onClose} type="button">{_uiText("Cancel")}</button><button className="button button-success" disabled={saving} type="submit">{saving ? _uiText("Saving...") : _uiText("Save assignments")}</button></div></footer></form></DialogFrame>;
}

export default function StoresPage() {
 const {t: _uiText}=useUiLocalization();

  const { accessToken, activeTenantId, user } = useAuth(); const tenantId = tenantIdForUser(user, "admin", activeTenantId);
  const canManage = canUser(user, "admin", "settings.store.manage", tenantId);
  const isOwner = user?.assignments?.some((role) => role.tenantId === tenantId && role.scopeType === "TENANT" && role.roleKey === "tenant_owner");
  const [filters, setFilters] = useState({ search: "", status: "ALL", page: 1, pageSize: 10 });
  const [draftSearch, setDraftSearch] = useState(""); const [result, setResult] = useState(null);
  const [selectedId, setSelectedId] = useState(null); const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true); const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState(""); const [dialog, setDialog] = useState(null);
  const loadList = useCallback(async () => { if (!accessToken || !tenantId) return; setLoading(true); setError("");
    try { const data = await listStoresRequest(filters, accessToken, tenantId); setResult(data);
      setSelectedId((current) => data.items.some((item) => item.id === current) ? current : data.items[0]?.id || null); }
    catch (requestError) { setError(requestError.message || "Stores could not be loaded."); }
    finally { setLoading(false); } }, [accessToken, filters, tenantId]);
  const loadDetails = useCallback(async () => { if (!selectedId || !accessToken || !tenantId) { setDetails(null); return; }
    setDetailsLoading(true); try { setDetails(await storeDetailsRequest(selectedId, accessToken, tenantId)); }
    catch (requestError) { setError(requestError.message || "Store details could not be loaded."); }
    finally { setDetailsLoading(false); } }, [accessToken, selectedId, tenantId]);
  useEffect(() => { loadList(); }, [loadList]); useEffect(() => { loadDetails(); }, [loadDetails]);
  const refresh = () => { setDialog(null); loadList(); loadDetails(); };
  const summary = result?.summary || { totalStores: 0, activeStores: 0, activeZones: 0, openSlots: 0 };
  return <AppShell area="admin" currentPath="/admin/stores" eyebrow="Store & delivery operations" title={_uiText("Retail network")} description="Configure store coverage, delivery estimates, substitutions, and fulfilment connections." action={canManage ? <button className="button button-primary" onClick={() => setDialog({ type: "store" })} type="button"><Plus aria-hidden="true" size={16} />{_uiText("New store")}</button> : null}>
    {tenantId && <ProductDeliveryPolicy key={tenantId} tenantId={tenantId} accessToken={accessToken} canManage={canManage} />}
    <section className="store-signal-grid" aria-label="Store network summary"><article><span data-tone="teal"><Store aria-hidden="true" size={18} /></span><div><small>{_uiText("Retail locations")}</small><strong>{summary.totalStores}</strong><em>{summary.activeStores} active</em></div></article><article><span data-tone="plum"><MapPinned aria-hidden="true" size={18} /></span><div><small>{_uiText("Service zones")}</small><strong>{summary.activeZones}</strong><em>PIN-based coverage</em></div></article><article><span data-tone="blue"><PackageCheck aria-hidden="true" size={18} /></span><div><small>{_uiText("Operating model")}</small><strong>{_uiText("India")}</strong><em>INR · en-IN</em></div></article></section>
    <section className="store-command-grid"><article className="tenant-directory store-directory"><div className="section-heading store-directory-heading"><div><p className="eyebrow">Network directory</p><h2>{_uiText("Stores")}</h2></div></div><form className="store-filters" onSubmit={(event) => { event.preventDefault(); setFilters((current) => ({ ...current, search: draftSearch.trim(), page: 1 })); }} role="search"><label className="compact-search"><Search aria-hidden="true" size={16} /><span className="sr-only">{_uiText("Search stores")}</span><input placeholder="Store, city or PIN" value={draftSearch} onChange={(event) => setDraftSearch(event.target.value)} /></label><select aria-label={_uiText("Store status")} value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value, page: 1 }))}><option value="ALL">{_uiText("All statuses")}</option><option value="ACTIVE">{_uiText("Active")}</option><option value="INACTIVE">{_uiText("Inactive")}</option></select><button className="button button-secondary" type="submit">{_uiText("Search")}</button></form>{error ? <div className="inline-state inline-state-error" role="alert">{error}</div> : null}{loading ? <GlobalLoader inline label="Loading retail network" /> : result?.items.length ? <div className="store-list">{result.items.map((item) => <button className={selectedId === item.id ? "is-selected" : ""} key={item.id} onClick={() => setSelectedId(item.id)} type="button"><span className="store-list-icon"><Store aria-hidden="true" size={18} /></span><span><small>{item.code}</small><strong>{item.name}</strong><em>{item.city}, {item.stateCode} · {item.zoneCount} zones</em></span><span className="store-list-state"><Status tone={item.status === "ACTIVE" ? "positive" : "neutral"}>{item.status.toLowerCase()}</Status><ChevronRight aria-hidden="true" size={16} /></span></button>)}</div> : <div className="empty-workspace"><Store aria-hidden="true" size={28} /><h3>No stores found</h3><p>Create a retail location to configure delivery coverage and capacity.</p></div>} {result ? <TablePagination  itemLabel={_uiText("stores")} onPageChange={(page) => setFilters((current) => ({ ...current, page }))} onPageSizeChange={(pageSize) => setFilters((current) => ({ ...current, page: 1, pageSize }))} page={result.page} pageSize={result.pageSize} total={result.total} totalPages={result.totalPages} /> : null}</article>
      <section className="store-detail-panel" aria-live="polite">{detailsLoading ? <GlobalLoader inline label="Loading store operations" /> : details ? <><header className="store-detail-head"><div className="store-detail-identity"><span><Building2 aria-hidden="true" size={22} /></span><div><p className="eyebrow">{details.store.code}</p><h2>{details.store.name}</h2><p><MapPinned aria-hidden="true" size={14} />{details.store.line1}, {details.store.city} · {details.store.postalCode}</p></div></div>{canManage ? <button aria-label="Edit store" className="icon-button" onClick={() => setDialog({ type: "store", item: details.store })} type="button"><Edit3 aria-hidden="true" size={17} /></button> : null}</header><div className="store-policy-row"><span><Sparkles aria-hidden="true" size={17} /><small>Substitutions</small><strong>{details.store.substitutionsEnabled ? details.store.substitutionPolicy.replaceAll("_", " ").toLowerCase() : "Disabled"}</strong></span><span><Truck aria-hidden="true" size={17} /><small>{_uiText("Warehouses")}</small><strong>{details.warehouses.filter((item) => item.assigned).length} assigned</strong></span></div>
        <section className="store-ops-section"><div className="store-ops-heading"><div><p className="eyebrow">Coverage</p><h3>{_uiText("Delivery zones")}</h3> </div>{canManage ? <button className="text-action" onClick={() => setDialog({ type: "zone" })} type="button"><Plus aria-hidden="true" size={15} />{_uiText("Add zone")}</button> : null}</div>{details.zones.length ? <div className="store-zone-grid">{details.zones.map((zone) => <article key={zone.id}><header><span className="store-zone-icon"><MapPinned aria-hidden="true" size={17} /></span><Status tone={zone.status === "ACTIVE" ? "positive" : "neutral"}>{zone.status.toLowerCase()}</Status></header><h4>{zone.name}</h4><p>{zone.postalCodes.join(" · ")}</p><footer><span><IndianRupee aria-hidden="true" size={13} />{zone.deliveryFee} delivery</span><strong>{zone.deliveryDays} transit days</strong>{canManage ? <button aria-label={`Edit ${zone.name}`} onClick={() => setDialog({ type: "zone", item: zone })} type="button"><Edit3 aria-hidden="true" size={14} /></button> : null}</footer></article>)}</div> : <div className="store-inline-empty"><MapPinned aria-hidden="true" size={20} /><span><strong>No delivery coverage yet</strong><small>Add a zone with supported Indian PIN codes.</small></span></div>}</section>
        <section className="store-ops-section"><div className="store-ops-heading"><div><p className="eyebrow">Fulfilment connection</p><h3>{_uiText("Assigned warehouses")}</h3> </div>{canManage ? <button className="text-action" onClick={() => setDialog({ type: "warehouses" })} type="button"><Edit3 aria-hidden="true" size={14} />{_uiText("Manage")}</button> : null}</div><div className="store-assigned-list">{details.warehouses.filter((item) => item.assigned).map((item) => <span key={item.id}><Warehouse aria-hidden="true" size={17} /><span><strong>{item.name}</strong><small>{item.code} · {item.city}</small></span></span>)}{!details.warehouses.some((item) => item.assigned) ? <div className="store-inline-empty"><Warehouse aria-hidden="true" size={20} /><span><strong>No warehouse assigned</strong><small>Connect stock locations used to fulfil this store.</small></span></div> : null}</div></section></> : <div className="empty-workspace"><Store aria-hidden="true" size={28} /><h3>Select a store</h3><p>Choose a location to manage its operations.</p></div>}</section>
    </section>
    {details && <StoreLocalization key={`locale:${tenantId}:${details.store.id}`} storeId={details.store.id} tenantId={tenantId} accessToken={accessToken} canManage={canManage} />}
    {isOwner && details && <StorePayments key={`${tenantId}:${details.store.id}`} storeId={details.store.id} storeName={details.store.name} tenantId={tenantId} accessToken={accessToken} Frame={DialogFrame} />}
    {dialog?.type === "store" ? <StoreDialog accessToken={accessToken} item={dialog.item} onClose={() => setDialog(null)} onSaved={refresh} tenantId={tenantId} /> : null}
    {dialog?.type === "zone" ? <ZoneDialog accessToken={accessToken} item={dialog.item} onClose={() => setDialog(null)} onSaved={refresh} storeId={details.store.id} tenantId={tenantId} /> : null}
    {dialog?.type === "warehouses" ? <WarehouseDialog accessToken={accessToken} items={details.warehouses} onClose={() => setDialog(null)} onSaved={refresh} storeId={details.store.id} tenantId={tenantId} /> : null}
  </AppShell>;
}
