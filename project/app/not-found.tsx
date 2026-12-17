import { AppHeader } from "@/components/app-header";
import AppNotFound from "./(app)/not-found";

export { metadata } from "./(app)/not-found";

export default function NotFound() {
  return (
    <>
      <AppHeader />
      <main className="flex flex-1 flex-col pt-14">
        <AppNotFound />
      </main>
    </>
  );
}
