import { Cake } from "lucide-react";
import type {
  AppointmentItem,
  ClientSummary,
  ProfessionalItem,
} from "../../types/domain";
import { classMerge } from "../../utils/class-merge";
import { formatTime, getTodayIso } from "../../utils/format-date";

const WEEKDAY_HEADERS = ["D", "S", "T", "Q", "Q", "S", "S"];

const PROFESSIONAL_PILL_STYLES = [
  "bg-[#D99B8C]/90 text-[#2E140E] hover:bg-[#D08978]", // Terracota rose (Dalila)
  "bg-[#7EB093]/90 text-[#112A1D] hover:bg-[#6EA385]", // Verde salvia (Roberta)
  "bg-[#D8B46C]/90 text-[#2C2008] hover:bg-[#CCA458]", // Dourado areia (Ana)
  "bg-[#B699C9]/90 text-[#231433] hover:bg-[#A686BC]", // Lavanda suave (Larissa)
  "bg-[#8CAFC9]/90 text-[#102230] hover:bg-[#7A9FBC]", // Azul ardosia
  "bg-[#C4A484]/90 text-[#281A0E] hover:bg-[#B69370]", // Caramelo
];

const PROFESSIONAL_DOT_STYLES = [
  "bg-[#D99B8C]",
  "bg-[#7EB093]",
  "bg-[#D8B46C]",
  "bg-[#B699C9]",
  "bg-[#8CAFC9]",
  "bg-[#C4A484]",
];

interface CalendarDayCell {
  dateIso: string;
  dayNumber: number;
  monthNumber: number;
  isCurrentMonth: boolean;
}

interface MonthlyCalendarGridProps {
  yearMonth: string; 
  appointments: AppointmentItem[];
  professionals: ProfessionalItem[];
  clients: ClientSummary[];
  onSelectAppointment: (appointment: AppointmentItem) => void;
  onOpenDayList: (dateIso: string) => void;
  onSelectBirthdayClient?: (client: ClientSummary) => void;
}

function getBrazilDateKey(isoString: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(isoString));
}

function buildCalendarCells(yearMonth: string): CalendarDayCell[] {
  const [yearStr, monthStr] = yearMonth.split("-");
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;

  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0));

  const startOffset = firstDay.getUTCDay(); 
  const totalDaysInMonth = lastDay.getUTCDate();
  const totalCells = Math.ceil((startOffset + totalDaysInMonth) / 7) * 7;

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const date = new Date(Date.UTC(year, monthIndex, 1 - startOffset + i));
    const y = date.getUTCFullYear();
    const m = date.getUTCMonth() + 1;
    const d = date.getUTCDate();
    cells.push({
      dateIso: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      dayNumber: d,
      monthNumber: m,
      isCurrentMonth: date.getUTCMonth() === monthIndex,
    });
  }

  return cells;
}

export function MonthlyCalendarGrid({
  yearMonth,
  appointments,
  professionals,
  clients,
  onSelectAppointment,
  onOpenDayList,
  onSelectBirthdayClient,
}: MonthlyCalendarGridProps) {
  const todayIso = getTodayIso();
  const cells = buildCalendarCells(yearMonth);

  const profColorIndexMap = new Map<string, number>();
  professionals.forEach((prof, index) => {
    profColorIndexMap.set(prof.id, index % PROFESSIONAL_PILL_STYLES.length);
  });

  const appointmentsByDate = new Map<string, AppointmentItem[]>();
  for (const apt of appointments) {
    const key = getBrazilDateKey(apt.startsAt);
    const list = appointmentsByDate.get(key) ?? [];
    list.push(apt);
    appointmentsByDate.set(key, list);
  }

  const birthdaysByMonthDay = new Map<string, ClientSummary[]>();
  for (const client of clients) {
    if (!client.birthDay || !client.birthMonth) continue;
    const key = `${String(client.birthMonth).padStart(2, "0")}-${String(client.birthDay).padStart(2, "0")}`;
    const list = birthdaysByMonthDay.get(key) ?? [];
    list.push(client);
    birthdaysByMonthDay.set(key, list);
  }

  function getAppointmentPillClass(apt: AppointmentItem): string {
    if (apt.status === "CANCELLED" || apt.status === "NO_SHOW") {
      return "bg-stone-200/90 text-stone-600 line-through hover:bg-stone-300";
    }
    const primaryProfId = apt.services[0]?.professionalId;
    const colorIdx = primaryProfId
      ? (profColorIndexMap.get(primaryProfId) ?? 0)
      : 0;
    return (
      PROFESSIONAL_PILL_STYLES[colorIdx] ??
      "bg-rose-soft text-studio-ink hover:bg-rose-soft/80"
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 text-xs text-studio-muted">
        {professionals.map((prof, index) => (
          <span key={prof.id} className="inline-flex items-center gap-1.5">
            <span
              className={classMerge(
                "h-2.5 w-2.5 rounded-full",
                PROFESSIONAL_DOT_STYLES[index % PROFESSIONAL_DOT_STYLES.length],
              )}
            />
            <span className="font-medium text-studio-ink">{prof.name}</span>
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-700" />
          <span className="font-medium text-studio-ink">Aniversário</span>
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-studio-border bg-studio-surface shadow-soft-card">
        <div className="grid grid-cols-7 border-b border-studio-border bg-studio-bg/90">
          {WEEKDAY_HEADERS.map((letter, index) => (
            <div
              key={`${letter}-${index}`}
              className="py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-studio-muted"
            >
              {letter}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 divide-x divide-y divide-studio-border/80">
          {cells.map((cell) => {
            const isToday = cell.dateIso === todayIso;
            const dayAppointments = appointmentsByDate.get(cell.dateIso) ?? [];
            const monthDayKey = cell.dateIso.slice(5, 10);
            const dayBirthdays = birthdaysByMonthDay.get(monthDayKey) ?? [];

            const maxVisibleAppointments = 4;
            const visibleAppointments = dayAppointments.slice(
              0,
              maxVisibleAppointments,
            );
            const overflowCount =
              dayAppointments.length - visibleAppointments.length;

            return (
              <div
                key={cell.dateIso}
                className={classMerge(
                  "flex min-h-[104px] flex-col p-1 transition sm:min-h-[126px] sm:p-1.5",
                  !cell.isCurrentMonth && "bg-studio-bg/55 opacity-60",
                  isToday && "bg-rose-soft/30",
                )}
              >
                <div className="mb-1 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => onOpenDayList(cell.dateIso)}
                    title={`Abrir lista do dia ${cell.dayNumber}`}
                    className={classMerge(
                      "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition cursor-pointer",
                      isToday
                        ? "bg-rose-primary text-white shadow-2xs"
                        : "text-studio-ink hover:bg-rose-soft",
                    )}
                  >
                    {cell.dayNumber}
                  </button>
                </div>

                <div className="flex flex-1 flex-col gap-0.5 overflow-hidden">
                  {dayBirthdays.map((client) => (
                    <button
                      key={`bday-${client.id}`}
                      type="button"
                      onClick={() =>
                        onSelectBirthdayClient
                          ? onSelectBirthdayClient(client)
                          : onOpenDayList(cell.dateIso)
                      }
                      title={`Aniversário de ${client.name}`}
                      className="flex w-full items-center gap-0.5 truncate rounded px-1 py-0.5 text-left text-[10px] font-semibold leading-tight bg-rose-700/90 text-white transition hover:bg-rose-800 cursor-pointer sm:px-1.5 sm:text-[11px]"
                    >
                      <Cake
                        className="hidden h-2.5 w-2.5 shrink-0 sm:inline"
                        aria-hidden="true"
                      />
                      <span className="truncate">
                        Aniv. {client.name.split(" ")[0]}
                      </span>
                    </button>
                  ))}

                  {visibleAppointments.map((apt) => {
                    const firstName =
                      apt.client.name.trim().split(/\s+/)[0] ?? apt.client.name;
                    const primaryService =
                      apt.services[0]?.serviceNameSnapshot ?? "";
                    const shortLabel = primaryService
                      ? `${firstName} • ${primaryService}`
                      : firstName;

                    return (
                      <button
                        key={apt.id}
                        type="button"
                        onClick={() => onSelectAppointment(apt)}
                        title={`${formatTime(apt.startsAt)} — ${apt.client.name} (${primaryService})`}
                        className={classMerge(
                          "w-full truncate rounded px-1 py-0.5 text-left text-[10px] font-medium leading-tight transition cursor-pointer sm:px-1.5 sm:text-[11px]",
                          getAppointmentPillClass(apt),
                        )}
                      >
                        <span className="hidden font-semibold tabular-nums sm:inline">
                          {formatTime(apt.startsAt)}{" "}
                        </span>
                        {shortLabel}
                      </button>
                    );
                  })}

                  {overflowCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenDayList(cell.dateIso)}
                      className="w-full rounded px-1 py-0.5 text-left text-[10px] font-bold text-studio-muted transition hover:bg-rose-soft hover:text-studio-ink cursor-pointer"
                    >
                      +{overflowCount} mais
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
