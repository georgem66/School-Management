import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "How EduManage handles data: Demo Mode stores everything locally, while Supabase Mode keeps school data in your own Supabase project.",
};

const SECTIONS = [
  {
    title: "The short version",
    body: [
      "EduManage is open-source software that you run yourself. The project does not operate a hosted service and does not collect analytics, telemetry or personal data from your installation.",
      "What happens to school data depends entirely on how you run the app: Demo Mode keeps everything on the machine running the server, and Supabase Mode stores it in the Supabase project you configure.",
    ],
  },
  {
    title: "Demo Mode",
    body: [
      "When no Supabase credentials are configured (or DEMO_MODE=true), all schools, accounts, students, classes, attendance, assignments, fees and messages live in a local JSON file (.data/demo-store.json on the server) and in your browser's HTTP-only session cookie.",
      "Nothing is sent to the EduManage project or any third party. Deleting the data file and restarting the app resets the demo data to the seeded Maplewood Academy sample. Demo Mode is intended for evaluation and development, not for storing real student records.",
    ],
  },
  {
    title: "Supabase Mode",
    body: [
      "When Supabase env vars are configured, the app uses your Supabase project for authentication (email and password) and Postgres storage. Data is processed and stored according to your agreement with Supabase and your own retention policies.",
      "Row-level security policies restrict every profile to its own school, and role policies limit students, parents and teachers to the records they are meant to see. Passwords are handled by Supabase Auth; EduManage never stores plain-text passwords.",
      "Accounts created by a school administrator receive a one-time temporary password that is shown once in the browser and is never stored in readable form.",
    ],
  },
  {
    title: "Cookies",
    body: [
      "EduManage sets only the cookies required to keep you signed in. In Demo Mode this is a single HTTP-only, signed session cookie. In Supabase Mode, Supabase Auth sets its session cookies.",
      "No advertising, cross-site tracking or analytics cookies are used.",
    ],
  },
  {
    title: "Your choices",
    body: [
      "Because you control the deployment, you also control deletion and export. Administrators can export student, fee and attendance records as CSV files from Reports, and remove records from the app at any time.",
      "If you run a modified copy of EduManage, review any integrations you add and update this page for your own deployment.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 lg:py-20">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
          Privacy notice
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          Last updated: August 2026. This notice explains what EduManage does with data in the open-source
          codebase. If you self-host or modify the software, you are responsible for how your deployment
          handles student and family information.
        </p>

        <div className="mt-10 space-y-8">
          {SECTIONS.map((section) => (
            <section key={section.title} className="surface p-5 sm:p-7">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">{section.title}</h2>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink-soft">
                {section.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <p className="mt-10 text-sm text-muted">
          Questions about this notice? Open an issue in the{" "}
          <a
            href="https://github.com/georgem66/School-Management"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-brand underline underline-offset-4 hover:text-brand-dark"
          >
            GitHub repository
          </a>
          . See also our{" "}
          <Link href="/terms" className="font-semibold text-brand underline underline-offset-4 hover:text-brand-dark">
            Terms of use
          </Link>
          .
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
