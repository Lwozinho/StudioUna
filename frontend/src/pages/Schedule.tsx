import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Cake,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  DollarSign,
  ExternalLink,
  List,
  MessageCircle,
  Trash2,
  UserRound,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { MonthlyCalendarGrid } from "../components/domain/MonthlyCalendarGrid";
import { PageHeader } from "../components/layout/PageHeader";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { Select } from "../components/ui/Select";
import { SkeletonList } from "../components/ui/Skeleton";
import { useDocumentTitle } from "../hooks/use-document-title";
import { apiRequest, ApiRequestError } from "../services/api-client";
import type {
  AppointmentItem,
  AppointmentStatus,
  ClientSummary,
  PaymentMethod,
  PaymentType,
  ProfessionalItem,
  ServiceItem,
  WhatsAppQueueItem,
} from "../types/domain";
import { classMerge } from "../utils/class-merge";
import {
  formatCurrencyFromCents,
  parseCurrencyInputToCents,
} from "../utils/format-currency";
import {
  buildBrazilIsoDateTime,
  formatBirthdayDisplay,
  formatDateShort,
  formatPhoneDisplay,
  formatTime,
  getCurrentMonthIso,
  getTodayIso,
} from "../utils/format-date";
import {
  APPOINTMENT_STATUS_LABELS,
  formatCommissionRateBps,
  parsePercentInputToBps,
  PAYMENT_METHOD_LABELS,
  PAYMENT_TYPE_LABELS,
} from "../utils/status-labels";

interface ConflictDetail {
  id: string;
  clientName: string;
  startsAt: string;
  endsAt: string;
}

interface SelectedServiceDraft {
  serviceId: string;
  professionalId: string;
  priceInput: string;
  commissionPercentInput: string;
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

function formatMonthTitle(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, 1));
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function getStatusTone(
  status: AppointmentStatus,
): "blue" | "green" | "rose" | "red" | "amber" {
  switch (status) {
    case "SCHEDULED":
      return "blue";
    case "CONFIRMED":
      return "rose";
    case "COMPLETED":
      return "green";
    case "CANCELLED":
      return "red";
    case "NO_SHOW":
      return "amber";
  }
}

export function Schedule() {
  useDocumentTitle("Agenda do Dia");
  const queryClient = useQueryClient();
  const [viewMode, setViewMode] = useState<"day" | "month">("day");
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso);
  const [selectedMonth, setSelectedMonth] =
    useState<string>(getCurrentMonthIso);
  const [filterProfessionalId, setFilterProfessionalId] = useState<string>("");
  const [mobileTab, setMobileTab] = useState<"agenda" | "whatsapp">("agenda");

  const [selectedAppointmentId, setSelectedAppointmentId] = useState<
    string | null
  >(null);
  const [selectedBirthdayClient, setSelectedBirthdayClient] =
    useState<ClientSummary | null>(null);

  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [clientId, setClientId] = useState("");
  const [defaultProfessionalId, setDefaultProfessionalId] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [selectedServices, setSelectedServices] = useState<
    SelectedServiceDraft[]
  >([]);
  const [discountInput, setDiscountInput] = useState("");
  const [notes, setNotes] = useState("");
  const [conflicts, setConflicts] = useState<ConflictDetail[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const [paymentAppointment, setPaymentAppointment] =
    useState<AppointmentItem | null>(null);
  const [paymentType, setPaymentType] = useState<PaymentType>("DEPOSIT");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("PIX");
  const [paymentGrossInput, setPaymentGrossInput] = useState("");
  const [paymentFeeInput, setPaymentFeeInput] = useState("");
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const appointmentsQuery = useQuery({
    queryKey: ["appointments", selectedDate, filterProfessionalId],
    queryFn: () => {
      const params = new URLSearchParams({ date: selectedDate });
      if (filterProfessionalId) {
        params.set("professionalId", filterProfessionalId);
      }
      return apiRequest<{ date: string; appointments: AppointmentItem[] }>(
        `/api/appointments?${params.toString()}`,
      );
    },
  });

  const monthlyAppointmentsQuery = useQuery({
    queryKey: ["appointments-month", selectedMonth, filterProfessionalId],
    enabled: viewMode === "month",
    queryFn: () => {
      const params = new URLSearchParams({ month: selectedMonth });
      if (filterProfessionalId) {
        params.set("professionalId", filterProfessionalId);
      }
      return apiRequest<{ month: string; appointments: AppointmentItem[] }>(
        `/api/appointments?${params.toString()}`,
      );
    },
  });

  const whatsappQueueQuery = useQuery({
    queryKey: ["whatsapp-queue", selectedDate],
    queryFn: () =>
      apiRequest<{ date: string; items: WhatsAppQueueItem[] }>(
        `/api/appointments/whatsapp-queue?date=${selectedDate}`,
      ),
  });

  const clientsQuery = useQuery({
    queryKey: ["clients"],
    queryFn: () => apiRequest<{ clients: ClientSummary[] }>("/api/clients"),
  });

  const servicesQuery = useQuery({
    queryKey: ["services"],
    queryFn: () => apiRequest<{ services: ServiceItem[] }>("/api/services"),
  });

  const professionalsQuery = useQuery({
    queryKey: ["professionals"],
    queryFn: () =>
      apiRequest<{ professionals: ProfessionalItem[] }>("/api/professionals"),
  });

  const professionals = professionalsQuery.data?.professionals ?? [];
  const allServices = servicesQuery.data?.services ?? [];

  const selectedServicesSummary = useMemo(() => {
    const subtotalInCents = selectedServices.reduce(
      (sum, draft) => sum + parseCurrencyInputToCents(draft.priceInput),
      0,
    );
    const totalDurationMinutes = selectedServices.reduce((sum, draft) => {
      const srv = allServices.find((s) => s.id === draft.serviceId);
      return sum + (srv?.defaultDurationMinutes ?? 0);
    }, 0);
    const discountInCents = parseCurrencyInputToCents(discountInput);
    const totalInCents = Math.max(0, subtotalInCents - discountInCents);

    const discountRatio =
      subtotalInCents > 0 ? totalInCents / subtotalInCents : 1;
    const estimatedCommissionInCents = selectedServices.reduce((sum, draft) => {
      const price = parseCurrencyInputToCents(draft.priceInput);
      const effectivePrice = Math.round(price * discountRatio);
      const rateBps = parsePercentInputToBps(draft.commissionPercentInput);
      return sum + Math.round((effectivePrice * rateBps) / 10000);
    }, 0);

    return {
      subtotalInCents,
      totalDurationMinutes,
      totalInCents,
      estimatedCommissionInCents,
    };
  }, [allServices, selectedServices, discountInput]);

  const invalidateScheduleQueries = async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["appointments"] }),
      queryClient.invalidateQueries({ queryKey: ["appointments-month"] }),
      queryClient.invalidateQueries({
        queryKey: ["whatsapp-queue", selectedDate],
      }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["payments"] }),
      queryClient.invalidateQueries({ queryKey: ["professionals-commissions"] }),
    ]);
  };

  const createAppointmentMutation = useMutation({
    mutationFn: (allowOverlap: boolean) =>
      apiRequest<{ appointment: AppointmentItem }>("/api/appointments", {
        method: "POST",
        body: {
          clientId,
          startsAt: buildBrazilIsoDateTime(selectedDate, startTime),
          services: selectedServices.map((draft) => ({
            serviceId: draft.serviceId,
            professionalId: draft.professionalId || undefined,
            priceInCentsOverride: parseCurrencyInputToCents(draft.priceInput),
            commissionRateBpsOverride: parsePercentInputToBps(
              draft.commissionPercentInput,
            ),
          })),
          discountInCents: parseCurrencyInputToCents(discountInput),
          allowOverlap,
          notes: notes.trim() || undefined,
        },
      }),
    onSuccess: async () => {
      await invalidateScheduleQueries();
      closeNewModal();
    },
    onError: (error: unknown) => {
      if (error instanceof ApiRequestError) {
        if (error.code === "SCHEDULE_CONFLICT") {
          const details = error.details as
            | { conflicts?: ConflictDetail[] }
            | undefined;
          setConflicts(details?.conflicts ?? []);
          setFormError(error.message);
          return;
        }
        setFormError(error.message);
      } else {
        setFormError("Erro ao criar agendamento.");
      }
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: (payload: { id: string; status: AppointmentStatus }) =>
      apiRequest(`/api/appointments/${payload.id}/status`, {
        method: "PATCH",
        body: { status: payload.status },
      }),
    onSuccess: invalidateScheduleQueries,
  });

  const deleteAppointmentMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/api/appointments/${id}`, { method: "DELETE" }),
    onSuccess: invalidateScheduleQueries,
  });

  const createPaymentMutation = useMutation({
    mutationFn: () => {
      if (!paymentAppointment) {
        throw new Error("Agendamento não selecionado.");
      }
      return apiRequest("/api/payments", {
        method: "POST",
        body: {
          appointmentId: paymentAppointment.id,
          type: paymentType,
          method: paymentMethod,
          grossAmountInCents: parseCurrencyInputToCents(paymentGrossInput),
          feeInCents: parseCurrencyInputToCents(paymentFeeInput),
        },
      });
    },
    onSuccess: async () => {
      await invalidateScheduleQueries();
      setPaymentAppointment(null);
      setPaymentGrossInput("");
      setPaymentFeeInput("");
      setPaymentError(null);
    },
    onError: (error: unknown) => {
      setPaymentError(
        error instanceof ApiRequestError
          ? error.message
          : "Erro ao registrar pagamento.",
      );
    },
  });

  function openNewModal(): void {
    const fallbackProf =
      filterProfessionalId || professionals[0]?.id || "";
    setDefaultProfessionalId(fallbackProf);
    setIsNewModalOpen(true);
  }

  function closeNewModal(): void {
    setIsNewModalOpen(false);
    setClientId("");
    setStartTime("09:00");
    setSelectedServices([]);
    setDiscountInput("");
    setNotes("");
    setConflicts([]);
    setFormError(null);
  }

  function toggleServiceSelection(service: ServiceItem): void {
    setSelectedServices((prev) => {
      const exists = prev.some((d) => d.serviceId === service.id);
      if (exists) {
        return prev.filter((d) => d.serviceId !== service.id);
      }
      const chosenProf = professionals.find(
        (p) => p.id === defaultProfessionalId,
      );
      return [
        ...prev,
        {
          serviceId: service.id,
          professionalId: chosenProf?.id ?? "",
          priceInput: (service.defaultPriceInCents / 100)
            .toFixed(2)
            .replace(".", ","),
          commissionPercentInput: String(
            (chosenProf?.defaultCommissionRateBps ?? 4000) / 100,
          ),
        },
      ];
    });
  }

  function handleDefaultProfessionalChange(nextProfId: string): void {
    setDefaultProfessionalId(nextProfId);
    const prof = professionals.find((p) => p.id === nextProfId);
    if (!prof) return;
    setSelectedServices((prev) =>
      prev.map((draft) => ({
        ...draft,
        professionalId: prof.id,
        commissionPercentInput: String(prof.defaultCommissionRateBps / 100),
      })),
    );
  }

  function updateServiceDraft(
    serviceId: string,
    patch: Partial<SelectedServiceDraft>,
  ): void {
    setSelectedServices((prev) =>
      prev.map((draft) =>
        draft.serviceId === serviceId ? { ...draft, ...patch } : draft,
      ),
    );
  }

  function handleCreateSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setFormError(null);
    setConflicts([]);
    if (!clientId || selectedServices.length === 0) {
      setFormError("Selecione a cliente e pelo menos um procedimento.");
      return;
    }
    createAppointmentMutation.mutate(false);
  }

  function openPaymentModal(appointment: AppointmentItem): void {
    const remaining = appointment.remainingInCents ?? appointment.totalInCents;
    const hasPayments = appointment.payments.length > 0;
    setPaymentAppointment(appointment);
    setPaymentType(hasPayments ? "FINAL" : "FULL");
    setPaymentMethod("PIX");
    setPaymentGrossInput((remaining / 100).toFixed(2).replace(".", ","));
    setPaymentFeeInput("");
    setPaymentError(null);
  }

  function handleMarkReminderSent(appointmentId: string): void {
    void apiRequest(`/api/appointments/${appointmentId}/reminder-sent`, {
      method: "PATCH",
      keepalive: true,
    }).then(() => {
      void queryClient.invalidateQueries({
        queryKey: ["whatsapp-queue", selectedDate],
      });
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
    });
  }

  const appointments = appointmentsQuery.data?.appointments ?? [];
  const monthlyAppointments = monthlyAppointmentsQuery.data?.appointments ?? [];
  const queueItems = whatsappQueueQuery.data?.items ?? [];
  const pendingRemindersCount = queueItems.filter(
    (item) => !item.reminderSentAt,
  ).length;

  const detailAppointment = useMemo(() => {
    if (!selectedAppointmentId) return null;
    return (
      monthlyAppointments.find((a) => a.id === selectedAppointmentId) ??
      appointments.find((a) => a.id === selectedAppointmentId) ??
      null
    );
  }, [selectedAppointmentId, monthlyAppointments, appointments]);

  function handleOpenDayFromCalendar(dateIso: string): void {
    setSelectedDate(dateIso);
    setViewMode("day");
    setMobileTab("agenda");
  }

  return (
    <div>
      <PageHeader
        title="Agenda"
        subtitle="Alterne entre a lista detalhada do dia e o calendário mensal da equipe"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Modo de visualizacao da agenda"
              className="inline-flex rounded-xl border border-studio-border bg-studio-surface p-1"
            >
              <button
                type="button"
                onClick={() => setViewMode("day")}
                className={classMerge(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition cursor-pointer",
                  viewMode === "day"
                    ? "bg-rose-primary text-white shadow-2xs"
                    : "text-studio-muted hover:text-studio-ink",
                )}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                Lista do dia
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedMonth(selectedDate.slice(0, 7));
                  setViewMode("month");
                }}
                className={classMerge(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition cursor-pointer",
                  viewMode === "month"
                    ? "bg-rose-primary text-white shadow-2xs"
                    : "text-studio-muted hover:text-studio-ink",
                )}
              >
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                Calendário
              </button>
            </div>

            <Button onClick={openNewModal}>
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              Novo horário
            </Button>
          </div>
        }
      />

      <Card className="mb-5 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {viewMode === "day" ? (
              <>
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="Dia anterior"
                  onClick={() =>
                    setSelectedDate((prev) => shiftIsoDate(prev, -1))
                  }
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>
                <input
                  type="date"
                  aria-label="Selecionar data da agenda"
                  value={selectedDate}
                  onChange={(event) => setSelectedDate(event.target.value)}
                  className="h-11 rounded-xl border border-studio-border bg-white px-3 text-sm font-medium text-studio-ink"
                />
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="Próximo dia"
                  onClick={() =>
                    setSelectedDate((prev) => shiftIsoDate(prev, 1))
                  }
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="Mês anterior"
                  onClick={() =>
                    setSelectedMonth((prev) => shiftYearMonth(prev, -1))
                  }
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>
                <span className="min-w-[165px] text-center font-display text-lg font-semibold capitalize text-studio-ink">
                  {formatMonthTitle(selectedMonth)}
                </span>
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label="Próximo mês"
                  onClick={() =>
                    setSelectedMonth((prev) => shiftYearMonth(prev, 1))
                  }
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </>
            )}

            <select
              aria-label="Filtrar por profissional"
              value={filterProfessionalId}
              onChange={(event) => setFilterProfessionalId(event.target.value)}
              className="h-11 rounded-xl border border-studio-border bg-white px-3 text-sm font-medium text-studio-ink"
            >
              <option value="">Todas as profissionais</option>
              {professionals.map((prof) => (
                <option key={prof.id} value={prof.id}>
                  {prof.name}
                </option>
              ))}
            </select>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (viewMode === "day") {
                setSelectedDate(getTodayIso());
              } else {
                setSelectedMonth(getCurrentMonthIso());
              }
            }}
          >
            {viewMode === "day" ? "Ir para hoje" : "Mês atual"}
          </Button>
        </div>
      </Card>

      {viewMode === "month" ? (
        monthlyAppointmentsQuery.isLoading ? (
          <SkeletonList count={3} />
        ) : (
          <MonthlyCalendarGrid
            yearMonth={selectedMonth}
            appointments={monthlyAppointments}
            professionals={professionals}
            clients={clientsQuery.data?.clients ?? []}
            onSelectAppointment={(apt) => setSelectedAppointmentId(apt.id)}
            onOpenDayList={handleOpenDayFromCalendar}
            onSelectBirthdayClient={(client) =>
              setSelectedBirthdayClient(client)
            }
          />
        )
      ) : (
        <>
      <div className="mb-4 grid grid-cols-2 gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("agenda")}
          className={classMerge(
            "min-h-11 rounded-xl py-2.5 text-sm font-semibold transition cursor-pointer",
            mobileTab === "agenda"
              ? "bg-rose-primary text-white"
              : "border border-studio-border bg-studio-surface text-studio-muted",
          )}
        >
          Horários ({appointments.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("whatsapp")}
          className={classMerge(
            "min-h-11 rounded-xl py-2.5 text-sm font-semibold transition cursor-pointer",
            mobileTab === "whatsapp"
              ? "bg-emerald-600 text-white"
              : "border border-studio-border bg-studio-surface text-studio-muted",
          )}
        >
          WhatsApp ({pendingRemindersCount} pend.)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section
          className={classMerge(
            "space-y-3 lg:col-span-2",
            mobileTab !== "agenda" && "hidden lg:block",
          )}
        >
          {appointmentsQuery.isLoading ? (
            <SkeletonList count={3} />
          ) : appointments.length === 0 ? (
            <Card className="py-10 text-center">
              <p className="font-medium text-studio-ink">
                Nenhum atendimento marcado para este filtro/data.
              </p>
              <p className="mt-1 text-sm text-studio-muted">
                Toque em &ldquo;Novo horário&rdquo; para agendar uma cliente.
              </p>
            </Card>
          ) : (
            appointments.map((appointment) => {
              const paid = appointment.paidInCents ?? 0;
              const remaining =
                appointment.remainingInCents ??
                Math.max(0, appointment.totalInCents - paid);

              return (
                <Card key={appointment.id} className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-rose-soft px-2.5 py-1 text-sm font-bold text-rose-primary tabular-nums">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatTime(appointment.startsAt)} –{" "}
                          {formatTime(appointment.endsAt)}
                        </span>
                        <Badge tone={getStatusTone(appointment.status)}>
                          {APPOINTMENT_STATUS_LABELS[appointment.status]}
                        </Badge>
                        {appointment.isSqueezeIn && (
                          <Badge tone="amber">Encaixe</Badge>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-studio-ink">
                        {appointment.client.name}
                      </h3>

                      <div className="mt-1.5 space-y-1">
                        {appointment.services.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center gap-1.5 text-xs text-studio-muted"
                          >
                            <span className="font-medium text-studio-ink">
                              {item.serviceNameSnapshot}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-studio-bg px-2 py-0.5 text-[11px] font-medium text-studio-ink">
                              <UserRound
                                className="h-3 w-3 text-brand-accent"
                                aria-hidden="true"
                              />
                              {item.professionalNameSnapshot}
                            </span>
                            {!item.isCommissionHidden &&
                              item.commissionRateBps > 0 && (
                                <span className="tabular-nums text-[11px] text-studio-muted">
                                  ({formatCommissionRateBps(item.commissionRateBps)}{" "}
                                  ={" "}
                                  {formatCurrencyFromCents(
                                    item.commissionAmountInCents,
                                  )}
                                  )
                                </span>
                              )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-base font-bold text-studio-ink tabular-nums">
                        {formatCurrencyFromCents(appointment.totalInCents)}
                      </p>
                      {remaining > 0 ? (
                        <p className="text-xs font-medium text-amber-800 tabular-nums">
                          Falta {formatCurrencyFromCents(remaining)}
                        </p>
                      ) : (
                        <p className="text-xs font-medium text-emerald-700">
                          Quitado
                        </p>
                      )}
                    </div>
                  </div>

                  {appointment.notes && (
                    <p className="rounded-xl bg-studio-bg px-3 py-2 text-xs text-studio-muted">
                      Obs.: {appointment.notes}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-studio-border pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Alterar status"
                        value={appointment.status}
                        onChange={(event) =>
                          updateStatusMutation.mutate({
                            id: appointment.id,
                            status: event.target.value as AppointmentStatus,
                          })
                        }
                        className="h-10 rounded-xl border border-studio-border bg-white px-2.5 text-xs font-medium text-studio-ink"
                      >
                        {(
                          Object.keys(
                            APPOINTMENT_STATUS_LABELS,
                          ) as AppointmentStatus[]
                        ).map((statusKey) => (
                          <option key={statusKey} value={statusKey}>
                            {APPOINTMENT_STATUS_LABELS[statusKey]}
                          </option>
                        ))}
                      </select>

                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={remaining <= 0}
                        title={
                          remaining <= 0
                            ? "Valor total do atendimento já foi quitado"
                            : undefined
                        }
                        onClick={() => openPaymentModal(appointment)}
                      >
                        {remaining <= 0 ? (
                          <>
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-emerald-700"
                              aria-hidden="true"
                            />
                            Valor quitado
                          </>
                        ) : (
                          <>
                            <DollarSign
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {paid > 0 ? "Receber restante" : "Lançar pagamento"}
                          </>
                        )}
                      </Button>
                    </div>

                    <button
                      type="button"
                      aria-label="Excluir agendamento"
                      onClick={() => {
                        if (window.confirm("Deseja excluir este agendamento?")) {
                          deleteAppointmentMutation.mutate(appointment.id);
                        }
                      }}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-studio-muted transition duration-200 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </Card>
              );
            })
          )}
        </section>

        <aside
          className={classMerge(
            "space-y-3",
            mobileTab !== "whatsapp" && "hidden lg:block",
          )}
        >
          <Card className="border-emerald-200/80 bg-emerald-50/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle
                  className="h-5 w-5 text-emerald-700"
                  aria-hidden="true"
                />
                <h2 className="font-semibold text-studio-ink">
                  Fila WhatsApp do Dia
                </h2>
              </div>
              <Badge tone="green">{pendingRemindersCount} pendentes</Badge>
            </div>
            <p className="mt-1 text-xs text-studio-muted">
              1 toque abre o WhatsApp com a mensagem personalizada do Studio Una
              pronta para enviar.
            </p>
          </Card>

          {queueItems.length === 0 ? (
            <Card>
              <p className="text-sm text-studio-muted">
                Nenhuma cliente ativa para lembrar nesta data.
              </p>
            </Card>
          ) : (
            queueItems.map((item) => (
              <Card key={item.appointmentId} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-studio-ink">
                      {item.clientName}
                    </p>
                    <p className="text-xs text-studio-muted">
                      {formatTime(item.startsAt)} •{" "}
                      {item.serviceNames.join(", ")}
                    </p>
                  </div>
                  {item.reminderSentAt ? (
                    <Badge tone="green">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      Enviado
                    </Badge>
                  ) : (
                    <Badge tone="amber">Pendente</Badge>
                  )}
                </div>

                <p className="rounded-xl bg-studio-bg p-2.5 text-xs text-studio-muted">
                  {item.message}
                </p>

                <a
                  href={item.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleMarkReminderSent(item.appointmentId)}
                  className={classMerge(
                    "flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium transition",
                    item.reminderSentAt
                      ? "border border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50"
                      : "bg-emerald-600 text-white hover:bg-emerald-700",
                  )}
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  {item.reminderSentAt
                    ? "Reenviar no WhatsApp"
                    : "Enviar no WhatsApp"}
                </a>
              </Card>
            ))
          )}
        </aside>
      </div>
        </>
      )}

      <Modal
        isOpen={Boolean(detailAppointment)}
        title="Detalhes do Agendamento"
        onClose={() => setSelectedAppointmentId(null)}
      >
        {detailAppointment &&
          (() => {
            const paid = detailAppointment.paidInCents ?? 0;
            const remaining =
              detailAppointment.remainingInCents ??
              Math.max(0, detailAppointment.totalInCents - paid);

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-rose-soft px-2.5 py-1 text-xs font-bold text-rose-primary tabular-nums">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDateShort(detailAppointment.startsAt)} •{" "}
                        {formatTime(detailAppointment.startsAt)} –{" "}
                        {formatTime(detailAppointment.endsAt)}
                      </span>
                      <Badge tone={getStatusTone(detailAppointment.status)}>
                        {APPOINTMENT_STATUS_LABELS[detailAppointment.status]}
                      </Badge>
                      {detailAppointment.isSqueezeIn && (
                        <Badge tone="amber">Encaixe</Badge>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      <h3 className="font-display text-xl font-semibold text-studio-ink">
                        {detailAppointment.client.name}
                      </h3>
                      <Link
                        to={`/clients/${detailAppointment.client.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-primary hover:underline"
                      >
                        Ver ficha
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                    <p className="text-xs text-studio-muted tabular-nums">
                      {formatPhoneDisplay(detailAppointment.client.phone)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl bg-studio-bg p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-studio-muted">
                    Procedimentos
                  </p>
                  {detailAppointment.services.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <div>
                        <p className="font-medium text-studio-ink">
                          {item.serviceNameSnapshot}
                        </p>
                        <p className="text-xs text-studio-muted">
                          Profissional:{" "}
                          <strong className="text-studio-ink">
                            {item.professionalNameSnapshot}
                          </strong>
                          {!item.isCommissionHidden &&
                            item.commissionRateBps > 0 && (
                              <span className="tabular-nums">
                                {" "}
                                •{" "}
                                {formatCommissionRateBps(item.commissionRateBps)}{" "}
                                (
                                {formatCurrencyFromCents(
                                  item.commissionAmountInCents,
                                )}
                                )
                              </span>
                            )}
                        </p>
                      </div>
                      <span className="font-semibold text-studio-ink tabular-nums">
                        {formatCurrencyFromCents(item.priceInCentsSnapshot)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl border border-studio-border p-3 text-center">
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-studio-muted">
                      Total
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-studio-ink tabular-nums">
                      {formatCurrencyFromCents(detailAppointment.totalInCents)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-studio-muted">
                      Pago
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-emerald-700 tabular-nums">
                      {formatCurrencyFromCents(paid)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase text-studio-muted">
                      Restante
                    </p>
                    <p
                      className={`mt-0.5 text-sm font-bold tabular-nums ${
                        remaining > 0 ? "text-amber-800" : "text-emerald-700"
                      }`}
                    >
                      {remaining > 0
                        ? formatCurrencyFromCents(remaining)
                        : "Quitado"}
                    </p>
                  </div>
                </div>

                {detailAppointment.notes && (
                  <p className="rounded-xl bg-studio-bg px-3 py-2 text-xs text-studio-muted">
                    Obs.: {detailAppointment.notes}
                  </p>
                )}

                <div className="space-y-3 border-t border-studio-border pt-3">
                  <Select
                    label="Status do atendimento"
                    value={detailAppointment.status}
                    onChange={(event) =>
                      updateStatusMutation.mutate({
                        id: detailAppointment.id,
                        status: event.target.value as AppointmentStatus,
                      })
                    }
                  >
                    {(
                      Object.keys(
                        APPOINTMENT_STATUS_LABELS,
                      ) as AppointmentStatus[]
                    ).map((statusKey) => (
                      <option key={statusKey} value={statusKey}>
                        {APPOINTMENT_STATUS_LABELS[statusKey]}
                      </option>
                    ))}
                  </Select>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="sm"
                        disabled={remaining <= 0}
                        onClick={() => {
                          setSelectedAppointmentId(null);
                          openPaymentModal(detailAppointment);
                        }}
                      >
                        {remaining <= 0 ? (
                          <>
                            <CheckCircle2
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            Valor quitado
                          </>
                        ) : (
                          <>
                            <DollarSign
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            {paid > 0 ? "Receber restante" : "Lançar pagamento"}
                          </>
                        )}
                      </Button>

                      <a
                        href={`https://wa.me/${detailAppointment.client.phone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-medium text-white transition hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        WhatsApp
                      </a>
                    </div>

                    <button
                      type="button"
                      aria-label="Excluir agendamento"
                      onClick={() => {
                        if (
                          window.confirm("Deseja excluir este agendamento?")
                        ) {
                          deleteAppointmentMutation.mutate(
                            detailAppointment.id,
                          );
                          setSelectedAppointmentId(null);
                        }
                      }}
                      className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-studio-muted hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
      </Modal>

      <Modal
        isOpen={Boolean(selectedBirthdayClient)}
        title="Aniversariante do Dia"
        onClose={() => setSelectedBirthdayClient(null)}
      >
        {selectedBirthdayClient && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-brand-accent-soft/70 p-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-700 text-white">
                <Cake className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-display text-lg font-semibold text-studio-ink">
                  {selectedBirthdayClient.name}
                </p>
                <p className="text-xs text-studio-muted tabular-nums">
                  Aniversário:{" "}
                  {formatBirthdayDisplay(
                    selectedBirthdayClient.birthDay,
                    selectedBirthdayClient.birthMonth,
                    selectedBirthdayClient.birthYear,
                  )}{" "}
                  • {formatPhoneDisplay(selectedBirthdayClient.phone)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Link
                to={`/clients/${selectedBirthdayClient.id}`}
                onClick={() => setSelectedBirthdayClient(null)}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-studio-border px-4 text-sm font-medium text-studio-ink hover:bg-rose-soft/60"
              >
                Ver ficha da cliente
              </Link>
              <a
                href={`https://wa.me/${selectedBirthdayClient.phone}?text=${encodeURIComponent(`Feliz aniversário, ${selectedBirthdayClient.name.split(" ")[0]}! O Studio Una deseja um novo ciclo lindo e preparou um mimo especial para você neste mês.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Enviar mimo no WhatsApp
              </a>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={isNewModalOpen}
        title="Novo Agendamento"
        onClose={closeNewModal}
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Cliente"
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
              required
            >
              <option value="">Selecione uma cliente...</option>
              {(clientsQuery.data?.clients ?? []).map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </Select>

            <Input
              label="Horário de início"
              type="time"
              value={startTime}
              onChange={(event) => setStartTime(event.target.value)}
              required
            />
          </div>

          <Select
            label="Profissional responsavel"
            value={defaultProfessionalId}
            onChange={(event) =>
              handleDefaultProfessionalChange(event.target.value)
            }
          >
            <option value="">Selecione a profissional...</option>
            {professionals.map((prof) => (
              <option key={prof.id} value={prof.id}>
                {prof.isPrivatePartner
                  ? `${prof.name} (Sócia — pró-labore privado)`
                  : `${prof.name} (padrão ${formatCommissionRateBps(prof.defaultCommissionRateBps)})`}
              </option>
            ))}
          </Select>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-studio-muted">
              Procedimentos (valor e % de comissão podem variar)
            </p>
            <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-studio-border p-2.5">
              {allServices.map((service) => {
                const draft = selectedServices.find(
                  (d) => d.serviceId === service.id,
                );
                const checked = Boolean(draft);
                return (
                  <div
                    key={service.id}
                    className={classMerge(
                      "rounded-xl px-3 py-2 transition",
                      checked ? "bg-rose-soft/75" : "hover:bg-studio-bg",
                    )}
                  >
                    <label className="flex cursor-pointer items-center justify-between text-sm">
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleServiceSelection(service)}
                          className="h-4 w-4 accent-rose-primary"
                        />
                        <span className="font-medium text-studio-ink">
                          {service.name}
                        </span>
                      </span>
                      <span className="text-xs text-studio-muted tabular-nums">
                        {service.defaultDurationMinutes}min •{" "}
                        {formatCurrencyFromCents(service.defaultPriceInCents)}
                      </span>
                    </label>

                    {draft && (
                      <div className="mt-2.5 grid grid-cols-1 gap-2 border-t border-studio-border/60 pt-2 sm:grid-cols-3">
                        <select
                          aria-label={`Profissional para ${service.name}`}
                          value={draft.professionalId}
                          onChange={(event) => {
                            const nextProf = professionals.find(
                              (p) => p.id === event.target.value,
                            );
                            updateServiceDraft(service.id, {
                              professionalId: event.target.value,
                              ...(nextProf
                                ? {
                                    commissionPercentInput: String(
                                      nextProf.defaultCommissionRateBps / 100,
                                    ),
                                  }
                                : {}),
                            });
                          }}
                          className="h-9 rounded-lg border border-studio-border bg-white px-2 text-xs text-studio-ink"
                        >
                          <option value="">Sem prof.</option>
                          {professionals.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          aria-label={`Valor cobrado de ${service.name}`}
                          placeholder="Valor (R$)"
                          value={draft.priceInput}
                          onChange={(event) =>
                            updateServiceDraft(service.id, {
                              priceInput: event.target.value,
                            })
                          }
                          className="h-9 rounded-lg border border-studio-border bg-white px-2.5 text-xs text-studio-ink tabular-nums"
                        />
                        <input
                          type="text"
                          aria-label={`Percentual de comissão de ${service.name}`}
                          placeholder={
                            professionals.find(
                              (p) => p.id === draft.professionalId,
                            )?.isPrivatePartner
                              ? "Privado"
                              : "Comissão (%)"
                          }
                          disabled={Boolean(
                            professionals.find(
                              (p) => p.id === draft.professionalId,
                            )?.isPrivatePartner,
                          )}
                          value={
                            professionals.find(
                              (p) => p.id === draft.professionalId,
                            )?.isPrivatePartner
                              ? "Privado"
                              : draft.commissionPercentInput
                          }
                          onChange={(event) =>
                            updateServiceDraft(service.id, {
                              commissionPercentInput: event.target.value,
                            })
                          }
                          className="h-9 rounded-lg border border-studio-border bg-white px-2.5 text-xs text-studio-ink tabular-nums disabled:bg-studio-bg disabled:text-studio-muted"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Desconto (R$ opcional)"
              placeholder="0,00"
              value={discountInput}
              onChange={(event) => setDiscountInput(event.target.value)}
            />
            <div className="rounded-xl bg-studio-bg px-3.5 py-2.5">
              <p className="text-xs text-studio-muted">
                Total ({selectedServicesSummary.totalDurationMinutes} min)
              </p>
              <p className="text-sm font-bold text-studio-ink tabular-nums">
                {formatCurrencyFromCents(selectedServicesSummary.totalInCents)}
              </p>
              <p className="text-[11px] text-studio-muted tabular-nums">
                Comissão/Pró-labore:{" "}
                <strong>
                  {formatCurrencyFromCents(
                    selectedServicesSummary.estimatedCommissionInCents,
                  )}
                </strong>
              </p>
            </div>
          </div>

          <Input
            label="Observações (opcional)"
            placeholder="Ex.: cor escolhida, referência, alergia..."
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />

          {formError && (
            <div
              role="alert"
              className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{formError}</span>
              </div>
              {conflicts.length > 0 && (
                <div className="space-y-1 pl-6 text-xs">
                  {conflicts.map((conflict) => (
                    <p key={conflict.id}>
                      Conflito com <strong>{conflict.clientName}</strong> (
                      {formatTime(conflict.startsAt)} –{" "}
                      {formatTime(conflict.endsAt)})
                    </p>
                  ))}
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-2 border-amber-400"
                    isLoading={createAppointmentMutation.isPending}
                    onClick={() => createAppointmentMutation.mutate(true)}
                  >
                    Confirmar mesmo assim (Encaixe)
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={closeNewModal}>
              Cancelar
            </Button>
            <Button
              type="submit"
              isLoading={createAppointmentMutation.isPending}
            >
              Salvar horário
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(paymentAppointment)}
        title="Registrar Pagamento"
        onClose={() => setPaymentAppointment(null)}
      >
        {paymentAppointment && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              createPaymentMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="rounded-xl bg-studio-bg p-3 text-sm">
              <p className="font-semibold text-studio-ink">
                {paymentAppointment.client.name}
              </p>
              <p className="text-xs text-studio-muted tabular-nums">
                Total: {formatCurrencyFromCents(paymentAppointment.totalInCents)}{" "}
                • Já pago:{" "}
                {formatCurrencyFromCents(paymentAppointment.paidInCents ?? 0)}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Tipo"
                value={paymentType}
                onChange={(event) =>
                  setPaymentType(event.target.value as PaymentType)
                }
              >
                {(Object.keys(PAYMENT_TYPE_LABELS) as PaymentType[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {PAYMENT_TYPE_LABELS[key]}
                    </option>
                  ),
                )}
              </Select>

              <Select
                label="Forma de pagamento"
                value={paymentMethod}
                onChange={(event) =>
                  setPaymentMethod(event.target.value as PaymentMethod)
                }
              >
                {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {PAYMENT_METHOD_LABELS[key]}
                    </option>
                  ),
                )}
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Valor recebido (R$)"
                placeholder="150,00"
                value={paymentGrossInput}
                onChange={(event) => setPaymentGrossInput(event.target.value)}
                required
              />
              <Input
                label="Taxa maquininha (R$ opcional)"
                placeholder="0,00"
                value={paymentFeeInput}
                onChange={(event) => setPaymentFeeInput(event.target.value)}
              />
            </div>

            {paymentError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
              >
                {paymentError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                onClick={() => setPaymentAppointment(null)}
              >
                Cancelar
              </Button>
              <Button type="submit" isLoading={createPaymentMutation.isPending}>
                Confirmar recebimento
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
