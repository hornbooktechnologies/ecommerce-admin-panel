"use client";
import {useRef,useState} from "react";
import {PackagePlus,Plus,X} from "lucide-react";
import {useLocalization as useUiLocalization} from "@/localization/provider";
import {createPurchaseOrderRequest} from "@/lib/api-client";
import {ConfirmActionButton} from "@/components/use-unsaved-changes";
import {Dialog,ErrorState,useDialog} from "./procurement-dialog-shell";

const money = new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR",maximumFractionDigits:2});
export function PurchaseOrderDialog({ accessToken, onClose, onSaved, options, tenantId, reorderForm }) {
 const {t: _uiText}=useUiLocalization();

  const [form, setForm] = useState(() => reorderForm ?? ({ supplierId: options.suppliers[0]?.id || "",
    warehouseId: options.warehouses[0]?.id || "", expectedAt: "", notes: "", items: [] }));
  const [saving, setSaving] = useState(false); const [error, setError] = useState(""); const ref = useRef(null);
  useDialog(true, onClose, ref, saving);
  const warehouse = options.warehouses.find((item) => item.id === form.warehouseId);
  const offers = options.offers.filter((item) => item.merchantId === warehouse?.merchantId);
  const total = form.items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitCost || 0) * (1 + Number(item.taxRate || 0) / 100), 0);
  function addLine() { const used = new Set(form.items.map((item) => item.offerId)); const offer = offers.find((item) => !used.has(item.id));
    if (!offer) return; setForm((current) => ({ ...current, items: [...current.items,
      { offerId: offer.id, quantity: 1, unitCost: offer.unitCost || 0, taxRate: 0 }] })); }
  function setLine(index, field, value) { setForm((current) => ({ ...current, items: current.items.map((item, itemIndex) => {
    if (itemIndex !== index) return item; if (field === "offerId") { const offer = offers.find((option) => option.id === value);
      return { ...item, offerId: value, unitCost: offer?.unitCost || 0 }; } return { ...item, [field]: value }; }) })); }
  async function submit(event) { event.preventDefault(); setError(""); if (!form.items.length) { setError("Add at least one product line."); return; }
    setSaving(true); try { const order = await createPurchaseOrderRequest({ ...form, expectedAt: form.expectedAt || null,
      items: form.items.map((item) => ({ ...item, quantity: Number(item.quantity), unitCost: Number(item.unitCost), taxRate: Number(item.taxRate) })) }, accessToken, tenantId); onSaved(order); }
    catch (requestError) { setError(requestError.message || "Purchase order could not be created."); } finally { setSaving(false); } }
  return <Dialog><div className="procurement-dialog-backdrop" role="presentation"><form aria-labelledby="po-dialog-title" className="procurement-dialog procurement-dialog-wide" onSubmit={submit} ref={ref} role="dialog" aria-modal="true">
    <header><div><p className="eyebrow">Purchase order</p><h2 id="po-dialog-title">Create purchase order</h2><p>{reorderForm ? _uiText("Choose a supplier and review the quantity and unit cost. Saving a draft does not change stock.") : "Build a draft, review its landed value, then approve it for receiving."}</p></div><button aria-label="Close purchase order dialog" className="icon-button" disabled={saving} onClick={onClose} type="button"><X aria-hidden="true" size={20} /></button></header>
    <div className="procurement-dialog-body"><ErrorState>{error}</ErrorState><div className="form-grid procurement-order-basics">
      <label className="form-field"><span>Supplier <em>*</em></span><select required value={form.supplierId} onChange={(event) => setForm((current) => ({ ...current, supplierId: event.target.value }))}><option value="">Select supplier</option>{options.suppliers.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.code}</option>)}</select></label>
      <label className="form-field"><span>Receiving warehouse <em>*</em></span><select disabled={Boolean(reorderForm)} required value={form.warehouseId} onChange={(event) => setForm((current) => ({ ...current, warehouseId: event.target.value, items: [] }))}><option value="">Select warehouse</option>{options.warehouses.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.code}</option>)}</select></label>
      <label className="form-field"><span>Expected date</span><input type="date" value={form.expectedAt} onChange={(event) => setForm((current) => ({ ...current, expectedAt: event.target.value }))} /></label>
      <label className="form-field"><span>{_uiText("Notes")}</span><input value={form.notes} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} /></label>
    </div><section className="procurement-lines"><div><span><p className="eyebrow">Order lines</p><h3>Products and cost</h3></span>{!reorderForm && <button className="button button-secondary" disabled={!offers.some((offer) => !form.items.some((line) => line.offerId === offer.id))} onClick={addLine} type="button"><Plus aria-hidden="true" size={16} />Add line</button>}</div>
      {form.items.map((line, index) => <div className="procurement-line" key={`${line.offerId}-${index}`}><label className="form-field"><span>{_uiText("Product")}</span><select disabled={Boolean(reorderForm)} value={line.offerId} onChange={(event) => setLine(index, "offerId", event.target.value)}>{offers.filter((offer) => offer.id === line.offerId || !form.items.some((item) => item.offerId === offer.id)).map((offer) => <option key={offer.id} value={offer.id}>{offer.productName} · {offer.variantName} · {offer.sku}</option>)}</select></label><label className="form-field"><span>{_uiText("Quantity")}</span><input min="0.001" required step="0.001" type="number" value={line.quantity} onChange={(event) => setLine(index, "quantity", event.target.value)} /></label><label className="form-field"><span>Unit cost</span><input min="0" required step="0.01" type="number" value={line.unitCost} onChange={(event) => setLine(index, "unitCost", event.target.value)} /></label><label className="form-field"><span>GST %</span><input min="0" max="100" step="0.01" type="number" value={line.taxRate} onChange={(event) => setLine(index, "taxRate", event.target.value)} /></label><strong>{money.format(Number(line.quantity || 0) * Number(line.unitCost || 0) * (1 + Number(line.taxRate || 0) / 100))}</strong>{!reorderForm && <ConfirmActionButton itemLabel="Order line {number}" number={index + 1} aria-label="Remove line" className="icon-button procurement-remove-line" onClick={() => setForm((current) => ({ ...current, items: current.items.filter((_, itemIndex) => itemIndex !== index) }))} type="button"><X aria-hidden="true" size={17} /></ConfirmActionButton>}</div>)}
      {!form.items.length ? <div className="procurement-empty-lines"><PackagePlus aria-hidden="true" size={26} /><p>Add products supplied to the selected warehouse.</p></div> : null}
    </section></div><footer><span>{form.items.length} line{form.items.length === 1 ? "" : "s"} · <strong>{money.format(total)}</strong></span><div><button className="button button-secondary" disabled={saving} onClick={onClose} type="button">{_uiText("Cancel")}</button><button className="button button-primary" disabled={saving || !form.items.length} type="submit">{saving ? "Creating…" : "Create draft"}</button></div></footer>
  </form></div></Dialog>;
}
