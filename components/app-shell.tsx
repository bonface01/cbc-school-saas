"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { SidebarNav } from "@/components/sidebar-nav";
import { ModeToggle } from "@/components/mode-toggle";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: me, isError } = useMe();

  React.useEffect(() => {
    if (isError) router.push("/login");
  }, [isError, router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r bg-sidebar text-sidebar-foreground">
        <div className="px-4 py-4 text-lg font-semibold">CBC School SaaS</div>
        {me && <SidebarNav role={me.role} />}
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b px-6">
          <div className="text-sm text-muted-foreground">
            {me?.schoolName ?? " "}
          </div>

          <div className="flex items-center gap-4">
            {me && (
              <div className="text-sm">
                <span className="font-medium">{me.name}</span>{" "}
                <span className="text-muted-foreground">({me.role})</span>
              </div>
            )}
            <ModeToggle />
            <Button variant="outline" size="sm" onClick={handleLogout}>
              Log out
            </Button>
          </div>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
