import type { Metadata } from "next";
import { MessagesPanel } from "@/components/features/messages/messages-panel";
import { PageHeader } from "@/components/ui/page-header";
import { getRepo } from "@/lib/backend";
import { requireSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Messages" };

const COPY = {
  admin: "Direct messages with staff, students and families, plus announcements for the whole school.",
  teacher: "Message colleagues, students and parents, and post announcements to your audiences.",
  student: "Messages from your teachers and school office, plus announcements for students.",
  parent: "Messages from teachers and the school office, plus announcements for families.",
} as const;

export default async function MessagesPage() {
  const session = await requireSession();
  const repo = getRepo(session);

  const [contacts, inbox, sent, announcements] = await Promise.all([
    repo.getContacts(),
    repo.getMessages("inbox"),
    repo.getMessages("sent"),
    repo.getAnnouncements(),
  ]);

  return (
    <div>
      <PageHeader eyebrow="Communication" title="Messages" description={COPY[session.role]} />
      <MessagesPanel
        role={session.role}
        userId={session.id}
        contacts={contacts}
        inbox={inbox}
        sent={sent}
        announcements={announcements}
      />
    </div>
  );
}
