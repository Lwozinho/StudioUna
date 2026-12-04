import type { ComponentProps } from "react";
import { useId } from "react";
import { classMerge } from "../../utils/class-merge";

type InputProps = ComponentProps<"input"> & {
  label?: string;
  error?: string;
};

export function Input({ label, error, className, id, ...rest }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? rest.name ?? generatedId;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold uppercase tracking-wide text-studio-muted"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={errorId}
        className={classMerge(
          "h-11 w-full rounded-xl border border-studio-border bg-white px-3.5 text-studio-ink placeholder:text-studio-muted/60 outline-none transition duration-200 hover:border-rose-primary/40 focus-visible:border-rose-primary focus-visible:ring-2 focus-visible:ring-rose-primary/25",
          error &&
            "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-200",
          className,
        )}
        {...rest}
      />
      {error && (
        <span id={errorId} role="alert" className="text-xs font-medium text-red-700">
          {error}
        </span>
      )}
    </div>
  );
}
