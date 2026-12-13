import assert from "node:assert/strict";
import { calculateCommercialQuote } from "../lib/commercial-pricing-core.mjs";

const catalogue = [
  { item_code: "base_license", description: "Base company licence", unit_price: "1000.00", is_active: true },
  { item_code: "user_seat", description: "Named user", unit_price: "20.00", is_active: true },
  { item_code: "branch", description: "Branch", unit_price: "100.00", is_active: true },
  { item_code: "warehouse", description: "Warehouse", unit_price: "50.00", is_active: true },
  { item_code: "module:hr_payroll", description: "HR and Payroll", unit_price: "30.00", is_active: true },
];
const quote = calculateCommercialQuote({ maxUsers: 10, branchCount: 2, warehouseCount: 1, termMonths: 12, modules: ["hr_payroll"] }, catalogue);
assert.equal(quote.currency, "PGK");
assert.equal(quote.subtotal, 1480);
assert.equal(quote.gstRate, 0.10);
assert.equal(quote.gstAmount, 148);
assert.equal(quote.totalAmount, 1628);
const sixMonthQuote = calculateCommercialQuote({ maxUsers: 10, branchCount: 2, warehouseCount: 1, termMonths: 6, modules: ["hr_payroll"] }, catalogue);
assert.equal(sixMonthQuote.subtotal, 740);
assert.equal(sixMonthQuote.gstAmount, 74);
assert.equal(sixMonthQuote.totalAmount, 814);
const twoYearQuote = calculateCommercialQuote({ maxUsers: 10, branchCount: 2, warehouseCount: 1, termMonths: 24, modules: ["hr_payroll"] }, catalogue);
assert.equal(twoYearQuote.subtotal, 2960);
assert.equal(twoYearQuote.gstAmount, 296);
assert.equal(twoYearQuote.totalAmount, 3256);
assert.throws(() => calculateCommercialQuote({ maxUsers: 1, branchCount: 1, warehouseCount: 1, modules: [] }, []), /Pricing is not configured/);
assert.throws(() => calculateCommercialQuote({ maxUsers: 0, branchCount: 1, warehouseCount: 1, modules: [] }, catalogue), /quantities or licence term are invalid/);
assert.throws(() => calculateCommercialQuote({ maxUsers: 1, branchCount: 1, warehouseCount: 1, modules: [] }, [{ item_code: "base_license", description: "Invalid", unit_price: "-1", is_active: true }]), /non-negative/);
console.log("Commercial pricing tests passed: annual PGK rates are prorated to the selected term; 10% GST is calculated in integer cents, and missing rates/invalid quantities fail closed.");
