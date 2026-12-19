"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MessageSquare,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCircle,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { LogoMark } from "@/components/ui/logo";
import { DemoBadge } from "@/components/ui/status-badge";
import { logoutAction } from "@/lib/auth-actions";
import type { Role, SessionUser } from "@/lib/backend/types";
import { ROLE_LABELS } from "@/lib/backend/types";
import { fullName } from "@/lib/format";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
  exact?: boolean;
  badge?: "messages";
};

const ALL: Role[] = ["admin", "teacher", "student", "parent"];

function navLabel(item: NavItem, role: Role): string {
  if (item.href === "/dashboard/students" && role === "student") return "My record";
  if (item.href === "/dashboard/students" && role === "parent") return "My children";
  if (item.href === "/dashboard/classes" && role === "teacher") return "My classes";
  return item.label;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "School day",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard, roles: ALL, exact: true },
      { href: "/dashboard/students", label: "Students", icon: GraduationCap, roles: ALL },
      { href: "/dashboard/people", label: "People", icon: Users, roles: ["admin"] },
      { href: "/dashboard/classes", label: "Classes", icon: BookOpen, roles: ALL },
      { href: "/dashboard/attendance", label: "Attendance", icon: ClipboardCheck, roles: ALL },
      { href: "/dashboard/assignments", label: "Assignments", icon: ListChecks, roles: ALL },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/dashboard/fees", label: "Fees", icon: Wallet, roles: ["admin", "student", "parent"] },
      { href: "/dashboard/messages", label: "Messages", icon: MessageSquare, roles: ALL, badge: "messages" },
      { href: "/dashboard/reports", label: "Reports", icon: BarChart3, roles: ["admin"] },
      { href: "/dashboard/settings", label: "Settings", icon: Settings, roles: ["admin"] },
      { href: "/dashboard/account", label: "Account", icon: UserCircle, roles: ALL },
    ],
  },
];

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AppShell({
  session,
  unreadMessages,
  children,
}: {
  session: SessionUser;
  unreadMessages: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const name = fullName(session.firstName, session.lastName);
  const role = session.role;
  const groups = NAV_GROUPS.map((group) => ({
    label: group.label,
    items: group.items.filter((item) => item.roles.includes(role)),
  }));
  const activeLabel =
    groups.flatMap((g) => g.items).find((item) => isActive(pathname, item))?.label ?? "Dashboard";

  function renderNav(onNavigate?: () => void) {
    return (
      <nav aria-label="Primary" className="thin-scroll flex-1 overflow-y-auto px-3 pb-4">
        {groups.map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            <p className="px-3 pb-2 text-[10.5px] font-bold uppercase tracking-[0.16em] text-faint">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                        active
                          ? "bg-brand text-cream shadow-[0_8px_18px_-12px_rgb(21_94_82/0.9)]"
                          : "text-ink-soft hover:bg-paper-deep hover:text-ink"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-[18px] w-[18px] shrink-0 transition-colors",
                          active ? "text-marigold" : "text-muted group-hover:text-brand"
                        )}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate">{navLabel(item, role)}</span>
                      {item.badge === "messages" && unreadMessages > 0 ? (
                        <span
                          className={cn(
                            "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none",
                            active ? "bg-marigold text-ink" : "bg-marigold-soft text-[#7a5410]"
                          )}
                        >
                          {unreadMessages > 99 ? "99+" : unreadMessages}
                          <span className="sr-only"> unread</span>
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    );
  }

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-cream/80 lg:flex">
        <div className="px-5 pb-5 pt-6">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            aria-label="EduManage dashboard"
          >
            <LogoMark className="h-9 w-9" />
            <span className="font-display text-[1.3rem] font-semibold leading-none tracking-tight text-ink">
              EduManage
            </span>
          </Link>
          <div className="mt-4 rounded-xl border border-line bg-paper/70 px-3.5 py-3">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-faint">School workspace</p>
            <p className="mt-1 truncate text-sm font-bold text-ink" title={session.schoolName}>
              {session.schoolName}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted">/{session.schoolSubdomain}</p>
          </div>
        </div>
        {renderNav()}
        <div className="border-t border-line p-4">
          {session.mode === "demo" ? (
            <div className="mb-3 rounded-xl border border-marigold/35 bg-marigold-soft/70 px-3.5 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#7a5410]" aria-hidden="true" />
                <p className="text-xs font-bold text-ink">Demo Mode</p>
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-[#6f4c0d]">
                Data lives in a local seeded file and resets when you delete{" "}
                <code className="font-mono text-[11px]">.data/demo-store.json</code>.
              </p>
            </div>
          ) : (
            <div className="mb-3 flex items-center gap-2 rounded-xl border border-brand/20 bg-brand-mist px-3.5 py-3 text-xs font-semibold text-brand-dark">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Secured with Supabase Auth &amp; RLS
            </div>
          )}
          <div className="flex items-center gap-2.5">
            <Avatar firstName={session.firstName} lastName={session.lastName} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold leading-tight text-ink">{name}</p>
              <p className="truncate text-[11px] leading-tight text-muted">{ROLE_LABELS[role]}</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-paper/85 px-4 backdrop-blur-md sm:gap-3 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-cream text-ink-soft transition hover:bg-paper-deep lg:hidden"
          >
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M3 5.5h14M3 10h14M3 14.5h14" />
            </svg>
          </button>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[10.5px] font-bold uppercase tracking-[0.14em] text-faint sm:hidden">
              {session.schoolName}
            </p>
            <p className="hidden truncate font-display text-lg font-semibold leading-tight text-ink sm:block">
              {activeLabel}
            </p>
          </div>

          <div className="hidden sm:block">
            <DemoBadge mode={session.mode} />
          </div>

          <Link
            href="/dashboard/messages"
            aria-label={unreadMessages > 0 ? `Messages, ${unreadMessages} unread` : "Messages"}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-cream text-ink-soft transition hover:bg-paper-deep hover:text-brand"
          >
            <MessageSquare className="h-[18px] w-[18px]" aria-hidden="true" />
            {unreadMessages > 0 ? (
              <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-terracotta px-1 py-0.5 text-[10px] font-bold leading-none text-white">
                {unreadMessages > 99 ? "99+" : unreadMessages}
              </span>
            ) : null}
          </Link>

          {/* User menu */}
          <div className="relative">
            {menuOpen ? (
              <button
                type="button"
                aria-label="Close account menu"
                tabIndex={-1}
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setMenuOpen(false)}
              />
            ) : null}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="relative z-50 flex items-center gap-2 rounded-full border border-line bg-cream py-1 pl-1 pr-2 transition hover:border-line-strong"
            >
              <Avatar firstName={session.firstName} lastName={session.lastName} size="sm" />
              <span className="hidden text-left md:block">
                <span className="block max-w-[9rem] truncate text-[13px] font-bold leading-tight text-ink">{name}</span>
                <span className="block text-[11px] leading-tight text-muted">{ROLE_LABELS[role]}</span>
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
            </button>

            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-64 rounded-2xl border border-line bg-cream p-2 shadow-[var(--shadow-lift)] animate-fade-in"
              >
                <div className="px-2.5 py-2">
                  <p className="truncate text-sm font-bold text-ink">{name}</p>
                  <p className="truncate text-xs text-muted">{session.email}</p>
                  <p className="mt-1 text-[11px] font-semibold text-brand">{ROLE_LABELS[role]}</p>
                </div>
                <div className="my-1 h-px bg-line" />
                <Link
                  href="/dashboard/account"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-semibold text-ink-soft transition hover:bg-paper-deep hover:text-ink"
                >
                  <UserCircle className="h-4 w-4 text-muted" aria-hidden="true" />
                  Account &amp; security
                </Link>
                {role === "admin" ? (
                  <Link
                    href="/dashboard/settings"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-semibold text-ink-soft transition hover:bg-paper-deep hover:text-ink"
                  >
                    <Settings className="h-4 w-4 text-muted" aria-hidden="true" />
                    School settings
                  </Link>
                ) : null}
                <form action={logoutAction}>
                  <button
                    type="submit"
                    role="menuitem"
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-semibold text-terracotta transition hover:bg-terracotta-soft"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Sign out
                  </button>
                </form>
              </div>
            ) : null}
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>

      {/* Mobile navigation drawer */}
      <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] data-[state=open]:animate-fade-in lg:hidden" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 flex w-[86vw] max-w-xs flex-col bg-cream shadow-[var(--shadow-lift)] focus:outline-none lg:hidden"
          >
            <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="flex items-center gap-2.5">
                <LogoMark className="h-8 w-8" />
                <div>
                  <p className="font-display text-lg font-semibold leading-none tracking-tight text-ink">EduManage</p>
                  <p className="mt-1 truncate text-xs text-muted">{session.schoolName}</p>
                </div>
              </div>
              <DialogPrimitive.Close
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-paper-deep hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>
            <div className="thin-scroll flex-1 overflow-y-auto pt-4">{renderNav(() => setMobileOpen(false))}</div>
            <div className="border-t border-line p-4">
              <div className="mb-3 flex items-center gap-2.5">
                <Avatar firstName={session.firstName} lastName={session.lastName} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold leading-tight text-ink">{name}</p>
                  <p className="truncate text-[11px] leading-tight text-muted">
                    {ROLE_LABELS[role]} · {session.schoolName}
                  </p>
                </div>
              </div>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-line-strong bg-cream text-sm font-semibold text-ink-soft transition hover:bg-paper-deep"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </form>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
