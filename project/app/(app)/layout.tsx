import { AppHeader } from "@/components/app-header";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <AppHeader />
      <main className="flex flex-1 flex-col pt-14">{children}</main>
    </>
  );
}
