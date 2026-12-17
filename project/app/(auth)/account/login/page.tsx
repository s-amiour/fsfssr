import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getSessionUser, safeNextPath } from "@/lib/session";

export const metadata: Metadata = {
  title: "Log in",
};

export default async function LoginPage({ searchParams }: PageProps<"/account/login">) {
  if (await getSessionUser()) redirect("/");
  const { next } = await searchParams;

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Login</h1>
      <p className="mt-2 text-sm text-foreground/60">Log in to an existing account.</p>
      <LoginForm next={safeNextPath(next)} />
    </section>
  );
}
