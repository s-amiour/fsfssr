import Link from "next/link";
import { NavLink } from "./nav-link";

const links = [
  { href: "/", label: "Decks" },
  { href: "/explore", label: "Explore" },
  { href: "/decks/new", label: "Create" },
  { href: "/stats", label: "Stats" },
  { href: "/about", label: "About" },
  { href: "/account", label: "Account" },
];

export function AppHeader() {
  return (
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
        <div className="size-8" aria-hidden="true" />
      </nav>
    </header>
  );
}
