import type { AttendanceTrendPoint, FeeSummary } from "@/lib/backend/types";
import { formatCurrency, formatPercent, formatShortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/* ── Attendance trend (SVG column chart) ────────────────────── */

export function AttendanceTrendChart({
  points,
  height = 168,
}: {
  points: AttendanceTrendPoint[];
  height?: number;
}) {
  if (points.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-line-strong text-sm text-muted">
        No attendance has been recorded in the last 14 days.
      </div>
    );
  }
  const width = 520;
  const chartTop = 10;
  const chartBottom = height - 26;
  const chartHeight = chartBottom - chartTop;
  const slot = width / points.length;
  const barWidth = Math.max(8, Math.min(26, slot * 0.5));
  const summary = points
    .map((p) => `${formatShortDate(p.date + "T00:00:00Z")}: ${formatPercent(p.rate)} (${p.attended}/${p.total})`)
    .join("; ");

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Attendance rate over the last ${points.length} recorded days. ${summary}`}
      >
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line
            key={f}
            x1="0"
            x2={width}
            y1={chartBottom - chartHeight * f}
            y2={chartBottom - chartHeight * f}
            stroke="var(--color-line)"
            strokeWidth="1"
            strokeDasharray={f === 1 ? undefined : "3 5"}
          />
        ))}
        {points.map((point, index) => {
          const ratio = Math.max(0, Math.min(1, point.rate / 100));
          const barHeight = Math.max(3, ratio * chartHeight);
          const x = index * slot + (slot - barWidth) / 2;
          const y = chartBottom - barHeight;
          const fill =
            point.rate >= 90 ? "var(--color-brand)" : point.rate >= 75 ? "var(--color-marigold)" : "var(--color-terracotta)";
          const showLabel = points.length <= 8 || index % Math.ceil(points.length / 7) === 0;
          return (
            <g key={point.date}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={Math.min(5, barWidth / 2)}
                fill={fill}
                className="transition-opacity hover:opacity-80"
              >
                <title>{`${formatShortDate(point.date + "T00:00:00Z")}: ${formatPercent(point.rate)} attended (${point.attended}/${point.total})`}</title>
              </rect>
              {showLabel ? (
                <text
                  x={index * slot + slot / 2}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="600"
                  fill="var(--color-muted)"
                >
                  {formatShortDate(point.date + "T00:00:00Z").replace(" ", "\u00A0")}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-brand" /> 90% and above
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-marigold" /> 75–89%
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-terracotta" /> Below 75%
        </span>
      </div>
    </div>
  );
}

/* ── Attendance ring (SVG donut) ────────────────────────────── */

export function AttendanceRing({
  rate,
  size = 120,
  label = "attendance",
  className,
}: {
  rate: number;
  size?: number;
  label?: string;
  className?: string;
}) {
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, rate));
  const dash = (clamped / 100) * circumference;
  const color = clamped >= 90 ? "var(--color-brand)" : clamped >= 75 ? "var(--color-marigold)" : "var(--color-terracotta)";
  return (
    <div className={cn("relative inline-flex items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${formatPercent(clamped)} ${label}`}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-semibold leading-none text-ink">{formatPercent(clamped)}</span>
        <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{label}</span>
      </span>
    </div>
  );
}

/* ── Fee split bar (collected / pending / overdue) ──────────── */

export function FeeSplitBar({ summary, currency }: { summary: FeeSummary; currency: string }) {
  const total = summary.total || 0;
  const pct = (value: number) => (total > 0 ? Math.max(0, (value / total) * 100) : 0);
  const segments = [
    { key: "collected", label: "Collected", value: summary.collected, count: summary.counts.paid, bar: "bg-brand", dot: "bg-brand" },
    { key: "pending", label: "Pending", value: summary.pending, count: summary.counts.pending, bar: "bg-marigold", dot: "bg-marigold" },
    { key: "overdue", label: "Overdue", value: summary.overdue, count: summary.counts.overdue, bar: "bg-terracotta", dot: "bg-terracotta" },
  ];
  return (
    <div>
      <div
        className="flex h-3 w-full overflow-hidden rounded-full bg-mist"
        role="img"
        aria-label={`Fees: ${formatCurrency(summary.collected, currency)} collected, ${formatCurrency(summary.pending, currency)} pending, ${formatCurrency(summary.overdue, currency)} overdue, out of ${formatCurrency(total, currency)} billed.`}
      >
        {total > 0
          ? segments.map((segment) =>
              segment.value > 0 ? (
                <span key={segment.key} className={segment.bar} style={{ width: `${pct(segment.value)}%` }} />
              ) : null
            )
          : null}
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {segments.map((segment) => (
          <div key={segment.key} className="rounded-xl bg-paper/70 px-3.5 py-3">
            <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
              <span className={cn("h-2 w-2 rounded-full", segment.dot)} />
              {segment.label}
            </dt>
            <dd className="mt-1 font-display text-lg font-semibold leading-none text-ink">
              {formatCurrency(segment.value, currency)}
            </dd>
            <dd className="mt-1 text-xs text-muted">
              {segment.count} {segment.count === 1 ? "fee" : "fees"}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ── Horizontal distribution bars ───────────────────────────── */

export function DistributionBars({
  items,
  unit = "",
  emptyLabel = "Nothing to show yet.",
  color = "var(--color-brand)",
}: {
  items: { label: string; count: number }[];
  unit?: string;
  emptyLabel?: string;
  color?: string;
}) {
  if (items.length === 0) {
    return <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">{emptyLabel}</p>;
  }
  const max = Math.max(...items.map((i) => i.count), 1);
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.label} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate font-medium text-ink-soft" title={item.label}>
            {item.label}
          </span>
          <span className="h-2 overflow-hidden rounded-full bg-mist" aria-hidden="true">
            <span
              className="block h-full rounded-full"
              style={{ width: `${Math.max(4, (item.count / max) * 100)}%`, backgroundColor: color }}
            />
          </span>
          <span className="w-14 text-right text-[13px] font-semibold tabular-nums text-ink">
            {item.count}
            {unit ? <span className="font-normal text-muted"> {unit}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
