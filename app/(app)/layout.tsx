import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { AUTH_COOKIE_NAME } from "@/lib/auth/jwt";
import { getSessionFromToken } from "@/lib/auth/get-session";
import { AppShell } from "@/components/app-shell";
import { QueryProvider } from "@/components/query-provider";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value ?? null;
  const session = await getSessionFromToken(token);

  if (!session) {
    redirect("/login");
  }

  return (
    <QueryProvider>
      <AppShell>{children}</AppShell>
    </QueryProvider>
  );
}
