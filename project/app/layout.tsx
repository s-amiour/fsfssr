import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { NavLink } from "@/components/nav-link";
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
  title: { template: "%s · Recall", default: "Recall" },
  description: "Turn your notes into flashcard decks and study them.",
};

const links = [
  { href: "/", label: "Decks" },
  { href: "/explore", label: "Explore" },
  { href: "/decks/new", label: "Create" },
  { href: "/stats", label: "Stats" },
  { href: "/about", label: "About" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="fixed inset-x-0 top-0 z-50 h-14 border-b border-foreground/10 bg-background/80 backdrop-blur">
          <nav className="mx-auto flex h-full max-w-5xl items-center gap-6 px-4">
            <Link href="/" className="text-lg font-bold tracking-tight">
              Recall
            </Link>
            <ul className="flex flex-1 items-center gap-4 text-sm">
              {links.map((link) => (
                <li key={link.href}>
                  <NavLink
                    href={link.href}
                    className="text-foreground/60 transition-colors hover:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            {/* theme toggle func; next-themes later */}
            <div className="size-8" aria-hidden="true" />
          </nav>
        </header>
        <main className="flex flex-1 flex-col pt-14">{children}</main>
      </body>
    </html>
  );
}
