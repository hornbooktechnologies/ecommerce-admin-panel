// Match identities rather than SKU labels: two merchants can sell the same variant.
export function prepareInventoryReorder(balance, options) {
  const available = balance.onHandQuantity - balance.reservedQuantity - balance.quarantineQuantity;
  if (available > 0 && (balance.reorderPointQuantity == null || available > balance.reorderPointQuantity)) {
    throw new Error("Stock is no longer below its reorder threshold.");
  }
  const warehouse = options.warehouses.find(row => row.id === balance.warehouseId);
  const offer = options.offers.find(row => row.id === balance.offerId);
  if (!warehouse || !offer || warehouse.merchantId !== offer.merchantId)
    throw new Error("This offer or warehouse is no longer available for purchasing.");
  if (!options.suppliers.length) throw new Error("Add an active supplier in Procurement before creating a draft.");
  return {supplierId:"", warehouseId:warehouse.id, expectedAt:"", notes:"",
    items:[{offerId:offer.id, quantity:balance.reorderQuantity > 0 ? balance.reorderQuantity : "",
      unitCost:offer.unitCost ?? "", taxRate:0}]};
}
