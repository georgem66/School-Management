import Link from "next/link";
import { LogoMark } from "@/components/ui/logo";

const GITHUB_URL = "https://github.com/georgem66/School-Management";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/#modules", label: "Modules" },
      { href: "/#portals", label: "Role portals" },
      { href: "/#open-source", label: "Open source" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
  {
    title: "Get started",
    links: [
      { href: "/login", label: "Sign in" },
      { href: "/signup", label: "Create a school" },
      { href: "/forgot-password", label: "Reset password" },
      { href: `${GITHUB_URL}/blob/main/SETUP_GUIDE.md`, label: "Setup guide", external: true },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: `${GITHUB_URL}#readme`, label: "Documentation", external: true },
      { href: `${GITHUB_URL}/blob/main/CONTRIBUTING.md`, label: "Contributing", external: true },
      { href: `${GITHUB_URL}/blob/main/SECURITY.md`, label: "Security", external: true },
      { href: `${GITHUB_URL}/blob/main/DESIGN.md`, label: "Design notes", external: true },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
      { href: `${GITHUB_URL}/blob/main/LICENSE`, label: "MIT License", external: true },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper-deep/60">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_2fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <LogoMark className="h-9 w-9" />
              <span className="font-display text-xl font-semibold tracking-tight text-ink">EduManage</span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              An open-source, multi-tenant school management platform for administrators, teachers,
              students and families. MIT licensed — yours to run, study and improve.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{column.title}</p>
                <ul className="mt-3 space-y-2">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {"external" in link && link.external ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-ink-soft transition-colors hover:text-brand"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link href={link.href} className="text-sm text-ink-soft transition-colors hover:text-brand">
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 EduManage contributors. Released under the MIT License.</p>
          <p>Built with Next.js, TypeScript, Tailwind CSS and Supabase.</p>
        </div>
      </div>
    </footer>
  );
}
