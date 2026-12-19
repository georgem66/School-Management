import { cn } from "@/lib/utils";
import { initials, fullName } from "@/lib/format";

const TONES = [
  "bg-brand-soft text-brand-dark",
  "bg-marigold-soft text-[#7a5410]",
  "bg-terracotta-soft text-[#8f3a1d]",
  "bg-lilac text-[#4e4370]",
  "bg-sage text-ink-soft",
  "bg-mist text-ink-soft",
];

function toneFor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return TONES[hash % TONES.length];
}

const SIZES = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-10 w-10 text-xs",
  lg: "h-16 w-16 text-lg",
} as const;

export function Avatar({
  firstName,
  lastName,
  size = "md",
  seed,
  className,
}: {
  firstName: string;
  lastName?: string;
  size?: keyof typeof SIZES;
  seed?: string;
  className?: string;
}) {
  const label = fullName(firstName, lastName ?? "");
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-wide",
        SIZES[size],
        toneFor(seed ?? label),
        className
      )}
    >
      {initials(firstName, lastName ?? "")}
    </span>
  );
}
