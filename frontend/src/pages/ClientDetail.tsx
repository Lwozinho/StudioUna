import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Calendar, MessageCircle, Pencil } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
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
import type { ClientDetailResponse } from "../types/domain";
import { formatCurrencyFromCents } from "../utils/format-currency";
import {
  formatBirthdayDisplay,
  formatDateShort,
  formatPhoneDisplay,
  formatTime,
} from "../utils/format-date";
import {
  APPOINTMENT_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_TYPE_LABELS,
} from "../utils/status-labels";

const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

export function ClientDetail() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const detailQuery = useQuery({
    queryKey: ["client", id],
    enabled: Boolean(id),
    queryFn: () => apiRequest<ClientDetailResponse>(`/api/clients/${id}`),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/api/clients/${id}`, {
        method: "PATCH",
        body: {
          name,
          phone,
          birthDay: birthDay ? Number(birthDay) : null,
          birthMonth: birthMonth ? Number(birthMonth) : null,
          birthYear: birthYear ? Number(birthYear) : null,
        },
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["client", id] }),
        queryClient.invalidateQueries({ queryKey: ["clients"] }),
        queryClient.invalidateQueries({ queryKey: ["appointments"] }),
        queryClient.invalidateQueries({ queryKey: ["whatsapp-queue"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
      setIsEditModalOpen(false);
      setFormError(null);
    },
    onError: (error: unknown) => {
      setFormError(
        error instanceof ApiRequestError
          ? error.message
          : "Erro ao atualizar dados da cliente.",
      );
    },
  });

  const client = detailQuery.data?.client;
  useDocumentTitle(client ? client.name : "Detalhes da Cliente");

  function openEditModal(): void {
    if (!client) return;
    setName(client.name);
    setPhone(formatPhoneDisplay(client.phone));
    setBirthDay(client.birthDay ? String(client.birthDay) : "");
    setBirthMonth(client.birthMonth ? String(client.birthMonth) : "");
    setBirthYear(client.birthYear ? String(client.birthYear) : "");
    setFormError(null);
    setIsEditModalOpen(true);
  }

  function handleEditSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setFormError(null);
    updateMutation.mutate();
  }

  if (detailQuery.isLoading) {
    return <SkeletonList count={3} />;
  }

  if (!client) {
    return (
      <Card className="py-10 text-center">
        <p className="font-medium text-studio-ink">Cliente não encontrada.</p>
        <Link
          to="/clients"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-rose-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para clientes
        </Link>
      </Card>
    );
  }

  const birthdayText = formatBirthdayDisplay(
    client.birthDay,
    client.birthMonth,
    client.birthYear,
  );

  return (
    <div className="space-y-5">
      <Link
        to="/clients"
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-studio-muted transition hover:text-rose-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar para clientes
      </Link>

      <PageHeader
        title={client.name}
        subtitle={
          birthdayText
            ? `${formatPhoneDisplay(client.phone)} • Aniversário: ${birthdayText}`
            : formatPhoneDisplay(client.phone)
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={openEditModal}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Editar dados
            </Button>
            <a
              href={`https://wa.me/${client.phone}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-medium text-white shadow-sm transition duration-200 hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Chamar no WhatsApp
            </a>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-studio-muted">
            Total de atendimentos
          </p>
          <p className="mt-1 text-2xl font-bold text-studio-ink tabular-nums">
            {client.appointments.length}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wide text-studio-muted">
            Total já investido
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
            {formatCurrencyFromCents(client.totalSpentInCents)}
          </p>
        </Card>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-studio-ink">
          Histórico de Atendimentos
        </h2>

        {client.appointments.length === 0 ? (
          <Card>
            <p className="text-sm text-studio-muted">
              Esta cliente ainda não possui atendimentos registrados.
            </p>
          </Card>
        ) : (
          client.appointments.map((appointment) => (
            <Card key={appointment.id} className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-studio-ink tabular-nums">
                  <Calendar
                    className="h-4 w-4 text-rose-primary"
                    aria-hidden="true"
                  />
                  <span>
                    {formatDateShort(appointment.startsAt)} às{" "}
                    {formatTime(appointment.startsAt)}
                  </span>
                </div>
                <Badge tone="rose">
                  {APPOINTMENT_STATUS_LABELS[appointment.status]}
                </Badge>
              </div>

              <p className="text-sm text-studio-ink">
                {appointment.services
                  .map(
                    (s) =>
                      `${s.serviceNameSnapshot} (${s.professionalNameSnapshot})`,
                  )
                  .join(" + ")}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-studio-muted">
                <span>
                  Valor do atendimento:{" "}
                  <strong className="text-studio-ink tabular-nums">
                    {formatCurrencyFromCents(appointment.totalInCents)}
                  </strong>
                </span>
                {appointment.payments.length > 0 && (
                  <span className="tabular-nums">
                    Pagamentos:{" "}
                    {appointment.payments
                      .map(
                        (p) =>
                          `${PAYMENT_TYPE_LABELS[p.type]} (${PAYMENT_METHOD_LABELS[p.method]}): ${formatCurrencyFromCents(p.grossAmountInCents)}`,
                      )
                      .join(" • ")}
                  </span>
                )}
              </div>

              {appointment.notes && (
                <p className="rounded-xl bg-studio-bg px-3 py-1.5 text-xs text-studio-muted">
                  Obs.: {appointment.notes}
                </p>
              )}
            </Card>
          ))
        )}
      </section>

      <Modal
        isOpen={isEditModalOpen}
        title="Editar Dados da Cliente"
        onClose={() => setIsEditModalOpen(false)}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <Input
            label="Nome"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
          <Input
            label="WhatsApp (com DDD)"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            required
          />
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-studio-muted">
              Aniversário (opcional — para mimos)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Input
                label="Dia"
                type="number"
                min={1}
                max={31}
                placeholder="15"
                value={birthDay}
                onChange={(event) => setBirthDay(event.target.value)}
              />
              <Select
                label="Mês"
                value={birthMonth}
                onChange={(event) => setBirthMonth(event.target.value)}
              >
                <option value="">Mês</option>
                {MONTHS.map((label, index) => (
                  <option key={label} value={String(index + 1)}>
                    {label}
                  </option>
                ))}
              </Select>
              <Input
                label="Ano (opc.)"
                type="number"
                min={1920}
                max={2026}
                placeholder="1995"
                value={birthYear}
                onChange={(event) => setBirthYear(event.target.value)}
              />
            </div>
          </div>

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
              onClick={() => setIsEditModalOpen(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" isLoading={updateMutation.isPending}>
              Salvar alterações
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
