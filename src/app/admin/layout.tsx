import Link from "next/link";

import { logout } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/server/auth";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const admin = await requireAdmin();

  return (
    <div className="min-h-full">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-medium">Partimee Admin</p>
            <nav className="flex gap-3 text-sm">
              <Link href="/admin" className="underline-offset-4 hover:underline">
                Обзор
              </Link>
              <Link
                href="/admin/jobs"
                className="underline-offset-4 hover:underline"
              >
                Вакансии
              </Link>
              <Link
                href="/admin/radar"
                className="underline-offset-4 hover:underline"
              >
                Radar
              </Link>
              <Link
                href="/admin/sources"
                className="underline-offset-4 hover:underline"
              >
                Источники
              </Link>
            </nav>
          </div>
          <p className="text-xs text-muted-foreground">
            {admin.user.email} · {admin.role}
          </p>
        </div>
        <form action={logout}>
          <Button type="submit" variant="outline" size="sm">
            Выйти
          </Button>
        </form>
      </header>
      <div className="p-4">{children}</div>
    </div>
  );
}
