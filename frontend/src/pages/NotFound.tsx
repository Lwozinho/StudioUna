import { ArrowLeft, CalendarDays, Compass } from "lucide-react";
import { Link } from "react-router";
import { Card } from "../components/ui/Card";
import { useDocumentTitle } from "../hooks/use-document-title";

export function NotFound() {
  useDocumentTitle("Página não encontrada");

  return (
    <div className="flex min-h-[65vh] items-center justify-center">
      <Card className="w-full max-w-md py-10 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-soft text-rose-primary">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest text-rose-primary">
          Erro 404
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold text-studio-ink">
          Página não encontrada
        </h1>
        <p className="mt-2 text-sm text-studio-muted">
          O endereço que você tentou acessar não existe ou foi movido dentro do
          painel.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-rose-primary px-5 text-sm font-medium text-white shadow-sm transition duration-200 hover:bg-rose-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary focus-visible:ring-offset-2"
          >
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            Voltar para a Agenda
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-studio-border bg-studio-surface px-4 text-sm font-medium text-studio-ink transition duration-200 hover:bg-rose-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Ir ao Resumo
          </Link>
        </div>
      </Card>
    </div>
  );
}
