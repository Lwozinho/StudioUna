import type { ReactNode } from "react";
import { classMerge } from "../../utils/class-merge";

type BadgeTone =
  | "neutral"
  | "rose"
  | "lavender"
  | "green"
  | "amber"
  | "red"
  | "blue";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-stone-100 text-stone-700",
  rose: "bg-rose-soft text-rose-primary",
  lavender: "bg-lavender-soft text-violet-800",
  green: "bg-emerald-50 text-emerald-800",
  amber: "bg-amber-50 text-amber-900",
  red: "bg-red-50 text-red-700",
  blue: "bg-sky-50 text-sky-800",
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

export function Badge({ children, tone = "neutral", className }: BadgeProps) {
  return (
    <span
      className={classMerge(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
