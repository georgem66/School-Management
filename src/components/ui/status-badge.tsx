import type { AnnouncementPriority, AssignmentState, AttendanceStatus, FeeStatus, Role } from "@/lib/backend/types";
import { ROLE_LABELS } from "@/lib/backend/types";
import { Badge } from "./badge";

export function RoleBadge({ role }: { role: Role }) {
  const tone = role === "admin" ? "ink" : role === "teacher" ? "brand" : role === "parent" ? "marigold" : "neutral";
  return <Badge tone={tone}>{ROLE_LABELS[role]}</Badge>;
}

export function AttendanceBadge({ status }: { status: AttendanceStatus }) {
  const map: Record<AttendanceStatus, { tone: "brand" | "terracotta" | "marigold"; label: string }> = {
    present: { tone: "brand", label: "Present" },
    absent: { tone: "terracotta", label: "Absent" },
    tardy: { tone: "marigold", label: "Tardy" },
  };
  const item = map[status];
  return <Badge tone={item.tone}>{item.label}</Badge>;
}

export function FeeStatusBadge({ status }: { status: FeeStatus | "overdue" }) {
  if (status === "paid") return <Badge tone="brand">Paid</Badge>;
  if (status === "overdue") return <Badge tone="terracotta">Overdue</Badge>;
  return <Badge tone="marigold">Pending</Badge>;
}

export function AssignmentBadge({ status }: { status: AssignmentState }) {
  return status === "overdue" ? <Badge tone="terracotta">Overdue</Badge> : <Badge tone="brand">Upcoming</Badge>;
}

export function PriorityBadge({ priority }: { priority: AnnouncementPriority }) {
  if (priority === "urgent") return <Badge tone="terracotta">Urgent</Badge>;
  if (priority === "high") return <Badge tone="marigold">High priority</Badge>;
  return <Badge tone="neutral">Normal</Badge>;
}

export function DemoBadge({ mode }: { mode: "demo" | "supabase" }) {
  if (mode === "demo") {
    return (
      <Badge tone="marigold" title="Demo Mode: data lives in a local seeded file and can be reset anytime.">
        Demo Mode
      </Badge>
    );
  }
  return <Badge tone="brand">Live · Supabase</Badge>;
}
