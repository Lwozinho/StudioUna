import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";
import { classMerge } from "../../utils/class-merge";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "whatsapp";
type ButtonSize = "sm" | "md" | "icon";

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-rose-primary text-white hover:bg-rose-primary-hover shadow-sm shadow-rose-primary/20",
  secondary:
    "bg-studio-surface text-studio-ink border border-studio-border hover:border-rose-primary/40 hover:bg-rose-soft/50",
  ghost:
    "bg-transparent text-studio-muted hover:bg-rose-soft/60 hover:text-studio-ink",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-xs",
  whatsapp:
    "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-600/20",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-10 px-3.5 text-sm",
  md: "min-h-11 px-4 text-sm font-medium",
  icon: "min-h-11 min-w-11 p-0",
};

export function Button({
  children,
  className,
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={classMerge(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-primary focus-visible:ring-offset-2",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        isLoading && "cursor-progress",
        className,
      )}
      {...rest}
    >
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {isLoading ? "Carregando..." : children}
    </button>
  );
}
