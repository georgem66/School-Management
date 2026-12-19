import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/ui/logo";

const FACTS = [
  {
    title: "One calm place for the whole school day",
    text: "Students, classes, attendance, assignments, fees, messaging and reports — connected, not scattered.",
  },
  {
    title: "Every role sees its part of the picture",
    text: "Administrators, teachers, students and families each get a portal shaped around what they actually do.",
  },
  {
    title: "Open source under the MIT License",
    text: "Run it locally in Demo Mode in seconds, then point it at your own Supabase project when you are ready.",
  },
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Editorial panel */}
      <aside className="ink-grain relative hidden flex-col justify-between overflow-hidden p-10 text-paper lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-marigold/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-16 h-80 w-80 rounded-full bg-brand/50 blur-3xl"
        />
        <div className="relative flex items-center gap-3">
          <LogoMark className="h-10 w-10" />
          <span className="font-display text-2xl font-semibold tracking-tight">EduManage</span>
        </div>

        <div className="relative max-w-lg">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-marigold">
            <span className="h-1.5 w-1.5 rounded-full bg-marigold" aria-hidden="true" />
            The operating system for modern schools
          </p>
          <h2 className="mt-5 font-display text-4xl font-semibold leading-[1.08] tracking-tight xl:text-[3.1rem]">
            Run the school day,{" "}
            <span className="italic text-marigold">not seven spreadsheets.</span>
          </h2>
          <ul className="mt-10 space-y-5">
            {FACTS.map((fact) => (
              <li key={fact.title} className="border-l-2 border-paper/20 pl-4">
                <p className="text-sm font-bold text-paper">{fact.title}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-paper/65">{fact.text}</p>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-paper/50">
          © 2026 EduManage contributors · MIT License · Built with Next.js & Supabase
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex min-h-dvh flex-col bg-paper">
        <div className="flex items-center justify-between px-5 pt-6 lg:hidden">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-9 w-9" />
            <span className="font-display text-xl font-semibold tracking-tight text-ink">EduManage</span>
          </div>
          <Link href="/" className="text-sm font-semibold text-muted hover:text-brand">
            Back home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[27rem] animate-fade-up">{children}</div>
        </div>
        <div className="hidden justify-between px-10 pb-6 text-xs text-faint lg:flex">
          <Link href="/" className="font-semibold text-muted hover:text-brand">
            ← Back to home
          </Link>
          <span className="inline-flex gap-4">
            <Link href="/privacy" className="hover:text-brand">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-brand">
              Terms
            </Link>
          </span>
        </div>
      </main>
    </div>
  );
}
