import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type Tone = "info" | "success" | "warning" | "error";

const TONES: Record<
  Tone,
  { className: string; icon: typeof Info }
> = {
  info: { className: "border-brand/25 bg-brand-mist text-brand-dark", icon: Info },
  success: { className: "border-brand/25 bg-brand-soft text-brand-dark", icon: CircleCheck },
  warning: { className: "border-marigold/40 bg-marigold-soft text-[#6f4c0d]", icon: TriangleAlert },
  error: { className: "border-terracotta/30 bg-terracotta-soft text-[#8f3a1d]", icon: CircleAlert },
};

export function Alert({
  tone = "info",
  title,
  children,
  className,
  ...props
}: ComponentProps<"div"> & { tone?: Tone; title?: string }) {
  const config = TONES[tone];
  const Icon = config.icon;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed", config.className, className)}
      {...props}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={cn(title && "mt-0.5 opacity-90")}>{children}</div> : null}
      </div>
    </div>
  );
}
