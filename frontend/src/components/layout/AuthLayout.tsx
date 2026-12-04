import { Outlet } from "react-router";

export function AuthLayout() {
  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-studio-bg px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-rose-soft/90 blur-3xl"
      />
      <div className="relative w-full max-w-md rounded-3xl border border-studio-border bg-studio-surface p-6 shadow-soft-card md:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <img
            src="/logo-studio-una.png"
            alt="Studio Una — Beleza que aproxima"
            className="mb-3 h-32 w-32 rounded-2xl object-contain"
          />
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-studio-muted">
            Painel Administrativo
          </p>
        </div>
        <Outlet />
      </div>
    </main>
  );
}
