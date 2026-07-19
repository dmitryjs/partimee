import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { SourceForm } from "@/features/sources/source-form";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { getSourceById } from "@/server/sources";

type PageProps = {
  params: Promise<{ id: string }>;
};

function formatDate(value: string | null): string {
  if (!value) {
    return "—";
  }
  return new Date(value).toLocaleString("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default async function SourceDetailPage({ params }: PageProps) {
  const admin = await requireAdmin();
  const canManage = admin.role === "owner" || admin.role === "admin";
  const { id } = await params;
  const source = await getSourceById(id);

  if (!source) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-medium">{source.title}</h1>
          <Badge variant={source.is_active ? "default" : "outline"}>
            {source.is_active ? "active" : "off"}
          </Badge>
          <Badge variant="secondary">{source.type}</Badge>
        </div>
        <Link
          href="/admin/sources"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          Назад
        </Link>
      </div>

      <section className="flex max-w-xl flex-col gap-2 text-sm">
        <h2 className="font-medium">Системные данные</h2>
        <dl className="grid gap-2 sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">last_checked_at</dt>
            <dd>{formatDate(source.last_checked_at)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">last_error</dt>
            <dd className={source.last_error ? "text-destructive" : undefined}>
              {source.last_error ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">created_at</dt>
            <dd>{formatDate(source.created_at)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">updated_at</dt>
            <dd>{formatDate(source.updated_at)}</dd>
          </div>
        </dl>
      </section>

      {canManage ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">Редактирование</h2>
          <SourceForm mode="edit" source={source} />
        </section>
      ) : (
        <section className="flex max-w-xl flex-col gap-2 text-sm">
          <h2 className="font-medium">Данные источника</h2>
          <p className="text-muted-foreground">
            Редактирование доступно только owner и admin.
          </p>
          <dl className="grid gap-2 sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">URL</dt>
              <dd className="break-all">{source.url ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Handle</dt>
              <dd>{source.handle ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Активен</dt>
              <dd>{source.is_active ? "да" : "нет"}</dd>
            </div>
          </dl>
        </section>
      )}
    </div>
  );
}
