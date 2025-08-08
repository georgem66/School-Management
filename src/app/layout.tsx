import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EduManage - School Management System",
  description: "Modern school management made simple and efficient",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
