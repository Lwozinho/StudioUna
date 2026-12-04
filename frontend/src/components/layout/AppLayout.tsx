import {
  CalendarDays,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Settings,
  Sparkles,
  Users,
  UsersRound,
  Wallet,
} from "lucide-react";
import { NavLink, Outlet } from "react-router";
import { useAuth } from "../../contexts/AuthContext";
import { classMerge } from "../../utils/class-merge";
import { Badge } from "../ui/Badge";

const NAV_ITEMS = [
  { to: "/", label: "Agenda", icon: CalendarDays, end: true },
  { to: "/clients", label: "Clientes", icon: Users },
  { to: "/team", label: "Equipe", icon: UsersRound },
  { to: "/finance", label: "Financeiro", icon: Wallet },
  { to: "/dashboard", label: "Resumo", icon: LayoutDashboard },
  { to: "/services", label: "Serviços", icon: Sparkles },
  { to: "/settings", label: "Ajustes", icon: Settings },
];

const MOBILE_TAB_ITEMS = NAV_ITEMS.slice(0, 5);

export function AppLayout() {
  const { user, isDemoMode, signOut } = useAuth();

  return (
    <div className="min-h-dvh bg-studio-bg md:flex">
      <aside className="hidden border-r border-studio-border bg-studio-surface md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col">
        <div className="flex items-center gap-3 border-b border-studio-border px-5 py-4">
          <img
            src="/logo-mark.png"
            alt="Monograma Studio Una"
            className="h-11 w-11 shrink-0 rounded-xl border border-studio-border/80 bg-studio-bg object-contain p-0.5 shadow-2xs"
          />
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-semibold tracking-wider text-studio-ink">
              STUDIO UNA
            </p>
            <p className="truncate text-xs text-studio-muted">
              {user?.name ?? "Administração"}
            </p>
          </div>
        </div>

        <nav aria-label="Navegação principal" className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                classMerge(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary",
                  isActive
                    ? "bg-rose-soft text-rose-primary shadow-2xs"
                    : "text-studio-muted hover:bg-rose-soft/55 hover:text-studio-ink",
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="space-y-2 border-t border-studio-border p-3">
          {isDemoMode && (
            <div className="flex items-center gap-2 rounded-xl bg-brand-accent-soft px-3 py-2 text-xs font-medium text-studio-ink">
              <FlaskConical
                className="h-4 w-4 shrink-0 text-brand-accent"
                aria-hidden="true"
              />
              <span>Modo Preview ativo</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-studio-muted transition duration-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-studio-border bg-studio-surface/95 px-4 py-2.5 backdrop-blur-sm md:hidden">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo-mark.png"
            alt="Monograma Studio Una"
            className="h-8 w-8 rounded-lg border border-studio-border/80 bg-studio-bg object-contain p-0.5"
          />
          <span className="font-display text-lg font-semibold tracking-wider text-studio-ink">
            STUDIO UNA
          </span>
          {isDemoMode && <Badge tone="lavender">Preview</Badge>}
        </div>
        <div className="flex items-center gap-0.5">
          <NavLink
            to="/services"
            aria-label="Serviços"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-studio-muted transition hover:bg-rose-soft/60 hover:text-studio-ink"
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </NavLink>
          <NavLink
            to="/settings"
            aria-label="Ajustes"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-studio-muted transition hover:bg-rose-soft/60 hover:text-studio-ink"
          >
            <Settings className="h-5 w-5" aria-hidden="true" />
          </NavLink>
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Sair"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-studio-muted transition hover:bg-red-50 hover:text-red-700 cursor-pointer"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="flex-1 pb-24 md:pb-8 md:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-5 md:px-8 md:py-7">
          {isDemoMode && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-studio-border bg-brand-accent-soft/80 px-4 py-2.5 text-xs text-studio-ink">
              <div className="flex items-center gap-2">
                <FlaskConical
                  className="h-4 w-4 shrink-0 text-brand-accent"
                  aria-hidden="true"
                />
                <span>
                  <strong>Studio Una — Modo Preview:</strong> dados ilustrativos
                  em memória (Dalila de Paula, Roberta e equipe).
                </span>
              </div>
              <Badge tone="rose">Preview</Badge>
            </div>
          )}
          <Outlet />
        </div>
      </main>

      <nav
        aria-label="Navegação inferior"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-studio-border bg-studio-surface/95 pt-1.5 backdrop-blur-sm safe-bottom md:hidden"
      >
        {MOBILE_TAB_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              classMerge(
                "flex min-h-11 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary",
                isActive ? "text-rose-primary" : "text-studio-muted",
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={classMerge(
                    "flex h-7 w-11 items-center justify-center rounded-full transition duration-200",
                    isActive && "bg-rose-soft",
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
