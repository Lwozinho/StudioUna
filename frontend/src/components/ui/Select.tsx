import type { ComponentProps } from "react";
import { useId } from "react";
import { classMerge } from "../../utils/class-merge";

type SelectProps = ComponentProps<"select"> & {
  label?: string;
  error?: string;
};

export function Select({
  label,
  error,
  className,
  id,
  children,
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? rest.name ?? generatedId;
  const errorId = error ? `${selectId}-error` : undefined;

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="text-xs font-semibold uppercase tracking-wide text-studio-muted"
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={errorId}
        className={classMerge(
          "h-11 w-full rounded-xl border border-studio-border bg-white px-3.5 text-studio-ink outline-none transition duration-200 hover:border-rose-primary/40 focus-visible:border-rose-primary focus-visible:ring-2 focus-visible:ring-rose-primary/25",
          error &&
            "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-200",
          className,
        )}
        {...rest}
      >
        {children}
      </select>
      {error && (
        <span id={errorId} role="alert" className="text-xs font-medium text-red-700">
          {error}
        </span>
      )}
    </div>
  );
}
