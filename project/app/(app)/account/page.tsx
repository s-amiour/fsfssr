import type { Metadata } from "next";
import { AccountDetails } from "@/components/account-details";
import { DeleteAccountButton } from "@/components/delete-account-button";
import { LocalDateTime } from "@/components/local-date-time";
import { LogoutButton } from "@/components/logout-button";
import { requireUser } from "@/lib/session";
import { ADMIN_USER_ID } from "@/lib/users";

export const metadata: Metadata = {
  title: "My account",
};

export default async function AccountPage() {
  const user = await requireUser();

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My account</h1>
          <p className="mt-2 text-sm text-foreground/60">View configured account credentials</p>
        </div>
        <LogoutButton />
      </div>

      <div className="mt-6">
        <AccountDetails username={user.username} />
      </div>

      <p className="mt-6 text-sm text-foreground/60">
        Created at <LocalDateTime iso={user.createdAt} />
      </p>

      <section className="mt-10 border-t border-foreground/10 pt-6">
        <DeleteAccountButton username={user.username} protectedAccount={user.id === ADMIN_USER_ID} />
      </section>
    </section>
  );
}
