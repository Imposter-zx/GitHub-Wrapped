import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "GitHub Replay — Your year in code. Replayed.",
    template: "%s | GitHub Replay",
  },
  description:
    "Enter any public GitHub username and year to generate an interactive six-story annual recap with strict data accuracy, completeness tracking, and zero login.",
  openGraph: {
    title: "GitHub Replay — Your year in code. Replayed.",
    description:
      "Discover the projects, commits, languages, and open-source activity that shaped any public GitHub year.",
    type: "website",
    siteName: "GitHub Replay",
  },
  twitter: {
    card: "summary_large_image",
    title: "GitHub Replay — Your year in code. Replayed.",
    description:
      "Interactive public GitHub annual recap with transparent methodology and zero login.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-50">
        {children}
      </body>
    </html>
  );
}
