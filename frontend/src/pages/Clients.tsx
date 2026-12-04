import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cake, ChevronRight, Pencil, Search, UserPlus } from "lucide-react";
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
import { apiRequest, ApiRequestError } from "../services/api-client";
import type { ClientSummary } from "../types/domain";
import {
  formatBirthdayDisplay,
  formatPhoneDisplay,
  getTodayIso,
} from "../utils/format-date";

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

export function Clients() {
  useDocumentTitle("Clientes");
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [onlyBirthdaysMonth, setOnlyBirthdaysMonth] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientSummary | null>(
    null,
  );
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const currentMonth = Number(getTodayIso().slice(5, 7));

  const clientsQuery = useQuery({
    queryKey: ["clients", search],
    queryFn: () =>
      apiRequest<{ clients: ClientSummary[] }>(
        search.trim()
          ? `/api/clients?search=${encodeURIComponent(search.trim())}`
          : "/api/clients",
      ),
  });

  const saveClientMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name,
        phone,
        birthDay: birthDay ? Number(birthDay) : null,
        birthMonth: birthMonth ? Number(birthMonth) : null,
        birthYear: birthYear ? Number(birthYear) : null,
      };
      if (editingClient) {
        return apiRequest(`/api/clients/${editingClient.id}`, {
          method: "PATCH",
          body: payload,
        });
      }
      return apiRequest("/api/clients", {
        method: "POST",
        body: payload,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["clients"] }),
        queryClient.invalidateQueries({ queryKey: ["client"] }),
        queryClient.invalidateQueries({ queryKey: ["appointments"] }),
        queryClient.invalidateQueries({ queryKey: ["whatsapp-queue"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
      closeModal();
    },
    onError: (error: unknown) => {
      setFormError(
        error instanceof ApiRequestError
          ? error.message
          : "Erro ao salvar cliente.",
      );
    },
  });

  function openCreateModal(): void {
    setEditingClient(null);
    setName("");
    setPhone("");
    setBirthDay("");
    setBirthMonth("");
    setBirthYear("");
    setFormError(null);
    setIsModalOpen(true);
  }

  function openEditModal(client: ClientSummary): void {
    setEditingClient(client);
    setName(client.name);
    setPhone(formatPhoneDisplay(client.phone));
    setBirthDay(client.birthDay ? String(client.birthDay) : "");
    setBirthMonth(client.birthMonth ? String(client.birthMonth) : "");
    setBirthYear(client.birthYear ? String(client.birthYear) : "");
    setFormError(null);
    setIsModalOpen(true);
  }

  function closeModal(): void {
    setIsModalOpen(false);
    setEditingClient(null);
    setFormError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setFormError(null);
    saveClientMutation.mutate();
  }

  const allClients = clientsQuery.data?.clients ?? [];
  const clients = onlyBirthdaysMonth
    ? allClients.filter((c) => c.birthMonth === currentMonth)
    : allClients;

  return (
    <div>
      <PageHeader
        title="Clientes"
        subtitle="Cadastro rápido, aniversários para mimos e histórico de atendimentos"
        action={
          <Button onClick={openCreateModal}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Nova cliente
          </Button>
        }
      />

      <Card className="mb-4 p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-studio-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Buscar cliente por nome ou WhatsApp"
              placeholder="Buscar por nome ou WhatsApp..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-11 w-full rounded-xl border border-studio-border bg-white pl-10 pr-3.5 text-studio-ink outline-none transition duration-200 focus-visible:border-rose-primary focus-visible:ring-2 focus-visible:ring-rose-primary/25"
            />
          </div>
          <Button
            variant={onlyBirthdaysMonth ? "primary" : "secondary"}
            onClick={() => setOnlyBirthdaysMonth((prev) => !prev)}
          >
            <Cake className="h-4 w-4" aria-hidden="true" />
            Aniversariantes do mês
          </Button>
        </div>
      </Card>

      {clientsQuery.isLoading ? (
        <SkeletonList count={4} />
      ) : clients.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="font-medium text-studio-ink">
            Nenhuma cliente encontrada.
          </p>
          <p className="mt-1 text-sm text-studio-muted">
            Toque em &ldquo;Nova cliente&rdquo; para iniciar o cadastro.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {clients.map((client) => {
            const birthdayLabel = formatBirthdayDisplay(
              client.birthDay,
              client.birthMonth,
            );
            const isBirthdayThisMonth = client.birthMonth === currentMonth;

            return (
              <Card
                key={client.id}
                interactive
                className="flex items-center justify-between gap-2"
              >
                <Link
                  to={`/clients/${client.id}`}
                  className="min-w-0 flex-1 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary"
                >
                  <p className="truncate font-semibold text-studio-ink">
                    {client.name}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-studio-muted tabular-nums">
                    <span>{formatPhoneDisplay(client.phone)}</span>
                    {birthdayLabel && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-brand-accent">
                        <Cake className="h-3.5 w-3.5" aria-hidden="true" />
                        {birthdayLabel}
                      </span>
                    )}
                  </div>
                </Link>

                <div className="flex shrink-0 items-center gap-1.5">
                  {isBirthdayThisMonth && <Badge tone="amber">Mimo</Badge>}
                  <Badge tone="rose">
                    {client.appointmentsCount} atend.
                  </Badge>
                  <button
                    type="button"
                    aria-label={`Editar ${client.name}`}
                    onClick={() => openEditModal(client)}
                    className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-studio-muted transition hover:bg-rose-soft/70 hover:text-studio-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <Link
                    to={`/clients/${client.id}`}
                    aria-label={`Ver histórico de ${client.name}`}
                    className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl text-studio-muted transition hover:bg-rose-soft/70 hover:text-studio-ink"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        title={editingClient ? "Editar Cliente" : "Nova Cliente"}
        onClose={closeModal}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nome"
            placeholder="Ex.: Mariana Silva"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
          <Input
            label="WhatsApp (com DDD)"
            placeholder="Ex.: (11) 99988-7766"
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
            <Button variant="secondary" onClick={closeModal}>
              Cancelar
            </Button>
            <Button type="submit" isLoading={saveClientMutation.isPending}>
              {editingClient ? "Salvar alterações" : "Salvar cliente"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
