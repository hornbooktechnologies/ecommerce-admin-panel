// Pass the same warehouse-scoped offer list used by the manual picker.
export function matchReceiptBarcode(eligibleOffers, code) {
  if (typeof code !== "string" || !code.trim()) return {state:"empty"};
  const matches = eligibleOffers.filter(offer => offer.barcode === code);
  if (matches.length !== 1) return {state:matches.length ? "ambiguous" : "missing"};
  return {state:"matched", offer:matches[0]};
}

export function receiptOfferLabel(offer) {
  const variant = [offer.colorName, offer.sizeName].filter(Boolean).join(" / ");
  return [offer.productName, variant || offer.variantName, offer.sku, offer.storeName,
    offer.sellerSku !== offer.sku && offer.sellerSku].filter(Boolean).join(" · ");
}
