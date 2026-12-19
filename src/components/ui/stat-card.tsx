import type { ComponentType, ReactNode } from "react";
import { cn } from "@/lib/utils";

const ACCENTS = {
  brand: "bg-brand-soft text-brand-dark",
  marigold: "bg-marigold-soft text-[#7a5410]",
  terracotta: "bg-terracotta-soft text-[#8f3a1d]",
  ink: "bg-ink text-paper",
  sage: "bg-sage text-ink-soft",
} as const;

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "brand",
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ComponentType<{ className?: string }>;
  accent?: keyof typeof ACCENTS;
  className?: string;
}) {
  return (
    <div className={cn("surface flex flex-col gap-3 p-5", className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
        {Icon ? (
          <span className={cn("inline-flex h-9 w-9 items-center justify-center rounded-xl", ACCENTS[accent])}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <p className="font-display text-[2rem] font-semibold leading-none tracking-tight text-ink">{value}</p>
      {hint ? <p className="text-[13px] leading-snug text-muted">{hint}</p> : null}
    </div>
  );
}
