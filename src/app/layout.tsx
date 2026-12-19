import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "EduManage — Open-source school management",
    template: "%s · EduManage",
  },
  description:
    "EduManage is an open-source, multi-tenant school management platform: admissions, classes, attendance, assignments, fees, messaging and reports for admins, teachers, students and parents.",
  applicationName: "EduManage",
  keywords: [
    "school management",
    "SaaS",
    "open source",
    "student information system",
    "attendance",
    "Next.js",
    "Supabase",
  ],
  authors: [{ name: "EduManage contributors" }],
  openGraph: {
    title: "EduManage — Open-source school management",
    description:
      "Run your whole school from one calm place. MIT-licensed, self-hostable, with a zero-config demo mode.",
    type: "website",
    siteName: "EduManage",
  },
};

export const viewport: Viewport = {
  themeColor: "#155e52",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${manrope.variable} ${fraunces.variable}`}>
      <body>{children}</body>
    </html>
  );
}
