import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { getRepo } from "@/lib/backend";
import { requireSession } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();
  const repo = getRepo(session);
  const { messages: unreadMessages } = await repo.getUnreadCounts();

  return (
    <AppShell session={session} unreadMessages={unreadMessages}>
      {children}
    </AppShell>
  );
}
