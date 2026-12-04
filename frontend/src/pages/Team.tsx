import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lock,
  Pencil,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { useState, type FormEvent } from "react";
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
  ProfessionalCommissionSummary,
  ProfessionalRole,
} from "../types/domain";
import { formatCurrencyFromCents } from "../utils/format-currency";
import { formatDateShort, getCurrentMonthIso } from "../utils/format-date";
import {
  formatCommissionRateBps,
  parsePercentInputToBps,
  PROFESSIONAL_ROLE_LABELS,
} from "../utils/status-labels";

export function Team() {
  useDocumentTitle("Equipe & Comissões");
  const queryClient = useQueryClient();

  const [selectedMonth, setSelectedMonth] =
    useState<string>(getCurrentMonthIso);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState<ProfessionalRole>("STAFF");
  const [specialty, setSpecialty] = useState("");
  const [commissionPercentInput, setCommissionPercentInput] = useState("40");
  const [formError, setFormError] = useState<string | null>(null);

  const [editingProf, setEditingProf] =
    useState<ProfessionalCommissionSummary | null>(null);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState<ProfessionalRole>("STAFF");
  const [editRateInput, setEditRateInput] = useState("40");
  const [editSpecialty, setEditSpecialty] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const commissionsQuery = useQuery({
    queryKey: ["professionals-commissions", selectedMonth],
    queryFn: () =>
      apiRequest<{
        month: string;
        professionals: ProfessionalCommissionSummary[];
      }>(`/api/professionals/commissions?month=${selectedMonth}`),
  });

  const invalidateTeamQueries = async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["professionals"] }),
      queryClient.invalidateQueries({
        queryKey: ["professionals-commissions"],
      }),
      queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest("/api/professionals", {
        method: "POST",
        body: {
          name,
          role,
          specialty: specialty.trim() || undefined,
          defaultCommissionRateBps: parsePercentInputToBps(
            commissionPercentInput,
          ),
        },
      }),
    onSuccess: async () => {
      await invalidateTeamQueries();
      setIsNewModalOpen(false);
      setName("");
      setRole("STAFF");
      setSpecialty("");
      setCommissionPercentInput("40");
      setFormError(null);
    },
    onError: (error: unknown) => {
      setFormError(
        error instanceof ApiRequestError
          ? error.message
          : "Erro ao cadastrar profissional.",
      );
    },
  });

  const updateProfMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      name?: string;
      role?: ProfessionalRole;
      defaultCommissionRateBps?: number;
      specialty?: string | null;
      isActive?: boolean;
    }) =>
      apiRequest(`/api/professionals/${payload.id}`, {
        method: "PATCH",
        body: {
          ...(payload.name !== undefined ? { name: payload.name } : {}),
          ...(payload.role !== undefined ? { role: payload.role } : {}),
          ...(payload.defaultCommissionRateBps !== undefined
            ? { defaultCommissionRateBps: payload.defaultCommissionRateBps }
            : {}),
          ...(payload.specialty !== undefined
            ? { specialty: payload.specialty }
            : {}),
          ...(payload.isActive !== undefined
            ? { isActive: payload.isActive }
            : {}),
        },
      }),
    onSuccess: async () => {
      await invalidateTeamQueries();
      setEditingProf(null);
      setEditError(null);
    },
    onError: (error: unknown) => {
      setEditError(
        error instanceof ApiRequestError
          ? error.message
          : "Erro ao atualizar dados da profissional.",
      );
    },
  });

  const markMonthPaidMutation = useMutation({
    mutationFn: (professionalId: string) =>
      apiRequest(`/api/professionals/${professionalId}/commissions/mark-paid`, {
        method: "POST",
        body: { month: selectedMonth },
      }),
    onSuccess: invalidateTeamQueries,
  });

  const toggleItemPaidMutation = useMutation({
    mutationFn: (payload: { itemId: string; paid: boolean }) =>
      apiRequest(`/api/professionals/commissions/items/${payload.itemId}`, {
        method: "PATCH",
        body: { paid: payload.paid },
      }),
    onSuccess: invalidateTeamQueries,
  });

  function handleCreateSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setFormError(null);
    createMutation.mutate();
  }

  function openEditModal(prof: ProfessionalCommissionSummary): void {
    setEditingProf(prof);
    setEditName(prof.name);
    setEditRole(prof.role);
    setEditRateInput(String(prof.defaultCommissionRateBps / 100));
    setEditSpecialty(prof.specialty ?? "");
    setEditError(null);
  }

  const professionals = commissionsQuery.data?.professionals ?? [];
  const staffList = professionals.filter((p) => p.role === "STAFF");
  const myPartnerProfile = professionals.find(
    (p) => p.role === "PARTNER" && !p.isPrivatePartner,
  );

  const staffPendingTotal = staffList.reduce(
    (sum, p) => sum + p.pendingCommissionInCents,
    0,
  );
  const staffTotal = staffList.reduce(
    (sum, p) => sum + p.totalCommissionInCents,
    0,
  );
  const myProLaboreTotal = myPartnerProfile?.totalCommissionInCents ?? 0;
  const staffRevenueTotal = staffList.reduce(
    (sum, p) => sum + p.revenueGeneratedInCents,
    0,
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Equipe & Comissões"
        subtitle="Cadastro sem login para funcionárias, cálculo automático por serviço e baixa de repasses"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              aria-label="Selecionar mês de fechamento"
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
              className="h-11 rounded-xl border border-studio-border bg-white px-3 text-sm font-medium text-studio-ink"
            />
            <Button onClick={() => setIsNewModalOpen(true)}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Nova profissional
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-studio-muted">
            Produção das Funcionárias
          </p>
          <p className="mt-1 text-2xl font-bold text-studio-ink tabular-nums">
            {formatCurrencyFromCents(staffRevenueTotal)}
          </p>
          <p className="mt-1 text-xs text-studio-muted">
            Base de serviços (sem desconto de taxa de cartão)
          </p>
        </Card>

        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-studio-muted">
            Comissões Funcionárias
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-800 tabular-nums">
            {formatCurrencyFromCents(staffTotal)}
          </p>
          <p className="mt-1 text-xs text-studio-muted tabular-nums">
            Pendente de repasse: {formatCurrencyFromCents(staffPendingTotal)}
          </p>
        </Card>

        <Card className="border-brand-accent/35 bg-brand-accent-soft/45">
          <p className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-studio-ink">
            <Lock className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
            Meu Pró-labore
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
            {formatCurrencyFromCents(myProLaboreTotal)}
          </p>
          <p className="mt-1 text-xs text-studio-muted">
            Visível apenas para {myPartnerProfile?.name ?? "você"}
          </p>
        </Card>
      </div>

      {commissionsQuery.isLoading ? (
        <SkeletonList count={4} />
      ) : professionals.length === 0 ? (
        <Card className="py-10 text-center">
          <UsersRound
            className="mx-auto mb-2 h-8 w-8 text-studio-muted"
            aria-hidden="true"
          />
          <p className="font-medium text-studio-ink">
            Nenhuma profissional cadastrada.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {professionals.map((prof) => {
            const isExpanded = expandedId === prof.professionalId;
            const isPartner = prof.role === "PARTNER";
            const isPrivatePartner = Boolean(prof.isPrivatePartner);

            return (
              <Card key={prof.professionalId} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-semibold text-studio-ink">
                        {prof.name}
                      </h2>
                      <Badge tone={isPartner ? "rose" : "lavender"}>
                        {isPartner && (
                          <Award className="h-3 w-3" aria-hidden="true" />
                        )}
                        {PROFESSIONAL_ROLE_LABELS[prof.role]}
                      </Badge>
                      {isPrivatePartner ? (
                        <Badge tone="neutral">
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          Pró-labore privado
                        </Badge>
                      ) : (
                        <Badge tone="neutral">
                          Padrão{" "}
                          {formatCommissionRateBps(
                            prof.defaultCommissionRateBps,
                          )}
                        </Badge>
                      )}
                      {!prof.isActive && <Badge tone="red">Inativa</Badge>}
                    </div>
                    <p className="mt-0.5 text-sm text-studio-muted">
                      {prof.specialty ?? "Sem especialidade definida"}
                      {!isPrivatePartner &&
                        ` • ${prof.completedServicesCount} procedimento(s) no mês`}
                    </p>
                  </div>

                  {!isPrivatePartner && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openEditModal(prof)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Editar
                      </Button>
                      {prof.pendingCommissionInCents > 0 && (
                        <Button
                          size="sm"
                          isLoading={markMonthPaidMutation.isPending}
                          onClick={() => {
                            const label = isPartner ? "pró-labore" : "comissão";
                            if (
                              window.confirm(
                                `Marcar ${formatCurrencyFromCents(prof.pendingCommissionInCents)} de ${label} de ${prof.name} como pago?`,
                              )
                            ) {
                              markMonthPaidMutation.mutate(prof.professionalId);
                            }
                          }}
                        >
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Marcar como paga
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {isPrivatePartner ? (
                  <div className="flex items-center gap-2 rounded-xl bg-studio-bg px-3.5 py-3 text-xs text-studio-muted">
                    <Lock
                      className="h-4 w-4 shrink-0 text-brand-accent"
                      aria-hidden="true"
                    />
                    <span>
                      Por discrição entre sócias, o rendimento e o pró-labore de{" "}
                      <strong>{prof.name}</strong> ficam visiveis apenas na conta
                      individual dela.
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-studio-bg p-3.5 sm:grid-cols-4">
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-studio-muted">
                        Faturado
                      </p>
                      <p className="mt-0.5 text-base font-bold text-studio-ink tabular-nums">
                        {formatCurrencyFromCents(prof.revenueGeneratedInCents)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-studio-muted">
                        {isPartner ? "Meu Pró-labore" : "Comissão Total"}
                      </p>
                      <p className="mt-0.5 text-base font-bold text-studio-ink tabular-nums">
                        {formatCurrencyFromCents(prof.totalCommissionInCents)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-studio-muted">
                        Já Pago
                      </p>
                      <p className="mt-0.5 text-base font-bold text-emerald-700 tabular-nums">
                        {formatCurrencyFromCents(prof.paidCommissionInCents)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase text-studio-muted">
                        A Pagar
                      </p>
                      <p
                        className={`mt-0.5 text-base font-bold tabular-nums ${
                          prof.pendingCommissionInCents > 0
                            ? "text-amber-800"
                            : "text-emerald-700"
                        }`}
                      >
                        {formatCurrencyFromCents(prof.pendingCommissionInCents)}
                      </p>
                    </div>
                  </div>
                )}

                {prof.items.length > 0 && (
                  <div className="border-t border-studio-border pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : prof.professionalId)
                      }
                      className="flex w-full items-center justify-between py-1 text-xs font-semibold uppercase tracking-wide text-studio-muted hover:text-studio-ink cursor-pointer"
                    >
                      <span>
                        Detalhamento de procedimentos ({prof.items.length})
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 space-y-2">
                        {prof.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-studio-border/80 bg-white px-3.5 py-2.5 text-sm"
                          >
                            <div>
                              <p className="font-medium text-studio-ink">
                                {item.serviceNameSnapshot}{" "}
                                <span className="text-studio-muted">
                                  • {item.clientName}
                                </span>
                              </p>
                              <p className="text-xs text-studio-muted tabular-nums">
                                {formatDateShort(item.startsAt)} • Serviço:{" "}
                                {formatCurrencyFromCents(
                                  item.priceInCentsSnapshot,
                                )}{" "}
                                • Taxa:{" "}
                                {formatCommissionRateBps(item.commissionRateBps)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-studio-ink tabular-nums">
                                {formatCurrencyFromCents(
                                  item.commissionAmountInCents,
                                )}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  toggleItemPaidMutation.mutate({
                                    itemId: item.id,
                                    paid: item.commissionPaidAt === null,
                                  })
                                }
                                className="cursor-pointer"
                              >
                                <Badge
                                  tone={
                                    item.commissionPaidAt ? "green" : "amber"
                                  }
                                >
                                  {item.commissionPaidAt ? "Pago" : "Pendente"}
                                </Badge>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={isNewModalOpen}
        title="Nova Profissional"
        onClose={() => setIsNewModalOpen(false)}
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <p className="rounded-xl bg-studio-bg px-3 py-2 text-xs text-studio-muted">
            Profissionais cadastradas aqui <strong>não possuem login</strong> no
            sistema — o acesso administrativo continua exclusivo de Dalila de
            Paula e Roberta.
          </p>

          <Input
            label="Nome da profissional"
            placeholder="Ex.: Ana Clara"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Perfil"
              value={role}
              onChange={(event) =>
                setRole(event.target.value as ProfessionalRole)
              }
            >
              <option value="STAFF">Funcionária (Comissionada)</option>
              <option value="PARTNER">Sócia (Pró-labore)</option>
            </Select>

            <Input
              label="Comissão / Pró-labore padrão (%)"
              placeholder="40"
              value={commissionPercentInput}
              onChange={(event) => setCommissionPercentInput(event.target.value)}
              required
            />
          </div>

          <Input
            label="Especialidade (opcional)"
            placeholder="Ex.: Manicure, Cabelo, Sobrancelhas..."
            value={specialty}
            onChange={(event) => setSpecialty(event.target.value)}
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
              onClick={() => setIsNewModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              Cadastrar profissional
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editingProf)}
        title={`Editar ${editingProf?.name ?? "Profissional"}`}
        onClose={() => setEditingProf(null)}
      >
        {editingProf && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setEditError(null);
              updateProfMutation.mutate({
                id: editingProf.professionalId,
                name: editName.trim(),
                role: editRole,
                defaultCommissionRateBps: parsePercentInputToBps(editRateInput),
                specialty: editSpecialty.trim() || null,
              });
            }}
            className="space-y-4"
          >
            <Input
              label="Nome da profissional"
              value={editName}
              onChange={(event) => setEditName(event.target.value)}
              required
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Select
                label="Perfil"
                value={editRole}
                onChange={(event) =>
                  setEditRole(event.target.value as ProfessionalRole)
                }
              >
                <option value="STAFF">Funcionária (Comissionada)</option>
                <option value="PARTNER">Sócia (Pró-labore)</option>
              </Select>
              <Input
                label="Percentual padrão (%)"
                value={editRateInput}
                onChange={(event) => setEditRateInput(event.target.value)}
                required
              />
            </div>
            <Input
              label="Especialidade"
              value={editSpecialty}
              onChange={(event) => setEditSpecialty(event.target.value)}
            />
            <p className="text-xs text-studio-muted">
              Alterar o percentual padrão vale para novos agendamentos (o
              histórico passado não é modificado).
            </p>

            {editError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
              >
                {editError}
              </p>
            )}

            <div className="flex items-center justify-between pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  updateProfMutation.mutate({
                    id: editingProf.professionalId,
                    isActive: !editingProf.isActive,
                  })
                }
              >
                {editingProf.isActive ? "Desativar" : "Reativar"}
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => setEditingProf(null)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  isLoading={updateProfMutation.isPending}
                >
                  Salvar alterações
                </Button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
