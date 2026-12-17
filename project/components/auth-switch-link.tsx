"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AuthSwitchLink() {
  const onLogin = usePathname() === "/account/login";
  return (
    <Link
      href={onLogin ? "/account/signup" : "/account/login"}
      className="rounded-md border border-foreground/15 px-3 py-1.5 text-sm font-medium hover:border-foreground/40"
    >
      {onLogin ? "Sign up" : "Log in"}
    </Link>
  );
}
