import Link from "next/link";
import { AuthSwitchLink } from "@/components/auth-switch-link";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 h-14 border-b border-foreground/10 bg-background/80 backdrop-blur">
        <nav className="mx-auto flex h-full max-w-5xl items-center justify-between gap-6 px-4">
          <Link href="/" className="text-lg font-bold tracking-tight">
            Recall
          </Link>
          <AuthSwitchLink />
        </nav>
      </header>
      <main className="flex flex-1 flex-col pt-14">{children}</main>
    </>
  );
}
