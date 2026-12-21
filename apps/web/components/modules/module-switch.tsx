"use client";

import { cn } from "@/lib/utils";

interface ModuleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /** Localized accessible name for the switch. */
  label: string;
  className?: string;
}

export function ModuleSwitch({ checked, onChange, disabled, label, className }: ModuleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "focus-ring inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-6 w-11 items-center rounded-pill border transition-colors duration-150 motion-reduce:transition-none",
          checked ? "border-transparent bg-spark-500" : "border-white/[0.08] bg-white/[0.06]",
        )}
      >
        <span
          className={cn(
            "h-5 w-5 rounded-pill bg-white transition-transform duration-150 motion-reduce:transition-none",
            checked ? "translate-x-[22px]" : "translate-x-[2px]",
          )}
        />
      </span>
    </button>
  );
}
