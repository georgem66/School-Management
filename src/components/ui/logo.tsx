import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-9 w-9", className)} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="var(--color-brand)" />
      <circle cx="20" cy="14.5" r="4.6" fill="var(--color-marigold)" />
      <path
        d="M9.5 24.5c3.6-1.8 7.1-1.8 10.5 0 3.4-1.8 6.9-1.8 10.5 0"
        fill="none"
        stroke="var(--color-paper)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M20 24.5v6.5"
        fill="none"
        stroke="var(--color-paper)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({
  href = "/",
  dark = false,
  compact = false,
  className,
}: {
  href?: string;
  dark?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-marigold",
        className
      )}
      aria-label="EduManage home"
    >
      <LogoMark className="h-9 w-9" />
      {compact ? null : (
        <span
          className={cn(
            "font-display text-[1.35rem] font-semibold leading-none tracking-tight",
            dark ? "text-paper" : "text-ink"
          )}
        >
          EduManage
        </span>
      )}
    </Link>
  );
}
