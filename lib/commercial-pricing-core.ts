export type CommercialPriceRow = { item_code: string; description: string; unit_price: string | number; is_active: boolean };
export type CommercialQuoteInput = { maxUsers: number; branchCount: number; warehouseCount: number; termMonths?: number; modules?: string[] };
export type CommercialQuote = { currency: "PGK"; termMonths: number; gstRate: number; subtotal: number; gstAmount: number; totalAmount: number; lineItems: { itemCode: string; description: string; quantity: number; unitPrice: number; termMonths: number; lineTotal: number }[] };

const moneyToCents = (value: string | number): number => {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new Error("Every configured PGK price must be a finite non-negative amount.");
  return Math.round((number + Number.EPSILON) * 100);
};

// Catalogue rates are for a 12-month subscription. Every recurring component
// is prorated to the requested term before tax, with rounding at the line level.
export function calculateCommercialQuote(input: CommercialQuoteInput, catalogue: CommercialPriceRow[]): CommercialQuote {
  const maxUsers = Number(input.maxUsers);
  const branches = Number(input.branchCount);
  const warehouses = Number(input.warehouseCount);
  const termMonths = Number(input.termMonths ?? 12);
  if (![maxUsers, branches, warehouses, termMonths].every(Number.isSafeInteger) ||
      maxUsers < 1 || branches < 1 || warehouses < 0 || termMonths < 1 || termMonths > 60) {
    throw new Error("Proposal quantities or licence term are invalid.");
  }
  const byCode = new Map<string, CommercialPriceRow>(catalogue.filter((item) => item.is_active !== false).map((item) => [item.item_code, item]));
  const specs: Array<[string, number]> = [
    ["base_license", 1],
    ["user_seat", maxUsers],
    ["branch", branches],
    ["warehouse", warehouses],
    ...[...new Set(input.modules || [])].sort().map((moduleCode): [string, number] => ["module:" + moduleCode, 1]),
  ];
  const lineItems: CommercialQuote["lineItems"] = [];
  let subtotalCents = 0;
  for (const [itemCode, quantity] of specs) {
    if (!quantity) continue;
    const price = byCode.get(itemCode);
    if (!price) throw new Error("Pricing is not configured for " + itemCode + ". A Super Admin must publish its PGK rate before the proposal can be approved.");
    const unitCents = moneyToCents(price.unit_price);
    const annualCents = unitCents * quantity;
    if (!Number.isSafeInteger(annualCents)) throw new Error("Commercial quote exceeds the supported amount.");
    const lineCents = Math.round(annualCents * termMonths / 12);
    if (!Number.isSafeInteger(lineCents)) throw new Error("Commercial quote exceeds the supported amount.");
    subtotalCents += lineCents;
    lineItems.push({ itemCode, description: price.description, quantity, unitPrice: unitCents / 100, termMonths, lineTotal: lineCents / 100 });
  }
  const gstCents = Math.round(subtotalCents * 0.10);
  const totalCents = subtotalCents + gstCents;
  return {
    currency: "PGK",
    termMonths,
    gstRate: 0.10,
    subtotal: subtotalCents / 100,
    gstAmount: gstCents / 100,
    totalAmount: totalCents / 100,
    lineItems,
  };
}
