import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Feedback } from "@/components/feedback";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "WDCR Action Hub",
  description: "One colorful place for WDCR projects, work and decisions.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.variable}>
        {children}
        <Feedback />
      </body>
    </html>
  );
}
