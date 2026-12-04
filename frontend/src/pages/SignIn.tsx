import { FlaskConical } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useAuth } from "../contexts/AuthContext";
import { useDocumentTitle } from "../hooks/use-document-title";
import { ApiRequestError } from "../services/api-client";

export function SignIn() {
  useDocumentTitle("Entrar");
  const { signIn, isDemoMode } = useAuth();
  const [email, setEmail] = useState(
    isDemoMode ? "dalila@studiouna.com" : "",
  );
  const [password, setPassword] = useState(isDemoMode ? "StudioUna123!" : "");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await signIn(email, password);
    } catch (error: unknown) {
      if (error instanceof ApiRequestError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Não foi possível entrar. Tente novamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      {isDemoMode && (
        <div className="space-y-2 rounded-2xl border border-studio-border bg-brand-accent-soft/80 p-3 text-xs text-studio-ink">
          <div className="flex items-start gap-2">
            <FlaskConical
              className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent"
              aria-hidden="true"
            />
            <span>
              <strong>Modo Preview:</strong> escolha uma das administradoras
              para testar o painel do Studio Una.
            </span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEmail("dalila@studiouna.com")}
              className="flex-1 rounded-lg border border-studio-border bg-white py-1.5 font-medium text-studio-ink hover:bg-rose-soft/60 cursor-pointer"
            >
              Dalila de Paula
            </button>
            <button
              type="button"
              onClick={() => setEmail("roberta@studiouna.com")}
              className="flex-1 rounded-lg border border-studio-border bg-white py-1.5 font-medium text-studio-ink hover:bg-rose-soft/60 cursor-pointer"
            >
              Roberta
            </button>
          </div>
        </div>
      )}

      <Input
        label="E-mail da administradora"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="dalila@studiouna.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />
      <Input
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="Digite sua senha"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
      />

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
        >
          {errorMessage}
        </div>
      )}

      <Button type="submit" isLoading={isSubmitting} className="w-full">
        Entrar no Studio Una
      </Button>
    </form>
  );
}
