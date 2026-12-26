import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

const SITE_URL = "https://findousl.codesolutiontech.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "FindOUSL | OUSL Lost & Found System",
    template: "%s | FindOUSL — OUSL Lost & Found System",
  },
  description:
    "The official platform for reuniting lost items with their owners at The Open University of Sri Lanka (OUSL).",
  keywords: [
    "OUSL",
    "The Open University of Sri Lanka",
    "FindOUSL",
    "OUSL Lost and Found",
    "University Lost and Found System",
    "ULFS",
    "Nawala Campus Lost and Found",
  ],
  authors: [{ name: "Group MSK_2 (Group 34) — OUSL" }],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "FindOUSL — OUSL Lost & Found System",
    title: "FindOUSL | OUSL Lost & Found System",
    description:
      "Report, search, match, and securely claim lost and found items across The Open University of Sri Lanka campuses and centres.",
  },
  twitter: {
    card: "summary_large_image",
    title: "FindOUSL | OUSL Lost & Found System",
    description:
      "The official platform for reuniting lost items with their owners at The Open University of Sri Lanka.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen bg-slate-50 text-slate-900 antialiased`}>
        {children}
      </body>
    </html>
  );
}