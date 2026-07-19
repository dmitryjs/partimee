import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { JOB_SOURCE_TYPES } from "@/features/sources/schema";
import { SourceActiveToggle } from "@/features/sources/source-active-toggle";
import type { JobSourceType } from "@/features/sources/types";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { listSources } from "@/server/sources";

const PAGE_SIZE = 20;

type SearchParams = Promise<{
  query?: string;
  type?: string;
  active?: string;
  page?: string;
}>;

function formatDate(value: string | null): string {
  if (!value) {
    return "—";
  }
  return new Date(value).toLocaleString("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function buildHref(params: {
  query?: string;
  type?: string;
  active?: string;
  page: number;
}): string {
  const search = new URLSearchParams();
  if (params.query) {
    search.set("query", params.query);
  }
  if (params.type) {
    search.set("type", params.type);
  }
  if (params.active) {
    search.set("active", params.active);
  }
  if (params.page > 1) {
    search.set("page", String(params.page));
  }
  const qs = search.toString();
  return qs ? `/admin/sources?${qs}` : "/admin/sources";
}

function contactCell(url: string | null, handle: string | null): string {
  if (url) {
    return url;
  }
  if (handle) {
    return handle;
  }
  return "—";
}

export default async function AdminSourcesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const admin = await requireAdmin();
  const canManage = admin.role === "owner" || admin.role === "admin";

  const params = await searchParams;
  const query = params.query?.trim() || undefined;
  const type = JOB_SOURCE_TYPES.includes(params.type as JobSourceType)
    ? (params.type as JobSourceType)
    : undefined;
  const activeParam = params.active;
  const is_active =
    activeParam === "true"
      ? true
      : activeParam === "false"
        ? false
        : undefined;
  const activeFilter =
    is_active === true ? "true" : is_active === false ? "false" : undefined;

  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;

  const { data, count } = await listSources({
    query,
    type,
    is_active,
    limit: PAGE_SIZE,
    offset,
  });

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-medium">Источники</h1>
        {canManage ? (
          <Link
            href="/admin/sources/new"
            className={cn(buttonVariants({ variant: "default" }))}
          >
            Добавить источник
          </Link>
        ) : null}
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-48 flex-1 flex-col gap-1">
          <label htmlFor="query" className="text-sm font-medium">
            Поиск
          </label>
          <Input
            id="query"
            name="query"
            defaultValue={query ?? ""}
            placeholder="title, url или handle"
          />
        </div>
        <div className="flex w-40 flex-col gap-1">
          <label htmlFor="type" className="text-sm font-medium">
            Тип
          </label>
          <select
            id="type"
            name="type"
            defaultValue={type ?? ""}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
          >
            <option value="">Все</option>
            {JOB_SOURCE_TYPES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div className="flex w-40 flex-col gap-1">
          <label htmlFor="active" className="text-sm font-medium">
            Активность
          </label>
          <select
            id="active"
            name="active"
            defaultValue={activeFilter ?? ""}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
          >
            <option value="">Все</option>
            <option value="true">Активные</option>
            <option value="false">Отключённые</option>
          </select>
        </div>
        <Button type="submit" variant="outline">
          Применить
        </Button>
      </form>

      {data.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Источников пока нет.
          {canManage ? " Добавьте первый источник вручную." : null}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>URL / Handle</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Last checked</TableHead>
              <TableHead>Last error</TableHead>
              <TableHead>Created</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((source) => (
              <TableRow key={source.id}>
                <TableCell className="max-w-40 truncate font-medium">
                  {source.title}
                </TableCell>
                <TableCell>{source.type}</TableCell>
                <TableCell className="max-w-48 truncate text-sm">
                  {contactCell(source.url, source.handle)}
                </TableCell>
                <TableCell>
                  <Badge variant={source.is_active ? "default" : "outline"}>
                    {source.is_active ? "active" : "off"}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  {formatDate(source.last_checked_at)}
                </TableCell>
                <TableCell className="max-w-40 truncate text-sm text-destructive">
                  {source.last_error ?? "—"}
                </TableCell>
                <TableCell className="text-sm">
                  {formatDate(source.created_at)}
                </TableCell>
                <TableCell>
                  <div className="flex flex-col items-start gap-2">
                    <Link
                      href={`/admin/sources/${source.id}`}
                      className="text-sm underline-offset-4 hover:underline"
                    >
                      Открыть
                    </Link>
                    {canManage ? (
                      <SourceActiveToggle
                        sourceId={source.id}
                        isActive={source.is_active}
                      />
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {count > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-muted-foreground">
            Страница {safePage} из {totalPages} · всего {count}
          </p>
          <div className="flex gap-2">
            {safePage > 1 ? (
              <Link
                href={buildHref({
                  query,
                  type,
                  active: activeFilter,
                  page: safePage - 1,
                })}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                )}
              >
                Назад
              </Link>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Назад
              </Button>
            )}
            {safePage < totalPages ? (
              <Link
                href={buildHref({
                  query,
                  type,
                  active: activeFilter,
                  page: safePage + 1,
                })}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                )}
              >
                Вперёд
              </Link>
            ) : (
              <Button variant="outline" size="sm" disabled>
                Вперёд
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
