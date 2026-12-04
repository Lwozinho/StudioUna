import { describe, expect, it } from "vitest";
import {
  allocateDiscountAcrossServices,
  calculateAppointmentTotalInCents,
  calculateCommissionInCents,
  calculateNetPaymentInCents,
  calculateNetProfitInCents,
  calculateSalonFinancialSplit,
  formatCentsToCsvBrl,
} from "./currency.js";

describe("currency and commission utilities", () => {
  it("calculates net payment discounting card fees safely", () => {
    expect(calculateNetPaymentInCents(15000, 450)).toBe(14550);
    expect(calculateNetPaymentInCents(5000, 7000)).toBe(0);
  });

  it("calculates appointment total with discount", () => {
    expect(calculateAppointmentTotalInCents(17500, 1500)).toBe(16000);
  });

  it("allocates appointment discount proportionally across services without losing cents", () => {
    const allocated = allocateDiscountAcrossServices([18000, 3500], 1500);
    expect(allocated.reduce((sum, v) => sum + v, 0)).toBe(20000);
    expect(allocated[0]).toBeGreaterThan(allocated[1]!);
  });

  it("calculates percentage commission in basis points without discounting card fees", () => {
    expect(calculateCommissionInCents(15000, 4000)).toBe(6000);
    expect(calculateCommissionInCents(20000, 4550)).toBe(9100);
    expect(calculateCommissionInCents(10000, 15000)).toBe(10000);
    expect(calculateCommissionInCents(10000, 0)).toBe(0);
  });

  it("calculates salon operating profit and cash balance after staff commissions and partner pro-labore", () => {
    const split = calculateSalonFinancialSplit({
      netRevenueInCents: 1000000,
      totalExpensesInCents: 200000,
      staffCommissionsInCents: 250000,
      partnerProLaboreInCents: 300000,
    });
    expect(split.operatingProfitInCents).toBe(550000);
    expect(split.salonCashBalanceInCents).toBe(250000);
  });

  it("calculates net profit allowing negative monthly balance", () => {
    expect(calculateNetProfitInCents(350000, 120000)).toBe(230000);
    expect(calculateNetProfitInCents(80000, 100000)).toBe(-20000);
  });

  it("formats cents to pt-BR CSV format", () => {
    expect(formatCentsToCsvBrl(15050)).toBe("150,50");
  });
});
