import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Cake,
  CalendarDays,
  CheckCircle2,
  Lock,
  MessageCircle,
  Users,
  UsersRound,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { PageHeader } from "../components/layout/PageHeader";
import { Badge } from "../components/ui/Badge";
import { Card } from "../components/ui/Card";
import { SkeletonList } from "../components/ui/Skeleton";
import { useDocumentTitle } from "../hooks/use-document-title";
import { apiRequest } from "../services/api-client";
import type { DashboardSummary } from "../types/domain";
import { formatCurrencyFromCents } from "../utils/format-currency";
import {
  formatBirthdayDisplay,
  getCurrentMonthIso,
} from "../utils/format-date";

export function Dashboard() {
  useDocumentTitle("Resumo do Salão");
  const [selectedMonth, setSelectedMonth] =
    useState<string>(getCurrentMonthIso);

  const summaryQuery = useQuery({
    queryKey: ["dashboard", selectedMonth],
    queryFn: () =>
      apiRequest<DashboardSummary>(
        `/api/dashboard/summary?month=${selectedMonth}`,
      ),
  });

  const data = summaryQuery.data;
  const totalStatus = Math.max(1, data?.totalMonthAppointmentsCount ?? 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Resumo do Salão"
        subtitle="Pulso diário de atendimentos, aniversariantes para mimos e atalhos operacionais"
        action={
          <input
            type="month"
            aria-label="Selecionar mês do resumo"
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value)}
            className="h-11 rounded-xl border border-studio-border bg-white px-3 text-sm font-medium text-studio-ink"
          />
        }
      />

      {summaryQuery.isLoading || !data ? (
        <SkeletonList count={3} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link to="/" className="rounded-2xl">
              <Card interactive>
                <div className="flex items-center justify-between text-studio-muted">
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Atendimentos Hoje
                  </span>
                  <CalendarDays
                    className="h-4 w-4 text-rose-primary"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-2xl font-bold text-studio-ink tabular-nums">
                  {data.todayAppointmentsCount}
                </p>
                <p className="mt-1 text-xs text-studio-muted">
                  Abrir agenda e fila WhatsApp →
                </p>
              </Card>
            </Link>

            <Card>
              <div className="flex items-center justify-between text-studio-muted">
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Atendimentos no Mês
                </span>
                <CheckCircle2
                  className="h-4 w-4 text-emerald-600"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-2 text-2xl font-bold text-studio-ink tabular-nums">
                {data.totalMonthAppointmentsCount}
              </p>
              <p className="mt-1 text-xs text-studio-muted tabular-nums">
                Concluídos: {data.appointmentsByStatus.completed} • Agendados:{" "}
                {data.appointmentsByStatus.scheduled +
                  data.appointmentsByStatus.confirmed}
              </p>
            </Card>

            <Link to="/team" className="rounded-2xl">
              <Card interactive>
                <div className="flex items-center justify-between text-studio-muted">
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Comissões Pendentes
                  </span>
                  <UsersRound
                    className="h-4 w-4 text-amber-700"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-2xl font-bold text-amber-800 tabular-nums">
                  {formatCurrencyFromCents(data.staffCommissionsPendingInCents)}
                </p>
                <p className="mt-1 text-xs text-studio-muted">
                  Repasses da equipe comissionada →
                </p>
              </Card>
            </Link>

            <Link to="/finance" className="rounded-2xl">
              <Card
                interactive
                className="border-brand-accent/35 bg-brand-accent-soft/45"
              >
                <div className="flex items-center justify-between text-studio-ink">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide">
                    <Lock
                      className="h-3.5 w-3.5 text-brand-accent"
                      aria-hidden="true"
                    />
                    Meu Pró-labore
                  </span>
                  <Wallet
                    className="h-4 w-4 text-brand-accent"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-2xl font-bold text-studio-ink tabular-nums">
                  {formatCurrencyFromCents(
                    data.myProLabore?.commissionInCents ?? 0,
                  )}
                </p>
                <p className="mt-1 text-xs text-studio-muted">
                  Ver Financeiro completo →
                </p>
              </Card>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cake
                    className="h-5 w-5 text-brand-accent"
                    aria-hidden="true"
                  />
                  <div>
                    <h2 className="font-display text-xl font-semibold text-studio-ink">
                      Aniversariantes do Mês
                    </h2>
                    <p className="text-xs text-studio-muted">
                      Envie parabéns ou convite de mimo com 1 toque no WhatsApp
                    </p>
                  </div>
                </div>
                <Badge tone="rose">{data.upcomingBirthdays.length}</Badge>
              </div>

              {data.upcomingBirthdays.length === 0 ? (
                <p className="text-sm text-studio-muted">
                  Nenhuma cliente cadastrada com aniversário neste mês.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {data.upcomingBirthdays.map((client) => (
                    <li
                      key={client.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-studio-bg px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Link
                            to={`/clients/${client.id}`}
                            className="truncate text-sm font-semibold text-studio-ink hover:underline"
                          >
                            {client.name}
                          </Link>
                          {client.isToday && <Badge tone="amber">Hoje!</Badge>}
                        </div>
                        <p className="text-xs text-studio-muted tabular-nums">
                          Aniversário:{" "}
                          {formatBirthdayDisplay(
                            client.birthDay,
                            client.birthMonth,
                          )}
                        </p>
                      </div>
                      <a
                        href={client.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Enviar parabéns para ${client.name} no WhatsApp`}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-medium text-white transition hover:bg-emerald-700"
                      >
                        <MessageCircle
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Enviar mimo
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <div className="space-y-4">
              <Card>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-xl font-semibold text-studio-ink">
                    Status da Agenda no Mês
                  </h2>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-studio-muted tabular-nums">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {data.totalMonthAppointmentsCount} total
                  </span>
                </div>

                <div className="space-y-3 text-sm tabular-nums">
                  {[
                    {
                      label: "Concluídos",
                      count: data.appointmentsByStatus.completed,
                      barClass: "bg-emerald-600",
                    },
                    {
                      label: "Confirmados",
                      count: data.appointmentsByStatus.confirmed,
                      barClass: "bg-rose-primary",
                    },
                    {
                      label: "Agendados",
                      count: data.appointmentsByStatus.scheduled,
                      barClass: "bg-brand-accent",
                    },
                    {
                      label: "Faltas / Cancelados",
                      count:
                        data.appointmentsByStatus.noShow +
                        data.appointmentsByStatus.cancelled,
                      barClass: "bg-amber-600",
                    },
                  ].map((row) => {
                    const pct = Math.round((row.count / totalStatus) * 100);
                    return (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-studio-ink">
                            {row.label}
                          </span>
                          <span className="text-studio-muted">
                            {row.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-studio-bg">
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full rounded-full transition-all ${row.barClass}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <Card className="flex flex-wrap items-center justify-between gap-3 bg-rose-soft/45">
                <div>
                  <p className="font-display text-lg font-semibold text-studio-ink">
                    Relatórios e Caixa do Salão
                  </p>
                  <p className="text-xs text-studio-muted">
                    Acompanhe receita líquida, gastos, comissões, seu pró-labore
                    privado e exporte CSV no Financeiro.
                  </p>
                </div>
                <Link
                  to="/finance"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-primary px-4 text-sm font-medium text-white transition hover:bg-rose-primary-hover"
                >
                  Abrir Financeiro
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
