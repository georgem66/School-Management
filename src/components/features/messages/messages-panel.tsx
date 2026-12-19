"use client";

import {
  Bell,
  ChevronLeft,
  Inbox,
  Mail,
  MailOpen,
  Megaphone,
  Pin,
  Plus,
  Reply,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogActions, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox, Field, FormError, Input, Select, Textarea } from "@/components/ui/form";
import { PriorityBadge, RoleBadge } from "@/components/ui/status-badge";
import { useActionSubmit } from "@/components/ui/use-action";
import {
  createAnnouncementAction,
  deleteAnnouncementAction,
  markMessageReadAction,
  sendMessageAction,
} from "@/lib/actions/messages";
import type { AnnouncementView, Contact, MessageView, Role } from "@/lib/backend/types";
import { ROLE_LABELS, ROLES } from "@/lib/backend/types";
import { formatDateTime, previewBody } from "@/lib/format";
import { cn } from "@/lib/utils";

type Tab = "inbox" | "sent" | "announcements";
type ComposeDefaults = { recipientId?: string; subject?: string };

function ComposeForm({
  contacts,
  defaults,
  onDone,
  onSent,
}: {
  contacts: Contact[];
  defaults?: ComposeDefaults;
  onDone: () => void;
  onSent: () => void;
}) {
  const { pending, error, submit } = useActionSubmit(sendMessageAction, {
    close: onDone,
    onSuccess: onSent,
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="To" htmlFor="message-recipient" required>
        <Select id="message-recipient" name="recipientId" defaultValue={defaults?.recipientId ?? ""} required>
          <option value="" disabled>
            Choose a recipient…
          </option>
          {contacts.map((contact) => (
            <option key={contact.id} value={contact.id}>
              {contact.name} · {ROLE_LABELS[contact.role]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Subject" htmlFor="message-subject" required>
        <Input id="message-subject" name="subject" defaultValue={defaults?.subject ?? ""} required maxLength={140} />
      </Field>
      <Field label="Message" htmlFor="message-body" required>
        <Textarea id="message-body" name="body" rows={5} required maxLength={4000} />
      </Field>
      {error ? <FormError message={error} /> : null}
      <DialogActions>
        <Button variant="secondary" onClick={onDone} disabled={pending}>
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-cream/40 border-t-cream" aria-hidden="true" />
          ) : (
            <Send className="h-4 w-4" aria-hidden="true" />
          )}
          {pending ? "Sending…" : "Send message"}
        </Button>
      </DialogActions>
    </form>
  );
}

function MessageDialogContent({
  contacts,
  defaults,
  onDone,
  onSent,
  formKey,
}: {
  contacts: Contact[];
  defaults?: ComposeDefaults;
  onDone: () => void;
  onSent: () => void;
  formKey: string;
}) {
  if (contacts.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
        No contacts are available for your role yet.
      </p>
    );
  }
  return <ComposeForm key={formKey} contacts={contacts} defaults={defaults} onDone={onDone} onSent={onSent} />;
}

function NewMessageDialog({
  contacts,
  onSent,
  trigger,
}: {
  contacts: Contact[];
  onSent: () => void;
  trigger?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Compose
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        title="New message"
        description="Messages stay inside your school workspace. Recipients see them in their inbox."
        size="lg"
      >
        <MessageDialogContent
          contacts={contacts}
          formKey={`new-${open ? "open" : "closed"}`}
          onDone={() => setOpen(false)}
          onSent={() => {
            setOpen(false);
            onSent();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function CreateAnnouncementForm({ role, onDone }: { role: Role; onDone: () => void }) {
  const { pending, error, submit } = useActionSubmit(createAnnouncementAction, { close: onDone });
  const audienceRoles: Role[] = role === "admin" ? [...ROLES] : ["student", "parent"];

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(new FormData(event.currentTarget));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Title" htmlFor="announcement-title" required>
        <Input id="announcement-title" name="title" required maxLength={140} placeholder="e.g. Sports day moved to Friday" />
      </Field>
      <Field label="Announcement" htmlFor="announcement-body" required>
        <Textarea
          id="announcement-body"
          name="body"
          rows={5}
          required
          maxLength={5000}
          placeholder="Write the details families and students need to know."
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Priority" htmlFor="announcement-priority">
          <Select id="announcement-priority" name="priority" defaultValue="normal">
            <option value="normal">Normal</option>
            <option value="high">High priority</option>
            <option value="urgent">Urgent</option>
          </Select>
        </Field>
        <fieldset>
          <legend className="field-label">Audience</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2 pt-2">
            {audienceRoles.map((r) => (
              <label key={r} className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-soft">
                <Checkbox name="audience" value={r} defaultChecked={r === "student" || r === "parent"} />
                {r === "parent" ? "Parents" : r === "student" ? "Students" : r === "teacher" ? "Teachers" : "Administrators"}
              </label>
            ))}
          </div>
          {role === "teacher" ? (
            <p className="field-hint">Teachers can post announcements to students and parents.</p>
          ) : null}
        </fieldset>
      </div>
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-paper/60 px-3.5 py-2.5 text-sm font-medium text-ink-soft">
        <Checkbox name="pinned" value="true" />
        <Pin className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
        Pin to the top of the announcements board
      </label>
      {error ? <FormError message={error} /> : null}
      <DialogActions>
        <Button variant="secondary" onClick={onDone} disabled={pending}>
          <X className="h-4 w-4" aria-hidden="true" />
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-cream/40 border-t-cream" aria-hidden="true" />
          ) : (
            <Megaphone className="h-4 w-4" aria-hidden="true" />
          )}
          {pending ? "Posting…" : "Post announcement"}
        </Button>
      </DialogActions>
    </form>
  );
}

function AnnouncementComposerButton({ role }: { role: Role }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" aria-hidden="true" />
          New announcement
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Post an announcement"
        description="Announcements appear on the board for the audiences you choose."
        size="lg"
      >
        <CreateAnnouncementForm key={open ? "open" : "closed"} role={role} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function DeleteAnnouncementButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  return (
    <ConfirmDialog
      trigger={
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-terracotta hover:bg-terracotta-soft hover:text-[#8f3a1d]"
          aria-label={`Delete announcement ${title}`}
          title="Delete announcement"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      }
      title={`Delete “${title}”?`}
      description="This removes the announcement from everyone's board. This cannot be undone."
      confirmLabel="Delete announcement"
      onConfirm={async () => {
        const result = await deleteAnnouncementAction(id);
        if (result.ok) router.refresh();
        return result.ok ? { ok: true, message: result.message } : { ok: false, error: result.error };
      }}
    />
  );
}

export function MessagesPanel({
  role,
  userId,
  contacts,
  inbox,
  sent,
  announcements,
}: {
  role: Role;
  userId: string;
  contacts: Contact[];
  inbox: MessageView[];
  sent: MessageView[];
  announcements: AnnouncementView[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("inbox");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [locallyRead, setLocallyRead] = useState<Set<string>>(() => new Set());
  const [replyingTo, setReplyingTo] = useState<MessageView | null>(null);

  const isStaff = role === "admin" || role === "teacher";
  const activeList = tab === "inbox" ? inbox : tab === "sent" ? sent : [];
  const selected = activeList.find((m) => m.id === selectedId) ?? null;

  const unreadCount = useMemo(
    () => inbox.filter((m) => !m.readAt && !locallyRead.has(m.id)).length,
    [inbox, locallyRead]
  );

  function switchTab(next: Tab) {
    setTab(next);
    setSelectedId(null);
  }

  function openMessage(message: MessageView) {
    setSelectedId(message.id);
    if (tab === "inbox" && !message.readAt && !locallyRead.has(message.id)) {
      setLocallyRead((current) => {
        const next = new Set(current);
        next.add(message.id);
        return next;
      });
      void markMessageReadAction(message.id).then(() => router.refresh());
    }
  }

  const tabs: { key: Tab; label: string; icon: typeof Inbox; count?: number; highlight?: number }[] = [
    { key: "inbox", label: "Inbox", icon: Inbox, count: inbox.length, highlight: unreadCount },
    { key: "sent", label: "Sent", icon: Send, count: sent.length },
    { key: "announcements", label: "Announcements", icon: Megaphone, count: announcements.length },
  ];

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Message views"
          className="inline-flex flex-wrap gap-1 rounded-2xl border border-line bg-cream p-1.5"
        >
          {tabs.map((item) => {
            const active = tab === item.key;
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                id={`tab-${item.key}`}
                aria-selected={active}
                aria-controls={`panel-${item.key}`}
                onClick={() => switchTab(item.key)}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:px-4",
                  active
                    ? "bg-brand text-cream shadow-[0_8px_18px_-12px_rgb(21_94_82/0.9)]"
                    : "text-ink-soft hover:bg-paper-deep hover:text-ink"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
                {item.highlight ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10.5px] font-bold leading-none",
                      active ? "bg-marigold text-ink" : "bg-terracotta text-white"
                    )}
                  >
                    {item.highlight} new
                  </span>
                ) : item.count !== undefined ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10.5px] font-bold leading-none",
                      active ? "bg-cream/20 text-cream" : "bg-paper-deep text-muted"
                    )}
                  >
                    {item.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {tab === "announcements" ? (
            isStaff ? <AnnouncementComposerButton role={role} /> : null
          ) : (
            <NewMessageDialog
              contacts={contacts}
              onSent={() => {
                setTab("sent");
                setSelectedId(null);
              }}
            />
          )}
        </div>
      </div>

      {tab === "announcements" ? (
        <div id="panel-announcements" role="tabpanel" aria-labelledby="tab-announcements">
          {announcements.length === 0 ? (
            <div className="table-shell">
              <div className="flex flex-col items-center px-6 py-12 text-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
                  <Megaphone className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-display text-xl font-semibold text-ink">No announcements yet</h2>
                <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
                  {isStaff
                    ? "Post a notice for students, parents, teachers or the whole school. It will appear on the board for the audiences you choose."
                    : "School notices and updates from staff will appear here."}
                </p>
              </div>
            </div>
          ) : (
            <ul className="space-y-3">
              {announcements.map((announcement) => {
                const canDelete = role === "admin" || announcement.authorId === userId;
                return (
                  <li key={announcement.id} className="surface p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {announcement.pinned ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-marigold-soft px-2.5 py-1 text-[11px] font-bold text-[#7a5410]">
                              <Pin className="h-3 w-3" aria-hidden="true" />
                              Pinned
                            </span>
                          ) : null}
                          <PriorityBadge priority={announcement.priority} />
                        </div>
                        <h2 className="mt-2 font-display text-xl font-semibold leading-snug tracking-tight text-ink">
                          {announcement.title}
                        </h2>
                      </div>
                      {canDelete ? <DeleteAnnouncementButton id={announcement.id} title={announcement.title} /> : null}
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{announcement.body}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-3 text-xs text-muted">
                      <span className="font-semibold text-ink-soft">
                        {announcement.authorName} · {formatDateTime(announcement.createdAt)}
                      </span>
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="sr-only">Audience:</span>
                        {announcement.audience.map((a) => (
                          <Badge key={a} tone="outline">
                            {a === "parent"
                              ? "Parents"
                              : a === "student"
                                ? "Students"
                                : a === "teacher"
                                  ? "Teachers"
                                  : "Administrators"}
                          </Badge>
                        ))}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : (
        <div
          id={`panel-${tab}`}
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
          className="grid gap-5 lg:grid-cols-[minmax(0,23rem)_minmax(0,1fr)]"
        >
          {/* List */}
          <section
            aria-label={tab === "inbox" ? "Inbox messages" : "Sent messages"}
            className={cn("surface overflow-hidden", selected ? "hidden lg:block" : "block")}
          >
            {activeList.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
                  {tab === "inbox" ? (
                    <Inbox className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Send className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold text-ink">
                  {tab === "inbox" ? "Your inbox is empty" : "Nothing sent yet"}
                </h2>
                <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">
                  {tab === "inbox"
                    ? "Messages from staff, students and families will appear here."
                    : "Messages you send to staff, students or parents will be saved here."}
                </p>
              </div>
            ) : (
              <ul className="thin-scroll max-h-[38rem] divide-y divide-line/70 overflow-y-auto">
                {activeList.map((message) => {
                  const unread = tab === "inbox" && !message.readAt && !locallyRead.has(message.id);
                  const person = tab === "inbox" ? message.senderName : message.recipientName;
                  const [first = "", ...rest] = person.split(" ");
                  const active = selectedId === message.id;
                  return (
                    <li key={message.id}>
                      <button
                        type="button"
                        onClick={() => openMessage(message)}
                        aria-current={active ? "true" : undefined}
                        className={cn(
                          "flex w-full items-start gap-3 px-4 py-3.5 text-left transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand",
                          active ? "bg-brand-mist/80" : "hover:bg-paper/70"
                        )}
                      >
                        <span className="relative shrink-0">
                          <Avatar firstName={first} lastName={rest.join(" ")} size="sm" seed={message.senderId} />
                          {unread ? (
                            <span
                              className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-cream bg-terracotta"
                              aria-hidden="true"
                            />
                          ) : null}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span
                              className={cn(
                                "truncate text-sm",
                                unread ? "font-extrabold text-ink" : "font-semibold text-ink-soft"
                              )}
                            >
                              {person}
                            </span>
                            <span className="shrink-0 text-[11px] text-muted">{formatDateTime(message.createdAt)}</span>
                          </span>
                          <span
                            className={cn(
                              "mt-0.5 block truncate text-[13px]",
                              unread ? "font-bold text-ink" : "font-medium text-ink-soft"
                            )}
                          >
                            {message.subject}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted">
                            {previewBody(message.body, 80)}
                          </span>
                          {unread ? <span className="sr-only">Unread. </span> : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Detail */}
          <section
            className={cn("surface min-h-[24rem]", selected ? "block" : "hidden lg:block")}
            aria-label="Message"
          >
            {selected ? (
              <div className="flex h-full flex-col">
                <div className="border-b border-line px-5 py-4 sm:px-6">
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-brand hover:text-brand-dark lg:hidden"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Back to {tab}
                  </button>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h2 className="font-display text-[1.4rem] font-semibold leading-snug tracking-tight text-ink">
                      {selected.subject}
                    </h2>
                    <Badge tone={tab === "inbox" ? "brand" : "neutral"}>
                      {tab === "inbox" ? (
                        <MailOpen className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Send className="h-3 w-3" aria-hidden="true" />
                      )}
                      {tab === "inbox" ? "Received" : "Sent"}
                    </Badge>
                  </div>
                  <dl className="mt-4 space-y-1.5 text-[13px]">
                    <div className="flex gap-2">
                      <dt className="w-14 shrink-0 font-semibold text-muted">From</dt>
                      <dd className="min-w-0 text-ink-soft">
                        <span className="font-bold text-ink">{selected.senderName}</span>{" "}
                        <span className="break-all text-muted">&lt;{selected.senderEmail}&gt;</span>{" "}
                        <span className="ml-1 inline-block align-middle">
                          <RoleBadge role={selected.senderRole} />
                        </span>
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="w-14 shrink-0 font-semibold text-muted">To</dt>
                      <dd className="min-w-0 text-ink-soft">
                        <span className="font-bold text-ink">{selected.recipientName}</span>{" "}
                        <span className="break-all text-muted">&lt;{selected.recipientEmail}&gt;</span>{" "}
                        <span className="ml-1 inline-block align-middle">
                          <RoleBadge role={selected.recipientRole} />
                        </span>
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="w-14 shrink-0 font-semibold text-muted">When</dt>
                      <dd className="text-ink-soft">{formatDateTime(selected.createdAt)}</dd>
                    </div>
                  </dl>
                </div>
                <div className="flex-1 px-5 py-5 sm:px-6">
                  <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{selected.body}</p>
                </div>
                <div className="border-t border-line px-5 py-4 sm:px-6">
                  <Dialog
                    open={replyingTo?.id === selected.id}
                    onOpenChange={(open) => {
                      if (!open) setReplyingTo(null);
                    }}
                  >
                    <DialogTrigger asChild>
                      <Button variant="secondary" size="sm" onClick={() => setReplyingTo(selected)}>
                        <Reply className="h-3.5 w-3.5" aria-hidden="true" />
                        Reply
                      </Button>
                    </DialogTrigger>
                    <DialogContent
                      title="Reply"
                      description={`Reply to ${tab === "inbox" ? selected.senderName : selected.recipientName}.`}
                      size="lg"
                    >
                      <MessageDialogContent
                        contacts={contacts}
                        defaults={{
                          recipientId: tab === "inbox" ? selected.senderId : selected.recipientId,
                          subject: selected.subject.toLowerCase().startsWith("re:")
                            ? selected.subject
                            : `Re: ${selected.subject}`,
                        }}
                        formKey={`reply-${selected.id}`}
                        onDone={() => setReplyingTo(null)}
                        onSent={() => setReplyingTo(null)}
                      />
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-[24rem] flex-col items-center justify-center px-6 py-10 text-center">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-paper-deep text-muted">
                  {tab === "inbox" ? (
                    <MailOpen className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold text-ink">Choose a message to read</h2>
                <p className="mt-1 max-w-xs text-sm leading-relaxed text-muted">
                  {tab === "inbox"
                    ? "Opening an unread message marks it as read and clears it from your unread count."
                    : "Select a sent message to see its full contents."}
                </p>
                <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-muted">
                  <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                  {unreadCount === 0 ? "You're all caught up" : `${unreadCount} unread in your inbox`}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
