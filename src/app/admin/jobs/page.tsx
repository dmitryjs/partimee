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
import { JOB_STATUSES } from "@/features/jobs/schema";
import type { JobStatus } from "@/features/jobs/types";
import { cn } from "@/lib/utils";
import { listAdminJobs } from "@/server/jobs";

const PAGE_SIZE = 20;

type SearchParams = Promise<{
  query?: string;
  status?: string;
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

function statusVariant(
  status: JobStatus,
): "default" | "secondary" | "outline" {
  if (status === "published") {
    return "default";
  }
  if (status === "draft") {
    return "secondary";
  }
  return "outline";
}

function buildHref(params: {
  query?: string;
  status?: string;
  page: number;
}): string {
  const search = new URLSearchParams();
  if (params.query) {
    search.set("query", params.query);
  }
  if (params.status) {
    search.set("status", params.status);
  }
  if (params.page > 1) {
    search.set("page", String(params.page));
  }
  const qs = search.toString();
  return qs ? `/admin/jobs?${qs}` : "/admin/jobs";
}

export default async function AdminJobsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const query = params.query?.trim() || undefined;
  const status = JOB_STATUSES.includes(params.status as JobStatus)
    ? (params.status as JobStatus)
    : undefined;
  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;

  const { data, count } = await listAdminJobs({
    query,
    status,
    limit: PAGE_SIZE,
    offset,
  });

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-medium">Вакансии</h1>
        <Link
          href="/admin/jobs/new"
          className={cn(buttonVariants({ variant: "default" }))}
        >
          Новая вакансия
        </Link>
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
            placeholder="title или company"
          />
        </div>
        <div className="flex w-40 flex-col gap-1">
          <label htmlFor="status" className="text-sm font-medium">
            Статус
          </label>
          <select
            id="status"
            name="status"
            defaultValue={status ?? ""}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
          >
            <option value="">Все</option>
            {JOB_STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <Button type="submit" variant="outline">
          Применить
        </Button>
      </form>

      {data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Вакансий пока нет</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Published</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((job) => (
              <TableRow key={job.id}>
                <TableCell className="max-w-48 truncate font-medium">
                  {job.title}
                </TableCell>
                <TableCell className="max-w-32 truncate">{job.company}</TableCell>
                <TableCell>{job.employment_type}</TableCell>
                <TableCell>
                  <Badge variant={statusVariant(job.status)}>{job.status}</Badge>
                </TableCell>
                <TableCell>{formatDate(job.created_at)}</TableCell>
                <TableCell>{formatDate(job.published_at)}</TableCell>
                <TableCell>
                  <Link
                    href={`/admin/jobs/${job.id}`}
                    className="text-sm underline-offset-4 hover:underline"
                  >
                    Открыть
                  </Link>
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
                  status,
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
                  status,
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
