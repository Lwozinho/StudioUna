import type {
  AppointmentStatus,
  ExpenseCategoryKind,
  PaymentMethod,
  PaymentType,
  ProfessionalRole,
} from "../types/domain";

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  SCHEDULED: "Agendado",
  CONFIRMED: "Confirmado",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
  NO_SHOW: "Faltou",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: "Pix",
  CASH: "Dinheiro",
  DEBIT_CARD: "Débito",
  CREDIT_CARD: "Crédito",
};

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  DEPOSIT: "Sinal",
  FINAL: "Restante",
  FULL: "Integral",
};

export const EXPENSE_KIND_LABELS: Record<ExpenseCategoryKind, string> = {
  FIXED: "Despesa Fixa",
  SUPPLY: "Insumos",
  PRO_LABORE: "Pró-labore",
  OTHER: "Outros",
};

export const PROFESSIONAL_ROLE_LABELS: Record<ProfessionalRole, string> = {
  PARTNER: "Sócia (Admin)",
  STAFF: "Profissional",
};

export function formatCommissionRateBps(bps: number): string {
  const percent = bps / 100;
  return `${Number.isInteger(percent) ? percent : percent.toFixed(1).replace(".", ",")}%`;
}

export function parsePercentInputToBps(input: string): number {
  const normalized = input.replace(",", ".").replace(/[^\d.]/g, "");
  const numeric = Number(normalized);
  if (!Number.isFinite(numeric) || numeric < 0) {
    return 0;
  }
  return Math.min(10000, Math.round(numeric * 100));
}
