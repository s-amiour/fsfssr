"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

type NavLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  /** match path exactly. defaults to true for "/", false otherwise. */
  exact?: boolean;
};



export function NavLink({ href, exact = href === "/", ...props }: NavLinkProps) {
  const pathname = usePathname();
  const active = exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

  return <Link href={href} aria-current={active ? "page" : undefined} {...props} />;
}
