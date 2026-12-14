export type CommercialPriceRow = { item_code: string; description: string; unit_price: string | number; is_active: boolean };
export type CommercialQuoteInput = { maxUsers: number; branchCount: number; warehouseCount: number; termMonths?: number; modules?: string[] };
export type CommercialQuote = { currency: "PGK"; termMonths: number; gstRate: number; subtotal: number; gstAmount: number; totalAmount: number; lineItems: { itemCode: string; description: string; quantity: number; unitPrice: number; termMonths: number; lineTotal: number }[] };
export function calculateCommercialQuote(input: CommercialQuoteInput, catalogue: CommercialPriceRow[]): CommercialQuote;
