import Link from "next/link";
import { redirect } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { SourceForm } from "@/features/sources/source-form";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";

export default async function NewSourcePage() {
  const admin = await requireAdmin();
  if (admin.role !== "owner" && admin.role !== "admin") {
    redirect("/admin/sources");
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-medium">Новый источник</h1>
        <Link
          href="/admin/sources"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          Назад
        </Link>
      </div>
      <SourceForm mode="create" />
    </div>
  );
}
