import type { ReactNode } from "react";
import { classMerge } from "../../utils/class-merge";

interface CardProps {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}

export function Card({ children, className, interactive = false }: CardProps) {
  return (
    <div
      className={classMerge(
        "rounded-2xl border border-studio-border/90 bg-studio-surface p-4 md:p-5 shadow-soft-card",
        interactive &&
          "transition duration-200 hover:-translate-y-0.5 hover:border-rose-primary/45 hover:shadow-md",
        className,
      )}
    >
      {children}
    </div>
  );
}
