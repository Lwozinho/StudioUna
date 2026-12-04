import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Download,
  Landmark,
  Lock,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  UsersRound,
  Wallet,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { PageHeader } from "../components/layout/PageHeader";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { Select } from "../components/ui/Select";
import { SkeletonList } from "../components/ui/Skeleton";
import { useDocumentTitle } from "../hooks/use-document-title";
import {
  apiRequest,
  ApiRequestError,
  downloadMonthlyCsv,
} from "../services/api-client";
import type {
  DashboardSummary,
  ExpenseCategory,
  ExpenseItem,
  PaymentItem,
} from "../types/domain";
import {
  formatCurrencyFromCents,
  parseCurrencyInputToCents,
} from "../utils/format-currency";
import {
  formatDateShort,
  formatPlainDate,
  getCurrentMonthIso,
  getTodayIso,
} from "../utils/format-date";
import {
  EXPENSE_KIND_LABELS,
  formatCommissionRateBps,
  PAYMENT_METHOD_LABELS,
  PAYMENT_TYPE_LABELS,
} from "../utils/status-labels";

function formatMonthLabel(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 2026, (month ?? 1) - 1, 1));
  return new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

export function Finance() {
  useDocumentTitle("Financeiro");
  const queryClient = useQueryClient();
  const [selectedMonth, setSelectedMonth] =
    useState<string>(getCurrentMonthIso);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [incurredOn, setIncurredOn] = useState(getTodayIso);
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const summaryQuery = useQuery({
    queryKey: ["dashboard", selectedMonth],
    queryFn: () =>
      apiRequest<DashboardSummary>(
        `/api/dashboard/summary?month=${selectedMonth}`,
      ),
  });

  const paymentsQuery = useQuery({
    queryKey: ["payments", selectedMonth],
    queryFn: () =>
      apiRequest<{ month: string; payments: PaymentItem[] }>(
        `/api/payments?month=${selectedMonth}`,
      ),
  });

  const expensesQuery = useQuery({
    queryKey: ["expenses", selectedMonth],
    queryFn: () =>
      apiRequest<{
        month: string;
        totalInCents: number;
        expenses: ExpenseItem[];
      }>(`/api/expenses?month=${selectedMonth}`),
  });

  const categoriesQuery = useQuery({
    queryKey: ["expense-categories"],
    queryFn: () =>
      apiRequest<{ categories: ExpenseCategory[] }>("/api/expenses/categories"),
  });

  const invalidateFinance = async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["expenses", selectedMonth] }),
      queryClient.invalidateQueries({ queryKey: ["payments", selectedMonth] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["professionals-commissions"] }),
    ]);
  };

  const createExpenseMutation = useMutation({
    mutationFn: () =>
      apiRequest("/api/expenses", {
        method: "POST",
        body: {
          categoryId,
          description,
          amountInCents: parseCurrencyInputToCents(amountInput),
          incurredOn,
          notes: notes.trim() || undefined,
        },
      }),
    onSuccess: async () => {
      await invalidateFinance();
      setIsExpenseModalOpen(false);
      setDescription("");
      setAmountInput("");
      setNotes("");
      setFormError(null);
    },
    onError: (error: unknown) => {
      setFormError(
        error instanceof ApiRequestError
          ? error.message
          : "Erro ao lançar despesa.",
      );
    },
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/api/expenses/${id}`, { method: "DELETE" }),
    onSuccess: invalidateFinance,
  });

  const deletePaymentMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/api/payments/${id}`, { method: "DELETE" }),
    onSuccess: invalidateFinance,
  });

  async function handleExportCsv(): Promise<void> {
    setIsExporting(true);
    try {
      await downloadMonthlyCsv(selectedMonth);
    } finally {
      setIsExporting(false);
    }
  }

  function handleExpenseSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setFormError(null);
    createExpenseMutation.mutate();
  }

  const summary = summaryQuery.data;
  const payments = paymentsQuery.data?.payments ?? [];
  const expenses = expensesQuery.data?.expenses ?? [];

  const totalNetRevenue =
    summary?.netRevenueInCents ??
    payments.reduce((sum, item) => sum + item.netAmountInCents, 0);
  const totalExpenses =
    summary?.totalExpensesInCents ?? expensesQuery.data?.totalInCents ?? 0;
  const staffCommissions = summary?.staffCommissionsInCents ?? 0;
  const operatingProfit =
    summary?.operatingProfitInCents ??
    totalNetRevenue - totalExpenses - staffCommissions;
  const myProLabore = summary?.myProLabore ?? null;

  const maxSeriesValue = Math.max(
    1,
    ...(summary?.monthlySeries ?? []).flatMap((point) => [
      point.netRevenueInCents,
      point.expensesInCents,
    ]),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Financeiro do Studio Una"
        subtitle="Caixa do salão, rendimento da equipe, seu pró-labore privado, recebimentos e gastos"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              aria-label="Selecionar mês financeiro"
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
              className="h-11 rounded-xl border border-studio-border bg-white px-3 text-sm font-medium text-studio-ink"
            />
            <Button
              variant="secondary"
              isLoading={isExporting}
              onClick={() => void handleExportCsv()}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              CSV
            </Button>
            <Button onClick={() => setIsExpenseModalOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Lançar gasto
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between text-studio-muted">
            <span className="text-xs font-semibold uppercase tracking-wide">
              Receita Líquida
            </span>
            <TrendingUp
              className="h-4 w-4 text-emerald-600"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {formatCurrencyFromCents(totalNetRevenue)}
          </p>
          <p className="mt-1 text-xs text-studio-muted tabular-nums">
            Bruto: {formatCurrencyFromCents(summary?.grossRevenueInCents ?? 0)}{" "}
            • Taxas: {formatCurrencyFromCents(summary?.totalFeesInCents ?? 0)}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-studio-muted">
            <span className="text-xs font-semibold uppercase tracking-wide">
              Gastos + Equipe
            </span>
            <TrendingDown
              className="h-4 w-4 text-red-600"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-2xl font-bold text-red-600 tabular-nums">
            {formatCurrencyFromCents(totalExpenses + staffCommissions)}
          </p>
          <p className="mt-1 text-xs text-studio-muted tabular-nums">
            Despesas: {formatCurrencyFromCents(totalExpenses)} • Comissões:{" "}
            {formatCurrencyFromCents(staffCommissions)}
          </p>
        </Card>

        <Card className="border-rose-primary/25 bg-rose-soft/35">
          <div className="flex items-center justify-between text-studio-ink">
            <span className="text-xs font-semibold uppercase tracking-wide">
              Resultado do Salão
            </span>
            <Landmark
              className="h-4 w-4 text-rose-primary"
              aria-hidden="true"
            />
          </div>
          <p
            className={`mt-2 text-2xl font-bold tabular-nums ${
              operatingProfit >= 0 ? "text-rose-primary" : "text-red-700"
            }`}
          >
            {formatCurrencyFromCents(operatingProfit)}
          </p>
          <p className="mt-1 text-xs text-studio-muted">
            Caixa após despesas e comissões da equipe
          </p>
        </Card>

        <Card className="border-brand-accent/35 bg-brand-accent-soft/50">
          <div className="flex items-center justify-between text-studio-ink">
            <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide">
              <Lock className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
              Meu Pró-labore
            </span>
            <Wallet
              className="h-4 w-4 text-brand-accent"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-2xl font-bold text-studio-ink tabular-nums">
            {formatCurrencyFromCents(myProLabore?.commissionInCents ?? 0)}
          </p>
          <p className="mt-1 text-xs text-studio-muted tabular-nums">
            Visível somente para {myProLabore?.name ?? "você"} • Pendente:{" "}
            {formatCurrencyFromCents(myProLabore?.pendingInCents ?? 0)}
          </p>
        </Card>
      </div>

      {myProLabore && (
        <Card className="border-brand-accent/30">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Lock
                className="h-4 w-4 text-brand-accent"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-xl font-semibold text-studio-ink">
                  Meu Pró-labore — {myProLabore.name}
                </h2>
                <p className="text-xs text-studio-muted">
                  Informação individual e confidencial (não exibida para a outra
                  sócia)
                </p>
              </div>
            </div>
            <Link
              to="/team"
              className="text-xs font-semibold text-rose-primary underline-offset-4 hover:underline"
            >
              Dar baixa / detalhar em Equipe →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-studio-bg p-3.5 sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-semibold uppercase text-studio-muted">
                Meus Procedimentos
              </p>
              <p className="mt-0.5 text-base font-bold text-studio-ink tabular-nums">
                {myProLabore.servicesCount}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-studio-muted">
                Meu Faturamento
              </p>
              <p className="mt-0.5 text-base font-bold text-studio-ink tabular-nums">
                {formatCurrencyFromCents(myProLabore.revenueGeneratedInCents)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-studio-muted">
                Já Retirado ({formatCommissionRateBps(myProLabore.defaultCommissionRateBps)})
              </p>
              <p className="mt-0.5 text-base font-bold text-emerald-700 tabular-nums">
                {formatCurrencyFromCents(myProLabore.paidInCents)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase text-studio-muted">
                Disponível para Retirar
              </p>
              <p className="mt-0.5 text-base font-bold text-amber-800 tabular-nums">
                {formatCurrencyFromCents(myProLabore.pendingInCents)}
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UsersRound
                className="h-5 w-5 text-brand-accent"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-xl font-semibold text-studio-ink">
                  Rendimento das Funcionárias
                </h2>
                <p className="text-xs text-studio-muted">
                  Produção e comissões sobre o valor do serviço (sem taxa de
                  cartão)
                </p>
              </div>
            </div>
            <Link
              to="/team"
              className="text-xs font-semibold text-rose-primary underline-offset-4 hover:underline"
            >
              Pagar comissões →
            </Link>
          </div>

          {summaryQuery.isLoading ? (
            <SkeletonList count={2} />
          ) : (summary?.staffPerformance ?? []).length === 0 ? (
            <p className="text-sm text-studio-muted">
              Nenhuma funcionária comissionada cadastrada.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] text-left text-sm">
                <thead>
                  <tr className="border-b border-studio-border text-xs uppercase text-studio-muted">
                    <th className="pb-2.5 font-semibold">Profissional</th>
                    <th className="pb-2.5 font-semibold">Faturado</th>
                    <th className="pb-2.5 font-semibold">Comissão</th>
                    <th className="pb-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-studio-border/60">
                  {(summary?.staffPerformance ?? []).map((prof) => (
                    <tr key={prof.professionalId}>
                      <td className="py-2.5 pr-2">
                        <p className="font-semibold text-studio-ink">
                          {prof.name}
                        </p>
                        <p className="text-xs text-studio-muted">
                          {prof.servicesCount} serv. • Padrão{" "}
                          {formatCommissionRateBps(
                            prof.defaultCommissionRateBps,
                          )}
                        </p>
                      </td>
                      <td className="py-2.5 font-medium text-studio-ink tabular-nums">
                        {formatCurrencyFromCents(prof.revenueGeneratedInCents)}
                      </td>
                      <td className="py-2.5 font-semibold text-studio-ink tabular-nums">
                        {formatCurrencyFromCents(prof.commissionInCents)}
                      </td>
                      <td className="py-2.5">
                        {prof.pendingInCents > 0 ? (
                          <Badge tone="amber">
                            Falta {formatCurrencyFromCents(prof.pendingInCents)}
                          </Badge>
                        ) : (
                          <Badge tone="green">Quitado</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold text-studio-ink">
                Últimos 6 Meses
              </h2>
              <p className="text-xs text-studio-muted">
                Receita líquida vs. saídas
              </p>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                Rec.
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-accent" />
                Sai.
              </span>
            </div>
          </div>

          <div className="grid h-48 grid-cols-6 items-end gap-2 pt-3">
            {(summary?.monthlySeries ?? []).map((point) => {
              const revenueHeight = Math.max(
                4,
                Math.round((point.netRevenueInCents / maxSeriesValue) * 100),
              );
              const expenseHeight = Math.max(
                4,
                Math.round((point.expensesInCents / maxSeriesValue) * 100),
              );

              return (
                <div
                  key={point.month}
                  className="flex h-full flex-col items-center justify-end gap-2"
                >
                  <div className="flex h-32 w-full items-end justify-center gap-1">
                    <div
                      title={`Receita: ${formatCurrencyFromCents(point.netRevenueInCents)}`}
                      style={{ height: `${revenueHeight}%` }}
                      className="w-3 rounded-t-md bg-emerald-600 transition-all"
                    />
                    <div
                      title={`Saídas: ${formatCurrencyFromCents(point.expensesInCents)}`}
                      style={{ height: `${expenseHeight}%` }}
                      className="w-3 rounded-t-md bg-brand-accent transition-all"
                    />
                  </div>
                  <span className="text-[11px] font-medium capitalize text-studio-muted">
                    {formatMonthLabel(point.month)}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <ArrowUpCircle
              className="h-5 w-5 text-emerald-600"
              aria-hidden="true"
            />
            <h2 className="font-display text-lg font-semibold text-studio-ink">
              Recebimentos ({payments.length})
            </h2>
          </div>

          {paymentsQuery.isLoading ? (
            <SkeletonList count={2} />
          ) : payments.length === 0 ? (
            <Card>
              <p className="text-sm text-studio-muted">
                Nenhum pagamento registrado neste mês.
              </p>
            </Card>
          ) : (
            payments.map((payment) => (
              <Card
                key={payment.id}
                className="flex items-start justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-studio-ink">
                    {payment.appointment?.client.name ?? "Atendimento"}
                  </p>
                  <p className="text-xs text-studio-muted tabular-nums">
                    {formatDateShort(payment.paidAt)} •{" "}
                    {PAYMENT_TYPE_LABELS[payment.type]} •{" "}
                    {PAYMENT_METHOD_LABELS[payment.method]}
                  </p>
                  {payment.feeInCents > 0 && (
                    <p className="mt-0.5 text-xs text-amber-800 tabular-nums">
                      Bruto:{" "}
                      {formatCurrencyFromCents(payment.grossAmountInCents)} |
                      Taxa: -{formatCurrencyFromCents(payment.feeInCents)}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-emerald-700 tabular-nums">
                    +{formatCurrencyFromCents(payment.netAmountInCents)}
                  </span>
                  <button
                    type="button"
                    aria-label="Excluir pagamento"
                    onClick={() => {
                      if (window.confirm("Excluir este recebimento?")) {
                        deletePaymentMutation.mutate(payment.id);
                      }
                    }}
                    className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-studio-muted hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </Card>
            ))
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <ArrowDownCircle
              className="h-5 w-5 text-red-600"
              aria-hidden="true"
            />
            <h2 className="font-display text-lg font-semibold text-studio-ink">
              Gastos e Insumos ({expenses.length})
            </h2>
          </div>

          {expensesQuery.isLoading ? (
            <SkeletonList count={2} />
          ) : expenses.length === 0 ? (
            <Card>
              <p className="text-sm text-studio-muted">
                Nenhuma despesa lançada neste mês.
              </p>
            </Card>
          ) : (
            expenses.map((expense) => (
              <Card
                key={expense.id}
                className="flex items-start justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-studio-ink">
                    {expense.description}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-studio-muted">
                    <span>{formatPlainDate(expense.incurredOn)}</span>
                    <Badge tone="neutral">{expense.category.name}</Badge>
                    <Badge tone="rose">
                      {EXPENSE_KIND_LABELS[expense.category.kind]}
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-red-600 tabular-nums">
                    -{formatCurrencyFromCents(expense.amountInCents)}
                  </span>
                  <button
                    type="button"
                    aria-label="Excluir despesa"
                    onClick={() => {
                      if (window.confirm("Excluir esta despesa?")) {
                        deleteExpenseMutation.mutate(expense.id);
                      }
                    }}
                    className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-studio-muted hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </Card>
            ))
          )}
        </section>
      </div>

      <Modal
        isOpen={isExpenseModalOpen}
        title="Novo Gasto"
        onClose={() => setIsExpenseModalOpen(false)}
      >
        <form onSubmit={handleExpenseSubmit} className="space-y-4">
          <Select
            label="Categoria"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            required
          >
            <option value="">Selecione a categoria...</option>
            {(categoriesQuery.data?.categories ?? []).map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name} ({EXPENSE_KIND_LABELS[cat.kind]})
              </option>
            ))}
          </Select>

          <Input
            label="Descrição"
            placeholder="Ex.: Compra de gel e lixas descartáveis"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Valor (R$)"
              placeholder="120,00"
              value={amountInput}
              onChange={(event) => setAmountInput(event.target.value)}
              required
            />
            <Input
              label="Data"
              type="date"
              value={incurredOn}
              onChange={(event) => setIncurredOn(event.target.value)}
              required
            />
          </div>

          <Input
            label="Observações (opcional)"
            placeholder="Fornecedor, nota..."
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />

          {formError && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
            >
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => setIsExpenseModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" isLoading={createExpenseMutation.isPending}>
              Salvar gasto
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
