import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  CalendarCheck,
  Check,
  ClipboardCheck,
  GraduationCap,
  Heart,
  KeyRound,
  ListChecks,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { buttonVariants } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";

const GITHUB_URL = "https://github.com/georgem66/School-Management";

export const metadata = {
  title: { absolute: "EduManage — Open-source school management" },
  description:
    "EduManage is an open-source, multi-tenant school management platform: student records, attendance, assignments, fees, messaging and reports for admins, teachers, students and parents. Zero-config demo, MIT licensed.",
};

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 2.87-.39c.97 0 1.95.13 2.87.39 2.18-1.49 3.14-1.18 3.14-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

const MODULES = [
  {
    icon: Users,
    title: "Student records",
    description:
      "One profile per student with guardian links, class placement and enrollment history — searchable in seconds.",
    tone: "bg-brand-soft text-brand-dark",
  },
  {
    icon: ClipboardCheck,
    title: "Attendance",
    description:
      "Take a daily sheet per class with present, absent and tardy states. Trends roll up automatically for reports.",
    tone: "bg-marigold-soft text-[#7a5410]",
  },
  {
    icon: ListChecks,
    title: "Assignments",
    description:
      "Track due dates, points and overdue work for every class. Teachers manage their own; families see what's next.",
    tone: "bg-lilac text-[#4e4370]",
  },
  {
    icon: Wallet,
    title: "Fees",
    description:
      "Assign fees per student and see what's paid, pending or overdue — with totals in your school's own currency.",
    tone: "bg-terracotta-soft text-[#8f3a1d]",
  },
  {
    icon: MessageSquare,
    title: "Messages & announcements",
    description:
      "Direct messages between staff and families, plus audience-targeted announcements with priority and pinning.",
    tone: "bg-sage text-ink-soft",
  },
  {
    icon: BarChart3,
    title: "Reports & exports",
    description:
      "Enrolment by grade, attendance by class, fee collection and assignment status — plus clean CSV exports.",
    tone: "bg-brand-mist text-brand-dark",
  },
];

const PORTALS = [
  {
    role: "Administrators",
    icon: Building2,
    lede: "The whole school, from one desk.",
    points: [
      "Manage people, students, classes and rosters",
      "Set fees and record payments",
      "Publish announcements and review reports",
      "Configure the school profile and currency",
    ],
    accent: "border-brand/35 bg-brand-mist/60",
  },
  {
    role: "Teachers",
    icon: BookOpen,
    lede: "Focus on the classes you teach.",
    points: [
      "See rosters for your own classes",
      "Take attendance in a couple of taps",
      "Create and update assignments",
      "Message students and guardians",
    ],
    accent: "border-line bg-cream",
  },
  {
    role: "Students",
    icon: GraduationCap,
    lede: "Know what's due and how you're doing.",
    points: [
      "Upcoming and overdue assignments",
      "Attendance record and rate",
      "Fee balance at a glance",
      "Messages and school announcements",
    ],
    accent: "border-line bg-cream",
  },
  {
    role: "Parents & guardians",
    icon: Heart,
    lede: "Every child you care for, together.",
    points: [
      "Attendance and progress for each child",
      "Assignments and due dates",
      "Fee status per child",
      "Message teachers and administrators",
    ],
    accent: "border-line bg-cream",
  },
];

const FAQS = [
  {
    q: "Is EduManage really free and open source?",
    a: "Yes. The entire codebase is released under the MIT License — you may use, copy, modify, merge, publish, distribute, sublicense and sell it. There is no paid tier or feature gate in this repository.",
  },
  {
    q: "Do I need Supabase to try it?",
    a: "No. Clone the repository and run npm install && npm run dev. Without Supabase environment variables EduManage starts in Demo Mode with a seeded school, four ready-made role accounts and a local data store, so you can click through every workflow immediately.",
  },
  {
    q: "When should I switch to Supabase Mode?",
    a: "As soon as you want durable multi-tenant production data. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (plus the service role key for creating accounts), apply the included migration and seed, and the same UI runs on Postgres with row-level security enforcing every role.",
  },
  {
    q: "Can several schools use one deployment?",
    a: "Yes. EduManage is multi-tenant: each school gets its own isolated tenant, and every query is scoped to the signed-in user's school. In Supabase Mode, row-level security policies enforce that isolation in the database itself.",
  },
  {
    q: "Does it process fee payments or grade assignments?",
    a: "No — by design. Fees are a clear ledger of what is paid, pending or overdue, and assignments track due dates, points and status. Online payment gateways, file submissions and grading are deliberately out of scope so the product stays small and dependable.",
  },
  {
    q: "How do I deploy it?",
    a: "It is a standard Next.js application, so it runs anywhere Node runs — Vercel, Docker, or a small VPS. The setup guide walks through Supabase setup, environment variables and a production checklist.",
  },
];

const PREVIEW_BARS = [
  { day: "M", h: 78 },
  { day: "T", h: 92 },
  { day: "W", h: 86 },
  { day: "T", h: 96 },
  { day: "F", h: 90 },
  { day: "M", h: 100 },
  { day: "T", h: 94 },
  { day: "W", h: 88 },
  { day: "T", h: 97 },
  { day: "F", h: 91 },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh overflow-x-hidden">
      <SiteHeader />
      <main id="main">
        {/* ── Hero ───────────────────────────────────────────── */}
        <section className="paper-grain relative overflow-hidden border-b border-line">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 top-10 h-80 w-80 rounded-full bg-marigold/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-brand/10 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-28 lg:pt-20 xl:px-8">
            <div className="animate-fade-up">
              <p className="eyebrow">
                <span className="h-1.5 w-1.5 rounded-full bg-marigold" aria-hidden="true" />
                Open-source school management · MIT
              </p>
              <h1 className="mt-5 font-display text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.02em] text-ink sm:text-6xl lg:text-[4.15rem]">
                The operating system for{" "}
                <span className="relative inline-block italic text-brand">
                  modern schools
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 240 14"
                    className="absolute -bottom-2 left-0 h-3 w-full text-marigold"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M3 10.5C52 3 133 2 237 7.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                .
              </h1>
              <p className="mt-7 max-w-xl text-[17px] leading-relaxed text-ink-soft">
                Student records, attendance, assignments, fees, messaging and reports — in one calm
                place for administrators, teachers, students and families. Every number comes from
                real data. Every role sees exactly what it should.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/signup" className={buttonVariants({ size: "lg" })}>
                  Start your school
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/login" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                  Explore the live demo
                </Link>
              </div>
              <p className="mt-4 text-[13px] text-muted">
                Free forever under MIT. Works instantly in Demo Mode — no account or database needed.
              </p>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-ink-soft">
                {["Four role-based portals", "Multi-tenant by design", "Self-host anywhere"].map((item) => (
                  <li key={item} className="inline-flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-soft text-brand">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Product preview composition */}
            <div className="relative mx-auto w-full max-w-[520px] lg:max-w-none">
              <div
                aria-hidden="true"
                className="absolute -right-4 -top-6 h-40 w-40 rounded-[2.5rem] bg-sage/70 sm:-right-8"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-8 -left-4 h-32 w-32 rounded-full bg-marigold/35 sm:-left-8"
              />
              <div
                role="img"
                aria-label="Preview of the EduManage admin dashboard showing school statistics, an attendance chart and upcoming assignments"
                className="relative"
              >
                <div aria-hidden="true" className="relative">
                  <div className="rotate-[-1.4deg] rounded-[1.6rem] border border-line bg-cream p-5 shadow-[var(--shadow-lift)] sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <LogoMark className="h-8 w-8" />
                        <div>
                          <p className="text-sm font-bold leading-tight text-ink">Maplewood Academy</p>
                          <p className="text-[11px] font-medium text-muted">Admin overview · Preview</p>
                        </div>
                      </div>
                      <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-brand-dark">
                        Sample preview
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-2.5">
                      {[
                        { label: "Students", value: "248", tone: "bg-paper" },
                        { label: "Attendance", value: "93.4%", tone: "bg-brand-mist" },
                        { label: "Classes", value: "18", tone: "bg-marigold-soft" },
                      ].map((stat) => (
                        <div key={stat.label} className={`rounded-2xl border border-line/70 px-3 py-3 ${stat.tone}`}>
                          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{stat.label}</p>
                          <p className="mt-1 font-display text-xl font-semibold leading-none text-ink">{stat.value}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 rounded-2xl border border-line/70 bg-paper/60 p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-ink-soft">Attendance · last 10 school days</p>
                        <span className="text-[11px] font-semibold text-brand">92% average</span>
                      </div>
                      <div className="mt-3 flex h-24 items-end gap-1.5">
                        {PREVIEW_BARS.map((bar, index) => (
                          <div key={index} className="flex flex-1 flex-col items-center gap-1">
                            <div
                              className={`w-full rounded-t-md ${index % 4 === 1 ? "bg-marigold" : "bg-brand/85"}`}
                              style={{ height: `${bar.h}%` }}
                            />
                            <span className="text-[9px] font-semibold text-faint">{bar.day}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 space-y-2">
                      {[
                        { title: "Quadratic functions quiz", meta: "Algebra II · Due tomorrow", color: "bg-marigold" },
                        { title: "Newton's laws lab report", meta: "Physics Foundations · Due in 4 days", color: "bg-brand" },
                        { title: "Essay: Voices in literature", meta: "Literature & Composition · Due in 6 days", color: "bg-brand" },
                      ].map((item) => (
                        <div
                          key={item.title}
                          className="flex items-center gap-3 rounded-xl border border-line/70 bg-cream px-3 py-2.5"
                        >
                          <span className={`h-7 w-1 rounded-full ${item.color}`} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-ink">{item.title}</p>
                            <p className="truncate text-[11px] text-muted">{item.meta}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="absolute -right-3 -top-5 rotate-2 rounded-2xl border border-line bg-cream px-3.5 py-2.5 shadow-[var(--shadow-card)] sm:-right-6">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-brand">
                        <ClipboardCheck className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold text-ink">Attendance saved</p>
                        <p className="text-[10px] text-muted">Physics Foundations · 14 present</p>
                      </div>
                    </div>
                  </div>

                  <div className="absolute -bottom-6 -left-3 -rotate-2 rounded-2xl border border-line bg-cream px-3.5 py-2.5 shadow-[var(--shadow-card)] sm:-left-7">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-marigold-soft text-[#7a5410]">
                        <MessageSquare className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold text-ink">New message from a parent</p>
                        <p className="text-[10px] text-muted">“Could we review Thandiwe&apos;s progress?”</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <p className="mt-10 text-center text-[11px] font-medium uppercase tracking-[0.14em] text-faint">
                A preview of the admin dashboard
              </p>
            </div>
          </div>
        </section>

        {/* ── Modules ────────────────────────────────────────── */}
        <section id="modules" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="eyebrow">Everything in one calm place</p>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-[2.6rem]">
                Run the school day, not seven spreadsheets.
              </h2>
              <p className="mt-4 text-[16px] leading-relaxed text-muted">
                EduManage covers the daily rhythm of a school with six focused modules. They share
                one data model, one permission system and one design language.
              </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {MODULES.map((module, index) => (
                <article
                  key={module.title}
                  className="surface group flex flex-col p-6 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${module.tone}`}>
                      <module.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="font-display text-sm font-semibold text-faint">0{index + 1}</span>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-semibold tracking-tight text-ink">
                    {module.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{module.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Portals ────────────────────────────────────────── */}
        <section id="portals" className="scroll-mt-20 border-y border-line bg-paper-deep/50 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="eyebrow">One school, four portals</p>
                <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-[2.6rem]">
                  Everyone sees their part of the picture.
                </h2>
              </div>
              <p className="max-w-sm text-[15px] leading-relaxed text-muted">
                Roles are enforced on the server, in the repository layer and — in Supabase Mode — in
                Postgres row-level security. Not just hidden buttons.
              </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PORTALS.map((portal) => (
                <article key={portal.role} className={`rounded-2xl border p-6 ${portal.accent}`}>
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-ink text-paper">
                    <portal.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-display text-xl font-semibold tracking-tight text-ink">
                    {portal.role}
                  </h3>
                  <p className="mt-1 text-sm font-medium text-brand">{portal.lede}</p>
                  <ul className="mt-4 space-y-2.5">
                    {portal.points.map((point) => (
                      <li key={point} className="flex gap-2.5 text-sm leading-snug text-ink-soft">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Open source ────────────────────────────────────── */}
        <section id="open-source" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="ink-grain relative overflow-hidden rounded-[2.25rem] px-6 py-12 text-paper sm:px-10 sm:py-14 lg:px-14">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-marigold/25 blur-3xl"
              />
              <div className="relative grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center">
                <div>
                  <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-marigold">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Open source, honestly
                  </p>
                  <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-[2.6rem]">
                    Yours to run, read, change and share.
                  </h2>
                  <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-paper/70">
                    EduManage is released under the MIT License. There is no proprietary core, no
                    per-student pricing and no lock-in. Start in Demo Mode on your laptop, then point
                    the same code at your own Supabase project when you are ready.
                  </p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <a
                      href={GITHUB_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonVariants({ variant: "primary", size: "lg" })}
                    >
                      <GitHubIcon className="h-4 w-4" />
                      View on GitHub
                    </a>
                    <a
                      href={`${GITHUB_URL}#readme`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-paper/25 px-6 text-[15px] font-semibold text-paper transition-colors hover:bg-paper/10"
                    >
                      Read the README
                    </a>
                  </div>
                  <dl className="mt-10 grid gap-5 sm:grid-cols-3">
                    {[
                      { icon: ShieldCheck, title: "MIT License", text: "Use it, modify it, sell it — keep the notice." },
                      { icon: KeyRound, title: "Demo Mode", text: "npm install && npm run dev. That's it." },
                      { icon: CalendarCheck, title: "Supabase Mode", text: "Postgres, Auth and RLS when you're ready." },
                    ].map((item) => (
                      <div key={item.title}>
                        <dt className="flex items-center gap-2 text-sm font-bold text-paper">
                          <item.icon className="h-4 w-4 text-marigold" aria-hidden="true" />
                          {item.title}
                        </dt>
                        <dd className="mt-1.5 text-[13px] leading-relaxed text-paper/65">{item.text}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className="rounded-2xl border border-paper/15 bg-black/25 p-5 font-mono text-[12.5px] leading-relaxed text-paper/90 shadow-2xl sm:p-6 sm:text-[13.5px]">
                  <div className="mb-4 flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-terracotta" />
                    <span className="h-2.5 w-2.5 rounded-full bg-marigold" />
                    <span className="h-2.5 w-2.5 rounded-full bg-brand" />
                  </div>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-words">
                    <code>
                      <span className="text-marigold">$</span> git clone {GITHUB_URL.replace("https://", "")}.git{"\n"}
                      <span className="text-marigold">$</span> cd School-Management{"\n"}
                      <span className="text-marigold">$</span> npm install{"\n"}
                      <span className="text-marigold">$</span> npm run dev{"\n\n"}
                      <span className="text-paper/55"># ▲ Next.js ready on http://localhost:3000</span>
                      {"\n"}
                      <span className="text-paper/55"># Demo Mode seeded · 17 accounts · 6 classes</span>
                      {"\n"}
                      <span className="text-marigold">→</span> sign in as admin@demo.com / demo1234
                    </code>
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── FAQ ────────────────────────────────────────────── */}
        <section id="faq" className="scroll-mt-20 border-t border-line py-20 sm:py-24">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
            <div>
              <p className="eyebrow">Questions, answered</p>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-[2.6rem]">
                Straight answers before you commit.
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted">
                Something still unclear? Open an issue on GitHub — it is the best place to ask
                questions, report bugs or propose improvements.
              </p>
              <a
                href={`${GITHUB_URL}/issues`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${buttonVariants({ variant: "secondary" })} mt-6`}
              >
                <GitHubIcon className="h-4 w-4" />
                Ask on GitHub
              </a>
            </div>
            <div className="space-y-3">
              {FAQS.map((faq) => (
                <details
                  key={faq.q}
                  className="group surface px-5 py-4 open:shadow-[var(--shadow-lift)] sm:px-6 sm:py-5"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[1.05rem] font-semibold leading-snug text-ink [&::-webkit-details-marker]:hidden">
                    {faq.q}
                    <span
                      aria-hidden="true"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-paper-deep text-muted transition-transform group-open:rotate-45 group-open:bg-brand group-open:text-cream"
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M8 3v10M3 8h10" />
                      </svg>
                    </span>
                  </summary>
                  <p className="mt-3 text-[14.5px] leading-relaxed text-muted">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── Final CTA ──────────────────────────────────────── */}
        <section className="pb-20 sm:pb-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-[2.25rem] border border-marigold/40 bg-marigold-soft px-6 py-12 text-center sm:px-12 sm:py-16">
              <div
                aria-hidden="true"
                className="paper-grain pointer-events-none absolute inset-0 opacity-60"
              />
              <div className="relative mx-auto max-w-2xl">
                <p className="eyebrow justify-center">Ready when you are</p>
                <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-[2.6rem]">
                  Bring your school online this afternoon.
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-[15.5px] leading-relaxed text-ink-soft">
                  Register your school in under a minute, or explore the seeded demo first and see
                  every role for yourself.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Link href="/signup" className={buttonVariants({ size: "lg" })}>
                    Create your school
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link href="/login" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                    Try a demo account
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
