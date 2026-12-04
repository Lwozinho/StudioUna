import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PageHeader } from "../components/layout/PageHeader";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { SkeletonList } from "../components/ui/Skeleton";
import { useDocumentTitle } from "../hooks/use-document-title";
import { apiRequest, ApiRequestError } from "../services/api-client";
import type { ServiceItem } from "../types/domain";
import {
  formatCurrencyFromCents,
  parseCurrencyInputToCents,
} from "../utils/format-currency";

export function Services() {
  useDocumentTitle("Serviços");
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(
    null,
  );
  const [name, setName] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("90");
  const [formError, setFormError] = useState<string | null>(null);

  const servicesQuery = useQuery({
    queryKey: ["services", "all"],
    queryFn: () =>
      apiRequest<{ services: ServiceItem[] }>(
        "/api/services?includeInactive=true",
      ),
  });

  const saveServiceMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name,
        defaultPriceInCents: parseCurrencyInputToCents(priceInput),
        defaultDurationMinutes: Number(durationMinutes),
      };
      if (editingService) {
        return apiRequest(`/api/services/${editingService.id}`, {
          method: "PATCH",
          body: payload,
        });
      }
      return apiRequest("/api/services", {
        method: "POST",
        body: payload,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["services"] });
      closeModal();
    },
    onError: (error: unknown) => {
      setFormError(
        error instanceof ApiRequestError
          ? error.message
          : "Erro ao salvar procedimento.",
      );
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (service: ServiceItem) =>
      apiRequest(`/api/services/${service.id}`, {
        method: "PATCH",
        body: { isActive: !service.isActive },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
  });

  function openCreateModal(): void {
    setEditingService(null);
    setName("");
    setPriceInput("");
    setDurationMinutes("90");
    setFormError(null);
    setIsModalOpen(true);
  }

  function openEditModal(service: ServiceItem): void {
    setEditingService(service);
    setName(service.name);
    setPriceInput(
      (service.defaultPriceInCents / 100).toFixed(2).replace(".", ","),
    );
    setDurationMinutes(String(service.defaultDurationMinutes));
    setFormError(null);
    setIsModalOpen(true);
  }

  function closeModal(): void {
    setIsModalOpen(false);
    setEditingService(null);
    setFormError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setFormError(null);
    saveServiceMutation.mutate();
  }

  const services = servicesQuery.data?.services ?? [];

  return (
    <div>
      <PageHeader
        title="Serviços"
        subtitle="Tabela de procedimentos, preços e duração padrão"
        action={
          <Button onClick={openCreateModal}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Novo serviço
          </Button>
        }
      />

      {servicesQuery.isLoading ? (
        <SkeletonList count={4} />
      ) : services.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="font-medium text-studio-ink">
            Nenhum procedimento cadastrado ainda.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {services.map((service) => (
            <Card
              key={service.id}
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-studio-ink">{service.name}</p>
                  <Badge tone={service.isActive ? "green" : "neutral"}>
                    {service.isActive ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-studio-muted tabular-nums">
                  {formatCurrencyFromCents(service.defaultPriceInCents)} •{" "}
                  {service.defaultDurationMinutes} min
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openEditModal(service)}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleActiveMutation.mutate(service)}
                >
                  {service.isActive ? "Desativar" : "Ativar"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        title={editingService ? "Editar Procedimento" : "Novo Procedimento"}
        onClose={closeModal}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nome do procedimento"
            placeholder="Ex.: Alongamento Fibra de Vidro"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Preço padrão (R$)"
              placeholder="150,00"
              value={priceInput}
              onChange={(event) => setPriceInput(event.target.value)}
              required
            />
            <Input
              label="Duração (minutos)"
              type="number"
              min={5}
              max={600}
              value={durationMinutes}
              onChange={(event) => setDurationMinutes(event.target.value)}
              required
            />
          </div>
          {editingService && (
            <p className="text-xs text-studio-muted">
              Alterar o preço ou nome padrão vale apenas para novos agendamentos
              (o histórico financeiro passado permanece preservado).
            </p>
          )}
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
            <Button type="submit" isLoading={saveServiceMutation.isPending}>
              {editingService ? "Salvar alterações" : "Salvar"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
