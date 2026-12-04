export type AppointmentStatus =
  | "SCHEDULED"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type PaymentType = "DEPOSIT" | "FINAL" | "FULL";

export type PaymentMethod = "PIX" | "CASH" | "DEBIT_CARD" | "CREDIT_CARD";

export type ExpenseCategoryKind = "FIXED" | "SUPPLY" | "PRO_LABORE" | "OTHER";

export type ProfessionalRole = "PARTNER" | "STAFF";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface ProfessionalItem {
  id: string;
  name: string;
  role: ProfessionalRole;
  specialty: string | null;
  defaultCommissionRateBps: number;
  isActive: boolean;
  isPrivatePartner?: boolean;
}

export interface CommissionServiceItem {
  id: string;
  appointmentId: string;
  startsAt: string;
  status: AppointmentStatus;
  clientName: string;
  serviceNameSnapshot: string;
  priceInCentsSnapshot: number;
  commissionRateBps: number;
  commissionAmountInCents: number;
  commissionPaidAt: string | null;
}

export interface ProfessionalCommissionSummary {
  professionalId: string;
  name: string;
  role: ProfessionalRole;
  specialty: string | null;
  defaultCommissionRateBps: number;
  isActive: boolean;
  isPrivatePartner?: boolean;
  completedServicesCount: number;
  revenueGeneratedInCents: number;
  totalCommissionInCents: number;
  paidCommissionInCents: number;
  pendingCommissionInCents: number;
  items: CommissionServiceItem[];
}

export interface ClientSummary {
  id: string;
  name: string;
  phone: string;
  birthDay: number | null;
  birthMonth: number | null;
  birthYear: number | null;
  appointmentsCount: number;
  createdAt: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  defaultPriceInCents: number;
  defaultDurationMinutes: number;
  isActive: boolean;
}

export interface AppointmentServiceSnapshot {
  id: string;
  serviceId: string | null;
  professionalId: string | null;
  serviceNameSnapshot: string;
  professionalNameSnapshot: string;
  priceInCentsSnapshot: number;
  durationMinutesSnapshot: number;
  commissionRateBps: number;
  commissionAmountInCents: number;
  commissionPaidAt: string | null;
  isCommissionHidden?: boolean;
}

export interface PaymentItem {
  id: string;
  appointmentId: string;
  type: PaymentType;
  method: PaymentMethod;
  grossAmountInCents: number;
  feeInCents: number;
  netAmountInCents: number;
  paidAt: string;
  appointment?: {
    id: string;
    startsAt: string;
    client: {
      id: string;
      name: string;
      phone: string;
    };
    services?: AppointmentServiceSnapshot[];
  };
}

export interface AppointmentItem {
  id: string;
  clientId: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  subtotalInCents: number;
  discountInCents: number;
  totalInCents: number;
  isSqueezeIn: boolean;
  notes: string | null;
  reminderSentAt: string | null;
  paidInCents?: number;
  remainingInCents?: number;
  client: {
    id: string;
    name: string;
    phone: string;
  };
  services: AppointmentServiceSnapshot[];
  payments: PaymentItem[];
}

export interface ClientDetailResponse {
  client: {
    id: string;
    name: string;
    phone: string;
    birthDay: number | null;
    birthMonth: number | null;
    birthYear: number | null;
    createdAt: string;
    totalSpentInCents: number;
    appointments: Array<Omit<AppointmentItem, "client">>;
  };
}

export interface WhatsAppQueueItem {
  appointmentId: string;
  startsAt: string;
  status: AppointmentStatus;
  clientName: string;
  clientPhone: string;
  serviceNames: string[];
  message: string;
  whatsappUrl: string;
  reminderSentAt: string | null;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  kind: ExpenseCategoryKind;
}

export interface ExpenseItem {
  id: string;
  categoryId: string;
  description: string;
  amountInCents: number;
  incurredOn: string;
  notes: string | null;
  category: ExpenseCategory;
}

export interface MonthlyChartPoint {
  month: string;
  netRevenueInCents: number;
  expensesInCents: number;
  netProfitInCents: number;
}

export interface ProfessionalPerformance {
  professionalId: string;
  name: string;
  role: ProfessionalRole;
  specialty: string | null;
  defaultCommissionRateBps: number;
  servicesCount: number;
  revenueGeneratedInCents: number;
  commissionInCents: number;
  paidInCents: number;
  pendingInCents: number;
}

export interface BirthdayClient {
  id: string;
  name: string;
  phone: string;
  birthDay: number;
  birthMonth: number;
  isToday: boolean;
  whatsappUrl: string;
}

export interface DashboardSummary {
  month: string;
  todayAppointmentsCount: number;
  totalMonthAppointmentsCount: number;
  appointmentsByStatus: {
    scheduled: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    noShow: number;
  };
  grossRevenueInCents: number;
  totalFeesInCents: number;
  netRevenueInCents: number;
  totalExpensesInCents: number;
  netProfitInCents: number;
  staffCommissionsInCents: number;
  staffCommissionsPaidInCents: number;
  staffCommissionsPendingInCents: number;
  operatingProfitInCents: number;
  myProLabore: ProfessionalPerformance | null;
  staffPerformance: ProfessionalPerformance[];
  upcomingBirthdays: BirthdayClient[];
  monthlySeries: MonthlyChartPoint[];
}

export interface AppSettings {
  id: string;
  businessName: string;
  whatsappReminderTemplate: string;
  whatsappBirthdayTemplate: string;
  updatedAt: string;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
