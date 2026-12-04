export function calculateNetPaymentInCents(
  grossAmountInCents: number,
  feeInCents: number,
): number {
  return Math.max(0, grossAmountInCents - feeInCents);
}

export function calculateAppointmentTotalInCents(
  subtotalInCents: number,
  discountInCents: number,
): number {
  return Math.max(0, subtotalInCents - discountInCents);
}

export function allocateDiscountAcrossServices(
  pricesInCents: number[],
  discountInCents: number,
): number[] {
  const subtotal = pricesInCents.reduce((sum, value) => sum + Math.max(0, value), 0);
  if (subtotal <= 0 || discountInCents <= 0) {
    return pricesInCents.map((value) => Math.max(0, value));
  }

  const clampedDiscount = Math.min(subtotal, discountInCents);
  let remainingDiscount = clampedDiscount;

  return pricesInCents.map((price, index) => {
    const safePrice = Math.max(0, price);
    if (index === pricesInCents.length - 1) {
      return Math.max(0, safePrice - remainingDiscount);
    }
    const share = Math.round((safePrice / subtotal) * clampedDiscount);
    const applied = Math.min(safePrice, remainingDiscount, share);
    remainingDiscount -= applied;
    return safePrice - applied;
  });
}

export function calculateCommissionInCents(
  serviceAmountInCents: number,
  commissionRateBps: number,
): number {
  if (serviceAmountInCents <= 0 || commissionRateBps <= 0) {
    return 0;
  }
  const clampedBps = Math.min(10000, Math.max(0, commissionRateBps));
  return Math.round((serviceAmountInCents * clampedBps) / 10000);
}

export function calculateSalonFinancialSplit(params: {
  netRevenueInCents: number;
  totalExpensesInCents: number;
  staffCommissionsInCents: number;
  partnerProLaboreInCents: number;
}): {
  operatingProfitInCents: number;
  salonCashBalanceInCents: number;
} {
  const operatingProfitInCents =
    params.netRevenueInCents -
    params.totalExpensesInCents -
    params.staffCommissionsInCents;
  const salonCashBalanceInCents =
    operatingProfitInCents - params.partnerProLaboreInCents;

  return {
    operatingProfitInCents,
    salonCashBalanceInCents,
  };
}

export function calculateNetProfitInCents(
  netRevenueInCents: number,
  totalExpensesInCents: number,
): number {
  return netRevenueInCents - totalExpensesInCents;
}

export function formatCentsToCsvBrl(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}
