import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "@heigin/ui/styles.css";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "OAuth Setup Guides",
  description: "Decision-first guides for setting up provider OAuth apps for AI agents.",
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="border-b border-white/10">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <Link href="/" className="font-semibold tracking-tight"><span className="hidden sm:inline">OAuth Setup Guides</span><span className="sm:hidden">OAuth Guides</span></Link>
            <nav className="text-sm opacity-80 flex gap-5">
              <Link href="/">Library</Link>
              <Link href="/methodology">Methodology</Link>
              <a href="https://docs.composio.dev/toolkits/managed-auth" target="_blank" rel="noreferrer">Composio</a>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-white/10 text-xs opacity-60">
          <div className="max-w-6xl mx-auto px-6 py-4">
            HeiGin UI components used with permission of the copyright holder. Built for a Composio APM take-home.
          </div>
        </footer>
      </body>
    </html>
  );
}
