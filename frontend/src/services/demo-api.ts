import type {
  AppointmentItem,
  AppointmentStatus,
  AppSettings,
  AuthUser,
  BirthdayClient,
  ClientDetailResponse,
  ClientSummary,
  DashboardSummary,
  ExpenseCategory,
  ExpenseItem,
  MonthlyChartPoint,
  PaymentItem,
  PaymentMethod,
  PaymentType,
  ProfessionalCommissionSummary,
  ProfessionalItem,
  ProfessionalPerformance,
  ProfessionalRole,
  ServiceItem,
  WhatsAppQueueItem,
} from "../types/domain";
import {
  buildBrazilIsoDateTime,
  formatTime,
  getCurrentMonthIso,
  getTodayIso,
} from "../utils/format-date";
import { ApiRequestError, getStoredSession, type StoredSession } from "./api-client";

export const DEMO_USERS: Record<string, AuthUser> = {
  "dalila@studiouna.com": {
    id: "demo-admin-dalila",
    name: "Dalila de Paula",
    email: "dalila@studiouna.com",
  },
  "roberta@studiouna.com": {
    id: "demo-admin-roberta",
    name: "Roberta",
    email: "roberta@studiouna.com",
  },
};

export const DEMO_USER: AuthUser = DEMO_USERS["dalila@studiouna.com"]!;

interface DemoProfessionalRecord extends ProfessionalItem {
  userId: string | null;
}

function getActiveDemoUserId(): string {
  return getStoredSession()?.user.id ?? DEMO_USER.id;
}

function isOtherDemoPartner(
  prof: { role: ProfessionalRole; userId: string | null },
  activeUserId: string,
): boolean {
  return prof.role === "PARTNER" && prof.userId !== activeUserId;
}

interface DemoClientRecord {
  id: string;
  name: string;
  phone: string;
  birthDay: number | null;
  birthMonth: number | null;
  birthYear: number | null;
  createdAt: string;
}

function shiftIsoDate(dateIso: string, deltaDays: number): string {
  const [year, month, day] = dateIso.split("-").map(Number);
  const date = new Date(
    Date.UTC(year ?? 2026, (month ?? 1) - 1, (day ?? 1) + deltaDays),
  );
  return date.toISOString().slice(0, 10);
}

function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const date = new Date(
    Date.UTC(year ?? 2026, (month ?? 1) - 1 + deltaMonths, 1),
  );
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

function getBrazilDateKey(isoString: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(isoString));
}

function getBrazilMonthKey(isoString: string): string {
  return getBrazilDateKey(isoString).slice(0, 7);
}

function allocateDiscount(prices: number[], discount: number): number[] {
  const subtotal = prices.reduce((sum, v) => sum + Math.max(0, v), 0);
  if (subtotal <= 0 || discount <= 0) return prices.map((v) => Math.max(0, v));
  const clamped = Math.min(subtotal, discount);
  let remaining = clamped;
  return prices.map((p, idx) => {
    const safe = Math.max(0, p);
    if (idx === prices.length - 1) return Math.max(0, safe - remaining);
    const share = Math.round((safe / subtotal) * clamped);
    const applied = Math.min(safe, remaining, share);
    remaining -= applied;
    return safe - applied;
  });
}

function calcCommission(amountInCents: number, rateBps: number): number {
  if (amountInCents <= 0 || rateBps <= 0) return 0;
  return Math.round((amountInCents * Math.min(10000, rateBps)) / 10000);
}

function createInitialState() {
  const today = getTodayIso();
  const yesterday = shiftIsoDate(today, -1);
  const twoDaysAgo = shiftIsoDate(today, -2);
  const tomorrow = shiftIsoDate(today, 1);
  const inTwoDays = shiftIsoDate(today, 2);
  const inFourDays = shiftIsoDate(today, 4);
  const inSixDays = shiftIsoDate(today, 6);

  const todayMonth = Number(today.slice(5, 7));
  const todayDay = Number(today.slice(8, 10));
  const nextBirthdayDay = todayDay <= 25 ? todayDay + 3 : 28;
  const secondBirthdayDay = todayDay <= 20 ? todayDay + 8 : 15;

  const settings: AppSettings = {
    id: "demo-settings",
    businessName: "Studio Una",
    whatsappReminderTemplate:
      "Olá, {cliente}! Passando para confirmar seu horário hoje às {horario} ({servicos}) no {studio}. Qualquer imprevisto, me avise por aqui!",
    whatsappBirthdayTemplate:
      "Feliz aniversário, {cliente}! O {studio} deseja um novo ciclo lindo e preparou um mimo especial para você neste mês. Quando quiser agendar, estamos por aqui!",
    updatedAt: new Date().toISOString(),
  };

  const professionals: DemoProfessionalRecord[] = [
    {
      id: "prof-dalila",
      userId: "demo-admin-dalila",
      name: "Dalila de Paula",
      role: "PARTNER",
      specialty: "Nail Design",
      defaultCommissionRateBps: 5000,
      isActive: true,
    },
    {
      id: "prof-roberta",
      userId: "demo-admin-roberta",
      name: "Roberta",
      role: "PARTNER",
      specialty: "Design de Sobrancelhas & Estética",
      defaultCommissionRateBps: 5000,
      isActive: true,
    },
    {
      id: "prof-ana",
      userId: null,
      name: "Ana Clara",
      role: "STAFF",
      specialty: "Manicure e Pedicure",
      defaultCommissionRateBps: 4000,
      isActive: true,
    },
    {
      id: "prof-larissa",
      userId: null,
      name: "Larissa Souza",
      role: "STAFF",
      specialty: "Cabelo & Escova",
      defaultCommissionRateBps: 4500,
      isActive: true,
    },
  ];

  const clients: DemoClientRecord[] = [
    {
      id: "cli-1",
      name: "Mariana Oliveira",
      phone: "5511998421122",
      birthDay: todayDay,
      birthMonth: todayMonth,
      birthYear: 1995,
      createdAt: `${twoDaysAgo}T14:00:00.000Z`,
    },
    {
      id: "cli-2",
      name: "Camila Santos",
      phone: "5511987654321",
      birthDay: nextBirthdayDay,
      birthMonth: todayMonth,
      birthYear: null,
      createdAt: `${twoDaysAgo}T15:00:00.000Z`,
    },
    {
      id: "cli-3",
      name: "Juliana Mendes",
      phone: "5511974123344",
      birthDay: secondBirthdayDay,
      birthMonth: todayMonth,
      birthYear: 1992,
      createdAt: `${yesterday}T11:30:00.000Z`,
    },
    {
      id: "cli-4",
      name: "Beatriz Costa",
      phone: "5511965542211",
      birthDay: 18,
      birthMonth: todayMonth === 12 ? 1 : todayMonth + 1,
      birthYear: null,
      createdAt: `${yesterday}T16:15:00.000Z`,
    },
    {
      id: "cli-5",
      name: "Fernanda Lima",
      phone: "5511991237788",
      birthDay: null,
      birthMonth: null,
      birthYear: null,
      createdAt: `${today}T10:00:00.000Z`,
    },
  ];

  const services: ServiceItem[] = [
    {
      id: "srv-1",
      name: "Alongamento em Gel",
      defaultPriceInCents: 18000,
      defaultDurationMinutes: 150,
      isActive: true,
    },
    {
      id: "srv-2",
      name: "Manutenção de Gel",
      defaultPriceInCents: 13000,
      defaultDurationMinutes: 105,
      isActive: true,
    },
    {
      id: "srv-3",
      name: "Design de Sobrancelhas + Brow Lamination",
      defaultPriceInCents: 11000,
      defaultDurationMinutes: 60,
      isActive: true,
    },
    {
      id: "srv-4",
      name: "Esmaltação em Gel",
      defaultPriceInCents: 8500,
      defaultDurationMinutes: 60,
      isActive: true,
    },
    {
      id: "srv-5",
      name: "Escova Modelada + Tratamento",
      defaultPriceInCents: 12000,
      defaultDurationMinutes: 75,
      isActive: true,
    },
    {
      id: "srv-6",
      name: "Nail Art Personalizada",
      defaultPriceInCents: 3500,
      defaultDurationMinutes: 30,
      isActive: true,
    },
  ];

  const categories: ExpenseCategory[] = [
    { id: "cat-1", name: "Aluguel e Condomínio", kind: "FIXED" },
    { id: "cat-2", name: "Energia e Internet", kind: "FIXED" },
    { id: "cat-3", name: "Gel, Tips e Esmaltes", kind: "SUPPLY" },
    { id: "cat-4", name: "Descartáveis e Esterilização", kind: "SUPPLY" },
    { id: "cat-5", name: "Pró-labore Extra Sócias", kind: "PRO_LABORE" },
    { id: "cat-6", name: "Marketing e Outros", kind: "OTHER" },
  ];

  const appointments: AppointmentItem[] = [
    {
      id: "apt-1",
      clientId: "cli-1",
      startsAt: buildBrazilIsoDateTime(today, "09:00"),
      endsAt: buildBrazilIsoDateTime(today, "11:30"),
      status: "COMPLETED",
      subtotalInCents: 21500,
      discountInCents: 1500,
      totalInCents: 20000,
      isSqueezeIn: false,
      notes: "Aniversariante do dia! Ganhou mimo especial.",
      reminderSentAt: buildBrazilIsoDateTime(today, "07:45"),
      client: { id: "cli-1", name: "Mariana Oliveira", phone: "5511998421122" },
      services: [
        {
          id: "as-1",
          serviceId: "srv-1",
          professionalId: "prof-dalila",
          serviceNameSnapshot: "Alongamento em Gel",
          professionalNameSnapshot: "Dalila de Paula",
          priceInCentsSnapshot: 18000,
          durationMinutesSnapshot: 150,
          commissionRateBps: 5000,
          commissionAmountInCents: 8372,
          commissionPaidAt: null,
        },
        {
          id: "as-2",
          serviceId: "srv-6",
          professionalId: "prof-dalila",
          serviceNameSnapshot: "Nail Art Personalizada",
          professionalNameSnapshot: "Dalila de Paula",
          priceInCentsSnapshot: 3500,
          durationMinutesSnapshot: 30,
          commissionRateBps: 5000,
          commissionAmountInCents: 1628,
          commissionPaidAt: null,
        },
      ],
      payments: [],
    },
    {
      id: "apt-2",
      clientId: "cli-2",
      startsAt: buildBrazilIsoDateTime(today, "09:30"),
      endsAt: buildBrazilIsoDateTime(today, "10:30"),
      status: "COMPLETED",
      subtotalInCents: 11000,
      discountInCents: 0,
      totalInCents: 11000,
      isSqueezeIn: false,
      notes: "Atendimento simultâneo em outra cabine (Roberta).",
      reminderSentAt: buildBrazilIsoDateTime(today, "08:00"),
      client: { id: "cli-2", name: "Camila Santos", phone: "5511987654321" },
      services: [
        {
          id: "as-3",
          serviceId: "srv-3",
          professionalId: "prof-roberta",
          serviceNameSnapshot: "Design de Sobrancelhas + Brow Lamination",
          professionalNameSnapshot: "Roberta",
          priceInCentsSnapshot: 11000,
          durationMinutesSnapshot: 60,
          commissionRateBps: 5000,
          commissionAmountInCents: 5500,
          commissionPaidAt: null,
        },
      ],
      payments: [],
    },
    {
      id: "apt-3",
      clientId: "cli-3",
      startsAt: buildBrazilIsoDateTime(today, "14:00"),
      endsAt: buildBrazilIsoDateTime(today, "15:00"),
      status: "CONFIRMED",
      subtotalInCents: 8500,
      discountInCents: 0,
      totalInCents: 8500,
      isSqueezeIn: false,
      notes: "Já pagou sinal no Pix.",
      reminderSentAt: buildBrazilIsoDateTime(today, "08:20"),
      client: { id: "cli-3", name: "Juliana Mendes", phone: "5511974123344" },
      services: [
        {
          id: "as-4",
          serviceId: "srv-4",
          professionalId: "prof-ana",
          serviceNameSnapshot: "Esmaltação em Gel",
          professionalNameSnapshot: "Ana Clara",
          priceInCentsSnapshot: 8500,
          durationMinutesSnapshot: 60,
          commissionRateBps: 4000,
          commissionAmountInCents: 3400,
          commissionPaidAt: null,
        },
      ],
      payments: [],
    },
    {
      id: "apt-4",
      clientId: "cli-4",
      startsAt: buildBrazilIsoDateTime(today, "15:30"),
      endsAt: buildBrazilIsoDateTime(today, "16:45"),
      status: "SCHEDULED",
      subtotalInCents: 12000,
      discountInCents: 0,
      totalInCents: 12000,
      isSqueezeIn: false,
      notes: "Escova para evento à noite.",
      reminderSentAt: null,
      client: { id: "cli-4", name: "Beatriz Costa", phone: "5511965542211" },
      services: [
        {
          id: "as-5",
          serviceId: "srv-5",
          professionalId: "prof-larissa",
          serviceNameSnapshot: "Escova Modelada + Tratamento",
          professionalNameSnapshot: "Larissa Souza",
          priceInCentsSnapshot: 12000,
          durationMinutesSnapshot: 75,
          commissionRateBps: 4500,
          commissionAmountInCents: 5400,
          commissionPaidAt: null,
        },
      ],
      payments: [],
    },
    {
      id: "apt-5",
      clientId: "cli-5",
      startsAt: buildBrazilIsoDateTime(yesterday, "10:00"),
      endsAt: buildBrazilIsoDateTime(yesterday, "11:45"),
      status: "COMPLETED",
      subtotalInCents: 13000,
      discountInCents: 0,
      totalInCents: 13000,
      isSqueezeIn: false,
      notes: "Comissão já repassada à Ana Clara.",
      reminderSentAt: buildBrazilIsoDateTime(yesterday, "08:00"),
      client: { id: "cli-5", name: "Fernanda Lima", phone: "5511991237788" },
      services: [
        {
          id: "as-6",
          serviceId: "srv-2",
          professionalId: "prof-ana",
          serviceNameSnapshot: "Manutenção de Gel",
          professionalNameSnapshot: "Ana Clara",
          priceInCentsSnapshot: 13000,
          durationMinutesSnapshot: 105,
          commissionRateBps: 4000,
          commissionAmountInCents: 5200,
          commissionPaidAt: buildBrazilIsoDateTime(yesterday, "18:30"),
        },
      ],
      payments: [],
    },
    {
      id: "apt-6",
      clientId: "cli-1",
      startsAt: buildBrazilIsoDateTime(tomorrow, "10:00"),
      endsAt: buildBrazilIsoDateTime(tomorrow, "11:15"),
      status: "SCHEDULED",
      subtotalInCents: 12000,
      discountInCents: 0,
      totalInCents: 12000,
      isSqueezeIn: false,
      notes: null,
      reminderSentAt: null,
      client: { id: "cli-1", name: "Mariana Oliveira", phone: "5511998421122" },
      services: [
        {
          id: "as-7",
          serviceId: "srv-5",
          professionalId: "prof-larissa",
          serviceNameSnapshot: "Escova Modelada + Tratamento",
          professionalNameSnapshot: "Larissa Souza",
          priceInCentsSnapshot: 12000,
          durationMinutesSnapshot: 75,
          commissionRateBps: 4500,
          commissionAmountInCents: 5400,
          commissionPaidAt: null,
        },
      ],
      payments: [],
    },
    {
      id: "apt-7",
      clientId: "cli-2",
      startsAt: buildBrazilIsoDateTime(inTwoDays, "10:00"),
      endsAt: buildBrazilIsoDateTime(inTwoDays, "12:30"),
      status: "SCHEDULED",
      subtotalInCents: 18000,
      discountInCents: 0,
      totalInCents: 18000,
      isSqueezeIn: false,
      notes: "Alongamento para festa.",
      reminderSentAt: null,
      client: { id: "cli-2", name: "Camila Santos", phone: "5511987654321" },
      services: [
        {
          id: "as-8",
          serviceId: "srv-1",
          professionalId: "prof-dalila",
          serviceNameSnapshot: "Alongamento em Gel",
          professionalNameSnapshot: "Dalila de Paula",
          priceInCentsSnapshot: 18000,
          durationMinutesSnapshot: 150,
          commissionRateBps: 5000,
          commissionAmountInCents: 9000,
          commissionPaidAt: null,
        },
      ],
      payments: [],
    },
    {
      id: "apt-8",
      clientId: "cli-3",
      startsAt: buildBrazilIsoDateTime(inTwoDays, "14:00"),
      endsAt: buildBrazilIsoDateTime(inTwoDays, "15:00"),
      status: "CONFIRMED",
      subtotalInCents: 11000,
      discountInCents: 0,
      totalInCents: 11000,
      isSqueezeIn: false,
      notes: null,
      reminderSentAt: null,
      client: { id: "cli-3", name: "Juliana Mendes", phone: "5511974123344" },
      services: [
        {
          id: "as-9",
          serviceId: "srv-3",
          professionalId: "prof-roberta",
          serviceNameSnapshot: "Design de Sobrancelhas + Brow Lamination",
          professionalNameSnapshot: "Roberta",
          priceInCentsSnapshot: 11000,
          durationMinutesSnapshot: 60,
          commissionRateBps: 5000,
          commissionAmountInCents: 5500,
          commissionPaidAt: null,
        },
      ],
      payments: [],
    },
    {
      id: "apt-9",
      clientId: "cli-4",
      startsAt: buildBrazilIsoDateTime(inFourDays, "11:00"),
      endsAt: buildBrazilIsoDateTime(inFourDays, "12:00"),
      status: "SCHEDULED",
      subtotalInCents: 8500,
      discountInCents: 0,
      totalInCents: 8500,
      isSqueezeIn: false,
      notes: null,
      reminderSentAt: null,
      client: { id: "cli-4", name: "Beatriz Costa", phone: "5511965542211" },
      services: [
        {
          id: "as-10",
          serviceId: "srv-4",
          professionalId: "prof-ana",
          serviceNameSnapshot: "Esmaltação em Gel",
          professionalNameSnapshot: "Ana Clara",
          priceInCentsSnapshot: 8500,
          durationMinutesSnapshot: 60,
          commissionRateBps: 4000,
          commissionAmountInCents: 3400,
          commissionPaidAt: null,
        },
      ],
      payments: [],
    },
    {
      id: "apt-10",
      clientId: "cli-5",
      startsAt: buildBrazilIsoDateTime(inSixDays, "15:00"),
      endsAt: buildBrazilIsoDateTime(inSixDays, "16:45"),
      status: "SCHEDULED",
      subtotalInCents: 13000,
      discountInCents: 0,
      totalInCents: 13000,
      isSqueezeIn: false,
      notes: "Retorno manutenção.",
      reminderSentAt: null,
      client: { id: "cli-5", name: "Fernanda Lima", phone: "5511991237788" },
      services: [
        {
          id: "as-11",
          serviceId: "srv-2",
          professionalId: "prof-dalila",
          serviceNameSnapshot: "Manutenção de Gel",
          professionalNameSnapshot: "Dalila de Paula",
          priceInCentsSnapshot: 13000,
          durationMinutesSnapshot: 105,
          commissionRateBps: 5000,
          commissionAmountInCents: 6500,
          commissionPaidAt: null,
        },
      ],
      payments: [],
    },
  ];

  const payments: PaymentItem[] = [
    {
      id: "pay-1",
      appointmentId: "apt-1",
      type: "DEPOSIT",
      method: "PIX",
      grossAmountInCents: 5000,
      feeInCents: 0,
      netAmountInCents: 5000,
      paidAt: buildBrazilIsoDateTime(yesterday, "18:20"),
    },
    {
      id: "pay-2",
      appointmentId: "apt-1",
      type: "FINAL",
      method: "CREDIT_CARD",
      grossAmountInCents: 15000,
      feeInCents: 525,
      netAmountInCents: 14475,
      paidAt: buildBrazilIsoDateTime(today, "11:35"),
    },
    {
      id: "pay-3",
      appointmentId: "apt-2",
      type: "FULL",
      method: "PIX",
      grossAmountInCents: 11000,
      feeInCents: 0,
      netAmountInCents: 11000,
      paidAt: buildBrazilIsoDateTime(today, "10:35"),
    },
    {
      id: "pay-4",
      appointmentId: "apt-3",
      type: "DEPOSIT",
      method: "PIX",
      grossAmountInCents: 3500,
      feeInCents: 0,
      netAmountInCents: 3500,
      paidAt: buildBrazilIsoDateTime(yesterday, "19:00"),
    },
    {
      id: "pay-5",
      appointmentId: "apt-5",
      type: "FULL",
      method: "DEBIT_CARD",
      grossAmountInCents: 13000,
      feeInCents: 260,
      netAmountInCents: 12740,
      paidAt: buildBrazilIsoDateTime(yesterday, "12:00"),
    },
  ];

  const expenses: ExpenseItem[] = [
    {
      id: "exp-1",
      categoryId: "cat-3",
      description: "Reposição de gel construtor, esmaltes e henna",
      amountInCents: 16500,
      incurredOn: twoDaysAgo,
      notes: "Fornecedor Beleza Pro",
      category: categories[2]!,
    },
    {
      id: "exp-2",
      categoryId: "cat-4",
      description: "Lixas descartáveis, luvas e envelopes autoclave",
      amountInCents: 8900,
      incurredOn: yesterday,
      notes: null,
      category: categories[3]!,
    },
    {
      id: "exp-3",
      categoryId: "cat-2",
      description: "Internet fibra do Studio Una",
      amountInCents: 11990,
      incurredOn: today,
      notes: "Vencimento mensal",
      category: categories[1]!,
    },
  ];

  return {
    settings,
    professionals,
    clients,
    services,
    categories,
    appointments,
    payments,
    expenses,
  };
}

const demoState = createInitialState();

function hydrateAppointment(apt: AppointmentItem): AppointmentItem {
  const activeUserId = getActiveDemoUserId();
  const aptPayments = demoState.payments.filter(
    (p) => p.appointmentId === apt.id,
  );
  const paidInCents = aptPayments.reduce(
    (sum, p) => sum + p.grossAmountInCents,
    0,
  );
  const remainingInCents = Math.max(0, apt.totalInCents - paidInCents);

  const sanitizedServices = apt.services.map((service) => {
    const prof = service.professionalId
      ? demoState.professionals.find((p) => p.id === service.professionalId)
      : undefined;
    const hidden = Boolean(prof && isOtherDemoPartner(prof, activeUserId));
    return {
      ...service,
      commissionRateBps: hidden ? 0 : service.commissionRateBps,
      commissionAmountInCents: hidden ? 0 : service.commissionAmountInCents,
      commissionPaidAt: hidden ? null : service.commissionPaidAt,
      isCommissionHidden: hidden,
    };
  });

  return {
    ...apt,
    services: sanitizedServices,
    payments: aptPayments,
    paidInCents,
    remainingInCents,
  };
}

function hydratePayment(payment: PaymentItem): PaymentItem {
  const apt = demoState.appointments.find((a) => a.id === payment.appointmentId);
  return {
    ...payment,
    appointment: apt
      ? {
          id: apt.id,
          startsAt: apt.startsAt,
          client: apt.client,
          services: apt.services,
        }
      : undefined,
  };
}

function renderReminderMessage(
  clientName: string,
  startsAt: string,
  serviceNames: string[],
): string {
  const firstName = clientName.trim().split(/\s+/)[0] ?? clientName;
  return demoState.settings.whatsappReminderTemplate
    .replaceAll("{cliente}", firstName)
    .replaceAll("{horario}", formatTime(startsAt))
    .replaceAll("{servicos}", serviceNames.join(", "))
    .replaceAll("{studio}", demoState.settings.businessName);
}

function renderBirthdayMessage(clientName: string): string {
  const firstName = clientName.trim().split(/\s+/)[0] ?? clientName;
  return demoState.settings.whatsappBirthdayTemplate
    .replaceAll("{cliente}", firstName)
    .replaceAll("{studio}", demoState.settings.businessName);
}

export async function handleDemoApiRequest<T>(
  path: string,
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE",
  body?: unknown,
): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 120));

  const url = new URL(path, "http://demo.local");
  const pathname = url.pathname;

  if (pathname === "/api/auth/login" && method === "POST") {
    const payload = body as { email?: string } | undefined;
    const matchedUser =
      DEMO_USERS[payload?.email?.trim().toLowerCase() ?? ""] ?? DEMO_USER;
    const session: StoredSession = {
      user: matchedUser,
      accessToken: "demo-access-token",
      refreshToken: "demo-refresh-token",
    };
    return session as T;
  }
  if (pathname === "/api/auth/logout" && method === "POST") {
    return undefined as T;
  }
  if (pathname === "/api/auth/me" && method === "GET") {
    return { user: DEMO_USER } as T;
  }

  if (pathname === "/api/professionals" && method === "GET") {
    const activeUserId = getActiveDemoUserId();
    const includeInactive = url.searchParams.get("includeInactive") === "true";
    const list: ProfessionalItem[] = (
      includeInactive
        ? [...demoState.professionals]
        : demoState.professionals.filter((p) => p.isActive)
    ).map((prof) => {
      const privatePartner = isOtherDemoPartner(prof, activeUserId);
      return {
        id: prof.id,
        name: prof.name,
        role: prof.role,
        specialty: prof.specialty,
        defaultCommissionRateBps: privatePartner
          ? 0
          : prof.defaultCommissionRateBps,
        isActive: prof.isActive,
        isPrivatePartner: privatePartner,
      };
    });
    return { professionals: list } as T;
  }

  if (pathname === "/api/professionals" && method === "POST") {
    const payload = body as {
      name?: string;
      role?: ProfessionalRole;
      specialty?: string;
      defaultCommissionRateBps?: number;
    };
    const name = payload?.name?.trim() ?? "";
    if (name.length < 2) {
      throw new ApiRequestError(
        "Informe o nome da profissional.",
        400,
        "VALIDATION_ERROR",
      );
    }
    const created: DemoProfessionalRecord = {
      id: `prof-${Date.now()}`,
      userId: null,
      name,
      role: payload.role ?? "STAFF",
      specialty: payload.specialty?.trim() || null,
      defaultCommissionRateBps: Math.min(
        10000,
        Math.max(0, Number(payload.defaultCommissionRateBps ?? 4000)),
      ),
      isActive: true,
    };
    demoState.professionals.push(created);
    return { professional: created } as T;
  }

  if (pathname === "/api/professionals/commissions" && method === "GET") {
    const activeUserId = getActiveDemoUserId();
    const month = url.searchParams.get("month") ?? getCurrentMonthIso();
    const activeMonthAppointments = demoState.appointments.filter(
      (apt) =>
        getBrazilMonthKey(apt.startsAt) === month &&
        apt.status !== "CANCELLED" &&
        apt.status !== "NO_SHOW",
    );

    const summaries: ProfessionalCommissionSummary[] =
      demoState.professionals.map((prof) => {
        if (isOtherDemoPartner(prof, activeUserId)) {
          return {
            professionalId: prof.id,
            name: prof.name,
            role: prof.role,
            specialty: prof.specialty,
            defaultCommissionRateBps: 0,
            isActive: prof.isActive,
            isPrivatePartner: true,
            completedServicesCount: 0,
            revenueGeneratedInCents: 0,
            totalCommissionInCents: 0,
            paidCommissionInCents: 0,
            pendingCommissionInCents: 0,
            items: [],
          };
        }

        const items = activeMonthAppointments.flatMap((apt) =>
          apt.services
            .filter((s) => s.professionalId === prof.id)
            .map((s) => ({
              id: s.id,
              appointmentId: apt.id,
              startsAt: apt.startsAt,
              status: apt.status,
              clientName: apt.client.name,
              serviceNameSnapshot: s.serviceNameSnapshot,
              priceInCentsSnapshot: s.priceInCentsSnapshot,
              commissionRateBps: s.commissionRateBps,
              commissionAmountInCents: s.commissionAmountInCents,
              commissionPaidAt: s.commissionPaidAt,
            })),
        );

        const revenueGeneratedInCents = items.reduce(
          (sum, i) => sum + i.priceInCentsSnapshot,
          0,
        );
        const totalCommissionInCents = items.reduce(
          (sum, i) => sum + i.commissionAmountInCents,
          0,
        );
        const paidCommissionInCents = items
          .filter((i) => i.commissionPaidAt !== null)
          .reduce((sum, i) => sum + i.commissionAmountInCents, 0);

        return {
          professionalId: prof.id,
          name: prof.name,
          role: prof.role,
          specialty: prof.specialty,
          defaultCommissionRateBps: prof.defaultCommissionRateBps,
          isActive: prof.isActive,
          isPrivatePartner: false,
          completedServicesCount: items.length,
          revenueGeneratedInCents,
          totalCommissionInCents,
          paidCommissionInCents,
          pendingCommissionInCents:
            totalCommissionInCents - paidCommissionInCents,
          items,
        };
      });

    return { month, professionals: summaries } as T;
  }

  const markProfPaidMatch =
    /^\/api\/professionals\/([^/]+)\/commissions\/mark-paid$/.exec(pathname);
  if (markProfPaidMatch && method === "POST") {
    const profId = markProfPaidMatch[1];
    const payload = (body as { month?: string } | undefined) ?? {};
    const month = payload.month ?? getCurrentMonthIso();
    const paidAt = new Date().toISOString();
    let updatedCount = 0;

    for (const apt of demoState.appointments) {
      if (
        getBrazilMonthKey(apt.startsAt) !== month ||
        apt.status === "CANCELLED" ||
        apt.status === "NO_SHOW"
      ) {
        continue;
      }
      for (const s of apt.services) {
        if (s.professionalId === profId && s.commissionPaidAt === null) {
          s.commissionPaidAt = paidAt;
          updatedCount += 1;
        }
      }
    }
    return { updatedCount, paidAt } as T;
  }

  const toggleItemPaidMatch =
    /^\/api\/professionals\/commissions\/items\/([^/]+)$/.exec(pathname);
  if (toggleItemPaidMatch && method === "PATCH") {
    const itemId = toggleItemPaidMatch[1];
    const payload = body as { paid: boolean };
    for (const apt of demoState.appointments) {
      const target = apt.services.find((s) => s.id === itemId);
      if (target) {
        target.commissionPaidAt = payload.paid ? new Date().toISOString() : null;
        return { item: target } as T;
      }
    }
    throw new ApiRequestError("Item não encontrado.", 404, "NOT_FOUND");
  }

  const profPatchMatch = /^\/api\/professionals\/([^/]+)$/.exec(pathname);
  if (profPatchMatch && method === "PATCH") {
    const prof = demoState.professionals.find((p) => p.id === profPatchMatch[1]);
    if (!prof) {
      throw new ApiRequestError("Profissional não encontrada.", 404, "NOT_FOUND");
    }
    const payload = body as Partial<ProfessionalItem>;
    if (payload.name !== undefined) prof.name = payload.name.trim();
    if (payload.role !== undefined) prof.role = payload.role;
    if (payload.specialty !== undefined) prof.specialty = payload.specialty;
    if (payload.defaultCommissionRateBps !== undefined) {
      prof.defaultCommissionRateBps = payload.defaultCommissionRateBps;
    }
    if (payload.isActive !== undefined) prof.isActive = payload.isActive;
    return { professional: prof } as T;
  }

  if (pathname === "/api/clients" && method === "GET") {
    const search = (url.searchParams.get("search") ?? "").trim().toLowerCase();
    const list: ClientSummary[] = demoState.clients
      .filter((client) => {
        if (!search) return true;
        return (
          client.name.toLowerCase().includes(search) ||
          client.phone.includes(search.replace(/\D/g, ""))
        );
      })
      .map((client) => ({
        ...client,
        appointmentsCount: demoState.appointments.filter(
          (apt) => apt.clientId === client.id,
        ).length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return { clients: list } as T;
  }

  if (pathname === "/api/clients" && method === "POST") {
    const payload = body as {
      name?: string;
      phone?: string;
      birthDay?: number | null;
      birthMonth?: number | null;
      birthYear?: number | null;
    };
    const name = payload?.name?.trim() ?? "";
    const phone = normalizePhone(payload?.phone ?? "");

    if (name.length < 2 || phone.length < 10) {
      throw new ApiRequestError(
        "Informe um nome válido e um WhatsApp com DDD.",
        400,
        "VALIDATION_ERROR",
      );
    }

    if (demoState.clients.some((c) => c.phone === phone)) {
      throw new ApiRequestError(
        "Já existe uma cliente cadastrada com este WhatsApp.",
        409,
        "CLIENT_ALREADY_EXISTS",
      );
    }

    const created: DemoClientRecord = {
      id: `cli-${Date.now()}`,
      name,
      phone,
      birthDay: payload.birthDay ?? null,
      birthMonth: payload.birthMonth ?? null,
      birthYear: payload.birthYear ?? null,
      createdAt: new Date().toISOString(),
    };
    demoState.clients.push(created);
    return { client: created } as T;
  }

  const clientDetailMatch = /^\/api\/clients\/([^/]+)$/.exec(pathname);
  if (clientDetailMatch && method === "GET") {
    const clientId = clientDetailMatch[1];
    const client = demoState.clients.find((c) => c.id === clientId);
    if (!client) {
      throw new ApiRequestError("Cliente não encontrada.", 404, "CLIENT_NOT_FOUND");
    }

    const clientAppointments = demoState.appointments
      .filter((apt) => apt.clientId === client.id)
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt))
      .map((apt) => {
        const hydrated = hydrateAppointment(apt);
        const { client: _ignored, ...rest } = hydrated;
        return rest;
      });

    const totalSpentInCents = clientAppointments.reduce(
      (sum, apt) =>
        sum + apt.payments.reduce((pSum, p) => pSum + p.grossAmountInCents, 0),
      0,
    );

    const response: ClientDetailResponse = {
      client: {
        ...client,
        totalSpentInCents,
        appointments: clientAppointments,
      },
    };
    return response as T;
  }

  if (clientDetailMatch && method === "PATCH") {
    const client = demoState.clients.find((c) => c.id === clientDetailMatch[1]);
    if (!client) {
      throw new ApiRequestError("Cliente não encontrada.", 404, "CLIENT_NOT_FOUND");
    }
    const payload = body as Partial<DemoClientRecord>;
    if (payload.phone !== undefined) {
      const normalized = normalizePhone(payload.phone);
      if (normalized.length < 10) {
        throw new ApiRequestError(
          "Informe um WhatsApp válido com DDD.",
          400,
          "VALIDATION_ERROR",
        );
      }
      if (
        normalized !== client.phone &&
        demoState.clients.some((c) => c.phone === normalized)
      ) {
        throw new ApiRequestError(
          "Já existe outra cliente cadastrada com este WhatsApp.",
          409,
          "CLIENT_PHONE_ALREADY_EXISTS",
        );
      }
      client.phone = normalized;
    }
    if (payload.name !== undefined) {
      const trimmed = payload.name.trim();
      if (trimmed.length < 2) {
        throw new ApiRequestError(
          "Informe um nome válido para a cliente.",
          400,
          "VALIDATION_ERROR",
        );
      }
      client.name = trimmed;
    }
    if (payload.birthDay !== undefined) client.birthDay = payload.birthDay;
    if (payload.birthMonth !== undefined) client.birthMonth = payload.birthMonth;
    if (payload.birthYear !== undefined) client.birthYear = payload.birthYear;

    for (const apt of demoState.appointments) {
      if (apt.clientId === client.id) {
        apt.client = { id: client.id, name: client.name, phone: client.phone };
      }
    }
    return { client } as T;
  }

  if (pathname === "/api/services" && method === "GET") {
    const includeInactive = url.searchParams.get("includeInactive") === "true";
    const services = includeInactive
      ? [...demoState.services]
      : demoState.services.filter((s) => s.isActive);
    return { services } as T;
  }

  if (pathname === "/api/services" && method === "POST") {
    const payload = body as {
      name?: string;
      defaultPriceInCents?: number;
      defaultDurationMinutes?: number;
    };
    const name = payload?.name?.trim() ?? "";
    const defaultPriceInCents = Number(payload?.defaultPriceInCents ?? 0);
    const defaultDurationMinutes = Number(payload?.defaultDurationMinutes ?? 60);

    if (name.length < 2 || defaultPriceInCents <= 0) {
      throw new ApiRequestError(
        "Informe o nome e um preço válido para o procedimento.",
        400,
        "VALIDATION_ERROR",
      );
    }

    const created: ServiceItem = {
      id: `srv-${Date.now()}`,
      name,
      defaultPriceInCents,
      defaultDurationMinutes,
      isActive: true,
    };
    demoState.services.push(created);
    return { service: created } as T;
  }

  const servicePatchMatch = /^\/api\/services\/([^/]+)$/.exec(pathname);
  if (servicePatchMatch && method === "PATCH") {
    const target = demoState.services.find((s) => s.id === servicePatchMatch[1]);
    if (!target) {
      throw new ApiRequestError("Serviço não encontrado.", 404, "SERVICE_NOT_FOUND");
    }
    const payload = body as Partial<ServiceItem>;
    if (payload.name !== undefined) {
      const trimmed = payload.name.trim();
      if (trimmed.length < 2) {
        throw new ApiRequestError(
          "Informe um nome válido para o procedimento.",
          400,
          "VALIDATION_ERROR",
        );
      }
      if (
        trimmed.toLowerCase() !== target.name.toLowerCase() &&
        demoState.services.some(
          (s) => s.id !== target.id && s.name.toLowerCase() === trimmed.toLowerCase(),
        )
      ) {
        throw new ApiRequestError(
          "Já existe outro procedimento com este nome.",
          409,
          "SERVICE_NAME_ALREADY_EXISTS",
        );
      }
      target.name = trimmed;
    }
    if (payload.defaultPriceInCents !== undefined) {
      target.defaultPriceInCents = Math.max(0, Number(payload.defaultPriceInCents));
    }
    if (payload.defaultDurationMinutes !== undefined) {
      target.defaultDurationMinutes = Math.max(
        5,
        Number(payload.defaultDurationMinutes),
      );
    }
    if (typeof payload.isActive === "boolean") {
      target.isActive = payload.isActive;
    }
    return { service: target } as T;
  }

  if (pathname === "/api/appointments" && method === "GET") {
    const month = url.searchParams.get("month");
    const date = url.searchParams.get("date") ?? getTodayIso();
    const professionalId = url.searchParams.get("professionalId");
    const appointments = demoState.appointments
      .filter((apt) => {
        if (month) {
          if (getBrazilMonthKey(apt.startsAt) !== month) return false;
        } else if (getBrazilDateKey(apt.startsAt) !== date) {
          return false;
        }
        if (professionalId) {
          return apt.services.some((s) => s.professionalId === professionalId);
        }
        return true;
      })
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .map(hydrateAppointment);
    return (month ? { month, appointments } : { date, appointments }) as T;
  }

  if (pathname === "/api/appointments/whatsapp-queue" && method === "GET") {
    const date = url.searchParams.get("date") ?? getTodayIso();
    const items: WhatsAppQueueItem[] = demoState.appointments
      .filter(
        (apt) =>
          getBrazilDateKey(apt.startsAt) === date &&
          apt.status !== "CANCELLED" &&
          apt.status !== "NO_SHOW",
      )
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .map((apt) => {
        const serviceNames = apt.services.map((s) => s.serviceNameSnapshot);
        const message = renderReminderMessage(
          apt.client.name,
          apt.startsAt,
          serviceNames,
        );
        return {
          appointmentId: apt.id,
          startsAt: apt.startsAt,
          status: apt.status,
          clientName: apt.client.name,
          clientPhone: apt.client.phone,
          serviceNames,
          message,
          whatsappUrl: `https://wa.me/${apt.client.phone}?text=${encodeURIComponent(message)}`,
          reminderSentAt: apt.reminderSentAt,
        };
      });
    return { date, items } as T;
  }

  if (pathname === "/api/appointments" && method === "POST") {
    const payload = body as {
      clientId: string;
      startsAt: string;
      services: Array<{
        serviceId: string;
        professionalId?: string;
        priceInCentsOverride?: number;
        commissionRateBpsOverride?: number;
      }>;
      discountInCents?: number;
      allowOverlap?: boolean;
      notes?: string;
    };

    const client = demoState.clients.find((c) => c.id === payload.clientId);
    if (!client) {
      throw new ApiRequestError("Cliente não encontrada.", 404, "CLIENT_NOT_FOUND");
    }

    const resolvedItems = payload.services
      .map((input) => {
        const srv = demoState.services.find((s) => s.id === input.serviceId);
        if (!srv) return null;
        const prof = input.professionalId
          ? demoState.professionals.find((p) => p.id === input.professionalId)
          : undefined;
        const activeUserId = getActiveDemoUserId();
        const isPrivateOther = Boolean(
          prof && isOtherDemoPartner(prof, activeUserId),
        );
        return {
          srv,
          prof,
          priceInCents: input.priceInCentsOverride ?? srv.defaultPriceInCents,
          rateBps: isPrivateOther
            ? (prof?.defaultCommissionRateBps ?? 0)
            : (input.commissionRateBpsOverride ??
              prof?.defaultCommissionRateBps ??
              0),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (resolvedItems.length === 0) {
      throw new ApiRequestError(
        "Selecione pelo menos um procedimento.",
        400,
        "VALIDATION_ERROR",
      );
    }

    const startDate = new Date(payload.startsAt);
    const totalMinutes = resolvedItems.reduce(
      (sum, item) => sum + item.srv.defaultDurationMinutes,
      0,
    );
    const endDate = new Date(startDate.getTime() + totalMinutes * 60_000);
    const targetProfIds = [
      ...new Set(
        resolvedItems
          .map((i) => i.prof?.id)
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    const conflicts = demoState.appointments
      .filter((apt) => {
        if (apt.status === "CANCELLED" || apt.status === "NO_SHOW") return false;
        if (targetProfIds.length > 0) {
          const sharesProf = apt.services.some(
            (s) => s.professionalId && targetProfIds.includes(s.professionalId),
          );
          if (!sharesProf) return false;
        }
        const aptStart = new Date(apt.startsAt).getTime();
        const aptEnd = new Date(apt.endsAt).getTime();
        return startDate.getTime() < aptEnd && endDate.getTime() > aptStart;
      })
      .map((apt) => ({
        id: apt.id,
        clientName: apt.client.name,
        startsAt: apt.startsAt,
        endsAt: apt.endsAt,
      }));

    if (conflicts.length > 0 && !payload.allowOverlap) {
      throw new ApiRequestError(
        "Existe choque de horário para esta profissional. Confirme como encaixe se desejar prosseguir.",
        409,
        "SCHEDULE_CONFLICT",
        { conflicts },
      );
    }

    const rawPrices = resolvedItems.map((i) => i.priceInCents);
    const discountInCents = Math.max(0, Number(payload.discountInCents ?? 0));
    const effectivePrices = allocateDiscount(rawPrices, discountInCents);
    const subtotalInCents = rawPrices.reduce((sum, v) => sum + v, 0);
    const totalInCents = Math.max(0, subtotalInCents - discountInCents);

    const created: AppointmentItem = {
      id: `apt-${Date.now()}`,
      clientId: client.id,
      startsAt: startDate.toISOString(),
      endsAt: endDate.toISOString(),
      status: "SCHEDULED",
      subtotalInCents,
      discountInCents,
      totalInCents,
      isSqueezeIn: Boolean(payload.allowOverlap && conflicts.length > 0),
      notes: payload.notes ?? null,
      reminderSentAt: null,
      client: { id: client.id, name: client.name, phone: client.phone },
      services: resolvedItems.map((item, index) => ({
        id: `as-${Date.now()}-${index}`,
        serviceId: item.srv.id,
        professionalId: item.prof?.id ?? null,
        serviceNameSnapshot: item.srv.name,
        professionalNameSnapshot: item.prof?.name ?? "Studio Una",
        priceInCentsSnapshot: item.priceInCents,
        durationMinutesSnapshot: item.srv.defaultDurationMinutes,
        commissionRateBps: item.rateBps,
        commissionAmountInCents: calcCommission(
          effectivePrices[index] ?? item.priceInCents,
          item.rateBps,
        ),
        commissionPaidAt: null,
      })),
      payments: [],
    };
    demoState.appointments.push(created);
    return { appointment: hydrateAppointment(created) } as T;
  }

  const statusMatch = /^\/api\/appointments\/([^/]+)\/status$/.exec(pathname);
  if (statusMatch && method === "PATCH") {
    const apt = demoState.appointments.find((a) => a.id === statusMatch[1]);
    if (!apt) {
      throw new ApiRequestError("Agendamento não encontrado.", 404, "NOT_FOUND");
    }
    const payload = body as { status: AppointmentStatus };
    apt.status = payload.status;
    return { appointment: hydrateAppointment(apt) } as T;
  }

  const reminderMatch = /^\/api\/appointments\/([^/]+)\/reminder-sent$/.exec(
    pathname,
  );
  if (reminderMatch && method === "PATCH") {
    const apt = demoState.appointments.find((a) => a.id === reminderMatch[1]);
    if (apt) {
      apt.reminderSentAt = new Date().toISOString();
    }
    return { ok: true } as T;
  }

  const aptDeleteMatch = /^\/api\/appointments\/([^/]+)$/.exec(pathname);
  if (aptDeleteMatch && method === "DELETE") {
    const idx = demoState.appointments.findIndex(
      (a) => a.id === aptDeleteMatch[1],
    );
    if (idx >= 0) {
      demoState.appointments.splice(idx, 1);
    }
    return undefined as T;
  }

  if (pathname === "/api/payments" && method === "GET") {
    const month = url.searchParams.get("month") ?? getCurrentMonthIso();
    const payments = demoState.payments
      .filter((p) => getBrazilMonthKey(p.paidAt) === month)
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
      .map(hydratePayment);
    return { month, payments } as T;
  }

  if (pathname === "/api/payments" && method === "POST") {
    const payload = body as {
      appointmentId: string;
      type: PaymentType;
      method: PaymentMethod;
      grossAmountInCents: number;
      feeInCents?: number;
    };
    const gross = Number(payload.grossAmountInCents ?? 0);
    const fee = Math.max(0, Number(payload.feeInCents ?? 0));
    if (gross <= 0) {
      throw new ApiRequestError(
        "Informe um valor recebido maior que zero.",
        400,
        "VALIDATION_ERROR",
      );
    }
    if (fee > gross) {
      throw new ApiRequestError(
        "A taxa não pode ser maior que o valor bruto.",
        400,
        "VALIDATION_ERROR",
      );
    }
    const created: PaymentItem = {
      id: `pay-${Date.now()}`,
      appointmentId: payload.appointmentId,
      type: payload.type,
      method: payload.method,
      grossAmountInCents: gross,
      feeInCents: fee,
      netAmountInCents: gross - fee,
      paidAt: new Date().toISOString(),
    };
    demoState.payments.push(created);
    return { payment: hydratePayment(created) } as T;
  }

  const paymentDeleteMatch = /^\/api\/payments\/([^/]+)$/.exec(pathname);
  if (paymentDeleteMatch && method === "DELETE") {
    const idx = demoState.payments.findIndex(
      (p) => p.id === paymentDeleteMatch[1],
    );
    if (idx >= 0) {
      demoState.payments.splice(idx, 1);
    }
    return undefined as T;
  }

  if (pathname === "/api/expenses/categories" && method === "GET") {
    return { categories: demoState.categories } as T;
  }

  if (pathname === "/api/expenses" && method === "GET") {
    const month = url.searchParams.get("month") ?? getCurrentMonthIso();
    const expenses = demoState.expenses
      .filter((e) => e.incurredOn.startsWith(month))
      .sort((a, b) => b.incurredOn.localeCompare(a.incurredOn));
    const totalInCents = expenses.reduce((sum, e) => sum + e.amountInCents, 0);
    return { month, totalInCents, expenses } as T;
  }

  if (pathname === "/api/expenses" && method === "POST") {
    const payload = body as {
      categoryId: string;
      description: string;
      amountInCents: number;
      incurredOn: string;
      notes?: string;
    };
    const category = demoState.categories.find(
      (c) => c.id === payload.categoryId,
    );
    if (!category || Number(payload.amountInCents) <= 0) {
      throw new ApiRequestError(
        "Preencha categoria e valor válido.",
        400,
        "VALIDATION_ERROR",
      );
    }
    const created: ExpenseItem = {
      id: `exp-${Date.now()}`,
      categoryId: category.id,
      description: payload.description.trim(),
      amountInCents: Number(payload.amountInCents),
      incurredOn: payload.incurredOn,
      notes: payload.notes ?? null,
      category,
    };
    demoState.expenses.push(created);
    return { expense: created } as T;
  }

  const expenseDeleteMatch = /^\/api\/expenses\/([^/]+)$/.exec(pathname);
  if (expenseDeleteMatch && method === "DELETE") {
    const idx = demoState.expenses.findIndex(
      (e) => e.id === expenseDeleteMatch[1],
    );
    if (idx >= 0) {
      demoState.expenses.splice(idx, 1);
    }
    return undefined as T;
  }

  if (pathname === "/api/dashboard/summary" && method === "GET") {
    const month = url.searchParams.get("month") ?? getCurrentMonthIso();
    const today = getTodayIso();
    const targetMonthNumber = Number(month.slice(5, 7));
    const todayMonthNumber = Number(today.slice(5, 7));
    const todayDayNumber = Number(today.slice(8, 10));

    const monthAppointments = demoState.appointments.filter(
      (apt) => getBrazilMonthKey(apt.startsAt) === month,
    );
    const activeMonthServiceItems = monthAppointments
      .filter((apt) => apt.status !== "CANCELLED" && apt.status !== "NO_SHOW")
      .flatMap((apt) => apt.services);

    const todayAppointmentsCount = demoState.appointments.filter(
      (apt) => getBrazilDateKey(apt.startsAt) === today,
    ).length;

    const monthPayments = demoState.payments.filter(
      (p) => getBrazilMonthKey(p.paidAt) === month,
    );
    const monthExpenses = demoState.expenses.filter((e) =>
      e.incurredOn.startsWith(month),
    );

    const grossRevenueInCents = monthPayments.reduce(
      (sum, p) => sum + p.grossAmountInCents,
      0,
    );
    const totalFeesInCents = monthPayments.reduce(
      (sum, p) => sum + p.feeInCents,
      0,
    );
    const netRevenueInCents = monthPayments.reduce(
      (sum, p) => sum + p.netAmountInCents,
      0,
    );
    const totalExpensesInCents = monthExpenses.reduce(
      (sum, e) => sum + e.amountInCents,
      0,
    );

    const activeUserId = getActiveDemoUserId();
    const buildPerf = (prof: DemoProfessionalRecord): ProfessionalPerformance => {
      const items = activeMonthServiceItems.filter(
        (i) => i.professionalId === prof.id,
      );
      const revenueGeneratedInCents = items.reduce(
        (sum, i) => sum + i.priceInCentsSnapshot,
        0,
      );
      const commissionInCents = items.reduce(
        (sum, i) => sum + i.commissionAmountInCents,
        0,
      );
      const paidInCents = items
        .filter((i) => i.commissionPaidAt !== null)
        .reduce((sum, i) => sum + i.commissionAmountInCents, 0);

      return {
        professionalId: prof.id,
        name: prof.name,
        role: prof.role,
        specialty: prof.specialty,
        defaultCommissionRateBps: prof.defaultCommissionRateBps,
        servicesCount: items.length,
        revenueGeneratedInCents,
        commissionInCents,
        paidInCents,
        pendingInCents: commissionInCents - paidInCents,
      };
    };

    const staffPerformance = demoState.professionals
      .filter((p) => p.role === "STAFF")
      .map(buildPerf);

    const currentPartner = demoState.professionals.find(
      (p) => p.role === "PARTNER" && p.userId === activeUserId,
    );
    const myProLabore = currentPartner ? buildPerf(currentPartner) : null;

    const staffCommissionsInCents = staffPerformance.reduce(
      (sum, p) => sum + p.commissionInCents,
      0,
    );
    const staffCommissionsPaidInCents = staffPerformance.reduce(
      (sum, p) => sum + p.paidInCents,
      0,
    );

    const operatingProfitInCents =
      netRevenueInCents - totalExpensesInCents - staffCommissionsInCents;

    const upcomingBirthdays: BirthdayClient[] = demoState.clients
      .filter(
        (c): c is DemoClientRecord & { birthDay: number; birthMonth: number } =>
          c.birthMonth === targetMonthNumber && Boolean(c.birthDay),
      )
      .sort((a, b) => a.birthDay - b.birthDay)
      .map((client) => {
        const msg = renderBirthdayMessage(client.name);
        return {
          id: client.id,
          name: client.name,
          phone: client.phone,
          birthDay: client.birthDay,
          birthMonth: client.birthMonth,
          isToday:
            client.birthMonth === todayMonthNumber &&
            client.birthDay === todayDayNumber,
          whatsappUrl: `https://wa.me/${client.phone}?text=${encodeURIComponent(msg)}`,
        };
      });

    const baseRevenues = [620000, 685000, 742000, 710000, 815000];
    const baseExpenses = [185000, 210000, 224000, 198000, 235000];
    const monthlySeries: MonthlyChartPoint[] = [];

    for (let offset = -5; offset <= 0; offset += 1) {
      const m = shiftYearMonth(month, offset);
      if (offset === 0) {
        monthlySeries.push({
          month: m,
          netRevenueInCents,
          expensesInCents: totalExpensesInCents + staffCommissionsInCents,
          netProfitInCents: operatingProfitInCents,
        });
      } else {
        const rev = baseRevenues[offset + 5] ?? 650000;
        const exp = baseExpenses[offset + 5] ?? 200000;
        monthlySeries.push({
          month: m,
          netRevenueInCents: rev,
          expensesInCents: exp,
          netProfitInCents: rev - exp,
        });
      }
    }

    const summary: DashboardSummary = {
      month,
      todayAppointmentsCount,
      totalMonthAppointmentsCount: monthAppointments.length,
      appointmentsByStatus: {
        scheduled: monthAppointments.filter((a) => a.status === "SCHEDULED")
          .length,
        confirmed: monthAppointments.filter((a) => a.status === "CONFIRMED")
          .length,
        completed: monthAppointments.filter((a) => a.status === "COMPLETED")
          .length,
        cancelled: monthAppointments.filter((a) => a.status === "CANCELLED")
          .length,
        noShow: monthAppointments.filter((a) => a.status === "NO_SHOW").length,
      },
      grossRevenueInCents,
      totalFeesInCents,
      netRevenueInCents,
      totalExpensesInCents,
      netProfitInCents: netRevenueInCents - totalExpensesInCents,
      staffCommissionsInCents,
      staffCommissionsPaidInCents,
      staffCommissionsPendingInCents:
        staffCommissionsInCents - staffCommissionsPaidInCents,
      operatingProfitInCents,
      myProLabore,
      staffPerformance,
      upcomingBirthdays,
      monthlySeries,
    };
    return summary as T;
  }

  if (pathname === "/api/settings" && method === "GET") {
    return { settings: demoState.settings } as T;
  }

  if (pathname === "/api/settings" && method === "PATCH") {
    const payload = body as Partial<AppSettings>;
    if (payload.businessName?.trim()) {
      demoState.settings.businessName = payload.businessName.trim();
    }
    if (payload.whatsappReminderTemplate?.trim()) {
      demoState.settings.whatsappReminderTemplate =
        payload.whatsappReminderTemplate.trim();
    }
    if (payload.whatsappBirthdayTemplate?.trim()) {
      demoState.settings.whatsappBirthdayTemplate =
        payload.whatsappBirthdayTemplate.trim();
    }
    demoState.settings.updatedAt = new Date().toISOString();
    return { settings: demoState.settings } as T;
  }

  throw new ApiRequestError(
    "Rota de preview não implementada.",
    404,
    "DEMO_ROUTE_NOT_FOUND",
  );
}

export function downloadDemoMonthlyCsv(month: string): void {
  const rows: string[] = [
    "Tipo;Data;Descrição;Forma/Categoria;Bruto (R$);Taxa (R$);Líquido (R$)",
  ];

  for (const payment of demoState.payments.filter(
    (p) => getBrazilMonthKey(p.paidAt) === month,
  )) {
    const hydrated = hydratePayment(payment);
    const clientName = hydrated.appointment?.client.name ?? "Atendimento";
    rows.push(
      [
        "Entrada",
        getBrazilDateKey(payment.paidAt),
        clientName,
        payment.method,
        (payment.grossAmountInCents / 100).toFixed(2).replace(".", ","),
        (payment.feeInCents / 100).toFixed(2).replace(".", ","),
        (payment.netAmountInCents / 100).toFixed(2).replace(".", ","),
      ].join(";"),
    );
  }

  for (const expense of demoState.expenses.filter((e) =>
    e.incurredOn.startsWith(month),
  )) {
    rows.push(
      [
        "Despesa",
        expense.incurredOn,
        expense.description,
        expense.category.name,
        `-${(expense.amountInCents / 100).toFixed(2).replace(".", ",")}`,
        "0,00",
        `-${(expense.amountInCents / 100).toFixed(2).replace(".", ",")}`,
      ].join(";"),
    );
  }

  const blob = new Blob([`\uFEFF${rows.join("\n")}`], {
    type: "text/csv;charset=utf-8;",
  });
  const downloadUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = downloadUrl;
  anchor.download = `relatorio-studio-una-${month}-demo.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(downloadUrl);
}
