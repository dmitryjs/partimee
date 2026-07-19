import { redirect } from "next/navigation";

import { logout } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { LoginForm } from "@/features/auth/login-form";
import { getCurrentAdmin, getCurrentUser } from "@/server/auth";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    next?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const admin = await getCurrentAdmin();

  if (admin) {
    redirect("/admin");
  }

  const user = await getCurrentUser();
  const notAdminError =
    params.error === "not_admin" || Boolean(user)
      ? "Нет доступа к админке"
      : null;

  if (user) {
    return (
      <main className="mx-auto flex min-h-full w-full max-w-sm flex-col gap-4 p-6">
        <h1 className="text-xl font-medium">Вход в Partimee</h1>
        <p className="text-sm text-destructive" role="alert">
          {notAdminError}
        </p>
        <p className="text-sm text-muted-foreground">{user.email}</p>
        <form action={logout}>
          <Button type="submit" variant="outline">
            Выйти
          </Button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-sm flex-col gap-4 p-6">
      <h1 className="text-xl font-medium">Вход в Partimee</h1>
      <LoginForm initialError={notAdminError} />
    </main>
  );
}
