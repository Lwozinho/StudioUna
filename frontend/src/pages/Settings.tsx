import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cake, Check, KeyRound, Save } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { PageHeader } from "../components/layout/PageHeader";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { useAuth } from "../contexts/AuthContext";
import { useDocumentTitle } from "../hooks/use-document-title";
import { apiRequest, ApiRequestError } from "../services/api-client";
import type { AppSettings } from "../types/domain";

const REMINDER_VARIABLES = ["{cliente}", "{horario}", "{servicos}", "{studio}"];
const BIRTHDAY_VARIABLES = ["{cliente}", "{studio}"];

export function Settings() {
  useDocumentTitle("Ajustes");
  const { user, isDemoMode } = useAuth();
  const queryClient = useQueryClient();
  const [businessName, setBusinessName] = useState("");
  const [template, setTemplate] = useState("");
  const [birthdayTemplate, setBirthdayTemplate] = useState("");
  const [savedFeedback, setSavedFeedback] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const settingsQuery = useQuery({
    queryKey: ["settings"],
    queryFn: () => apiRequest<{ settings: AppSettings }>("/api/settings"),
  });

  useEffect(() => {
    if (settingsQuery.data?.settings) {
      setBusinessName(settingsQuery.data.settings.businessName);
      setTemplate(settingsQuery.data.settings.whatsappReminderTemplate);
      setBirthdayTemplate(
        settingsQuery.data.settings.whatsappBirthdayTemplate ?? "",
      );
    }
  }, [settingsQuery.data]);

  const updateMutation = useMutation({
    mutationFn: () =>
      apiRequest<{ settings: AppSettings }>("/api/settings", {
        method: "PATCH",
        body: {
          businessName,
          whatsappReminderTemplate: template,
          whatsappBirthdayTemplate: birthdayTemplate,
        },
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["settings"] }),
        queryClient.invalidateQueries({ queryKey: ["whatsapp-queue"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
      setSavedFeedback(true);
      setTimeout(() => setSavedFeedback(false), 3000);
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: () =>
      apiRequest<void>("/api/auth/password", {
        method: "PATCH",
        body: { currentPassword, newPassword },
      }),
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordError(null);
      setPasswordSuccess(true);
      setTimeout(() => setPasswordSuccess(false), 4000);
    },
    onError: (error: unknown) => {
      setPasswordError(
        error instanceof ApiRequestError
          ? error.message
          : "Não foi possível atualizar sua senha.",
      );
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    updateMutation.mutate();
  }

  function handlePasswordSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword.length < 8) {
      setPasswordError("A nova senha deve ter no mínimo 8 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("A confirmação da nova senha não confere.");
      return;
    }
    changePasswordMutation.mutate();
  }

  const studioLabel = businessName || "Studio Una";
  const previewMessage = template
    .replaceAll("{cliente}", "Mariana")
    .replaceAll("{horario}", "14:30")
    .replaceAll("{servicos}", "Alongamento em Gel, Nail Art")
    .replaceAll("{studio}", studioLabel);

  const birthdayPreview = birthdayTemplate
    .replaceAll("{cliente}", "Mariana")
    .replaceAll("{studio}", studioLabel);

  return (
    <div className="max-w-2xl space-y-5">
      <PageHeader
        title="Ajustes"
        subtitle="Personalize o nome do salão, mensagens do WhatsApp e segurança da sua conta"
      />

      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Nome do Salão"
            value={businessName}
            onChange={(event) => setBusinessName(event.target.value)}
            required
          />

          <div className="space-y-2">
            <label
              htmlFor="whatsappTemplate"
              className="text-xs font-semibold uppercase tracking-wide text-studio-muted"
            >
              Mensagem de lembrete do dia (WhatsApp)
            </label>
            <textarea
              id="whatsappTemplate"
              rows={3}
              value={template}
              onChange={(event) => setTemplate(event.target.value)}
              className="w-full rounded-xl border border-studio-border bg-white p-3.5 text-studio-ink outline-none focus-visible:border-rose-primary focus-visible:ring-2 focus-visible:ring-rose-primary/25"
              required
            />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-studio-muted">Variáveis:</span>
              {REMINDER_VARIABLES.map((variable) => (
                <button
                  key={variable}
                  type="button"
                  onClick={() => setTemplate((prev) => `${prev} ${variable}`)}
                  className="rounded-lg bg-rose-soft px-2 py-1 text-xs font-medium text-rose-primary transition hover:bg-rose-primary hover:text-white cursor-pointer"
                >
                  {variable}
                </button>
              ))}
            </div>
            <div className="rounded-xl bg-emerald-50/70 p-3">
              <p className="text-[11px] font-semibold uppercase text-emerald-800">
                Prévia do lembrete
              </p>
              <p className="mt-1 text-sm text-studio-ink">{previewMessage}</p>
            </div>
          </div>

          <div className="space-y-2 border-t border-studio-border pt-4">
            <label
              htmlFor="whatsappBirthdayTemplate"
              className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-studio-muted"
            >
              <Cake className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
              Mensagem de aniversário / mimo (WhatsApp)
            </label>
            <textarea
              id="whatsappBirthdayTemplate"
              rows={3}
              value={birthdayTemplate}
              onChange={(event) => setBirthdayTemplate(event.target.value)}
              className="w-full rounded-xl border border-studio-border bg-white p-3.5 text-studio-ink outline-none focus-visible:border-rose-primary focus-visible:ring-2 focus-visible:ring-rose-primary/25"
              required
            />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-studio-muted">Variáveis:</span>
              {BIRTHDAY_VARIABLES.map((variable) => (
                <button
                  key={variable}
                  type="button"
                  onClick={() =>
                    setBirthdayTemplate((prev) => `${prev} ${variable}`)
                  }
                  className="rounded-lg bg-rose-soft px-2 py-1 text-xs font-medium text-rose-primary transition hover:bg-rose-primary hover:text-white cursor-pointer"
                >
                  {variable}
                </button>
              ))}
            </div>
            <div className="rounded-xl bg-brand-accent-soft/70 p-3">
              <p className="text-[11px] font-semibold uppercase text-studio-muted">
                Prévia da mensagem de aniversário
              </p>
              <p className="mt-1 text-sm text-studio-ink">{birthdayPreview}</p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {savedFeedback && (
              <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700">
                <Check className="h-4 w-4" aria-hidden="true" />
                Salvo!
              </span>
            )}
            <Button type="submit" isLoading={updateMutation.isPending}>
              <Save className="h-4 w-4" aria-hidden="true" />
              Salvar alterações
            </Button>
          </div>
        </form>
      </Card>

      {!isDemoMode && (
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <KeyRound
              className="h-5 w-5 text-brand-accent"
              aria-hidden="true"
            />
            <div>
              <h2 className="font-display text-xl font-semibold text-studio-ink">
                Segurança da Conta
              </h2>
              <p className="text-xs text-studio-muted">
                Alterar senha de acesso para <strong>{user?.email}</strong>
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <Input
              label="Senha atual"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Nova senha (mín. 8 caracteres)"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
              />
              <Input
                label="Confirmar nova senha"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </div>

            {passwordError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700"
              >
                {passwordError}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-1">
              {passwordSuccess && (
                <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Senha atualizada!
                </span>
              )}
              <Button
                type="submit"
                variant="secondary"
                isLoading={changePasswordMutation.isPending}
              >
                Atualizar senha
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
