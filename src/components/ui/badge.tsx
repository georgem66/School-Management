import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em]",
  {
    variants: {
      tone: {
        neutral: "bg-mist text-ink-soft",
        brand: "bg-brand-soft text-brand-dark",
        marigold: "bg-marigold-soft text-[#7a5410]",
        terracotta: "bg-terracotta-soft text-[#8f3a1d]",
        ink: "bg-ink text-paper",
        outline: "border border-line-strong text-muted",
        sage: "bg-sage text-ink-soft",
      },
    },
    defaultVariants: { tone: "neutral" },
  }
);

export interface BadgeProps extends ComponentProps<"span">, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
