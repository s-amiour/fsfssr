import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/signup-form";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Sign up",
};

export default async function SignupPage() {
  if (await getSessionUser()) redirect("/");

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Sign Up</h1>
      <p className="mt-2 text-sm text-foreground/60">Create a free account in under a minute.</p>
      <SignupForm />
    </section>
  );
}
