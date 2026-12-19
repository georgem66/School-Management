import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";

export const metadata: Metadata = {
  title: "Terms",
  description:
    "Terms of use for EduManage, an open-source school management platform released under the MIT License.",
};

const SECTIONS = [
  {
    title: "Open-source licence",
    body: [
      "EduManage is released under the MIT License. You may use, copy, modify, merge, publish, distribute, sublicense and sell copies of the software, subject to the conditions of that licence.",
      "The software is provided \u201cas is\u201d, without warranty of any kind. The authors and copyright holders are not liable for any claim, damages or other liability arising from the software or its use.",
    ],
  },
  {
    title: "Using EduManage with a school",
    body: [
      "You are responsible for how you deploy and operate EduManage for your school or organisation, including creating appropriate accounts, assigning roles carefully and keeping credentials secure.",
      "Demo Mode is provided for evaluation only. It stores data in a local file without production-grade access controls at the database layer. Use Supabase Mode, or an equivalent secured deployment, for real student, family or staff information.",
    ],
  },
  {
    title: "Acceptable use",
    body: [
      "Do not use EduManage to store or share unlawful content, to impersonate others, or to access records you are not authorised to view. If you run a public deployment, publish your own acceptable-use and data-protection policies for your users.",
      "The example school, staff, students and families in the Demo Mode seed data are fictional.",
    ],
  },
  {
    title: "Changes",
    body: [
      "These terms may be updated as the project evolves. Because the code is open source, you are free to adapt the app and these pages to the needs of your deployment.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 lg:py-20">
        <p className="eyebrow">Legal</p>
        <h1 className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
          Terms of use
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          Last updated: August 2026. These terms cover the EduManage open-source project. If you deploy your own
          copy, you may add your own terms on top.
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
          Read the full{" "}
          <a
            href="https://github.com/georgem66/School-Management/blob/main/LICENSE"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-brand underline underline-offset-4 hover:text-brand-dark"
          >
            MIT License
          </a>{" "}
          or our{" "}
          <Link href="/privacy" className="font-semibold text-brand underline underline-offset-4 hover:text-brand-dark">
            Privacy notice
          </Link>
          .
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
