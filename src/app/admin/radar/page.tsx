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
import { RadarPostActions } from "@/features/radar/radar-post-actions";
import { RADAR_POST_STATUSES } from "@/features/radar/schema";
import type { RadarPostStatus } from "@/features/radar/types";
import { cn } from "@/lib/utils";
import { listRadarPosts } from "@/server/radar";

const PAGE_SIZE = 20;

type SearchParams = Promise<{
  query?: string;
  status?: string;
  page?: string;
}>;

function formatDate(value: string): string {
  return new Date(value).toLocaleString("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function statusVariant(
  status: RadarPostStatus,
): "default" | "secondary" | "outline" {
  if (status === "new") {
    return "default";
  }
  if (status === "converted") {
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
  return qs ? `/admin/radar?${qs}` : "/admin/radar";
}

export default async function AdminRadarPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const query = params.query?.trim() || undefined;
  const status = RADAR_POST_STATUSES.includes(params.status as RadarPostStatus)
    ? (params.status as RadarPostStatus)
    : undefined;
  const page = Math.max(1, Number(params.page) || 1);
  const offset = (page - 1) * PAGE_SIZE;

  const { data, count } = await listRadarPosts({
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
        <h1 className="text-xl font-medium">Radar</h1>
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
            placeholder="текст, роль или компания"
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
            {RADAR_POST_STATUSES.map((value) => (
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
        <p className="text-sm text-muted-foreground">
          Radar-постов пока нет. Collectors и импорт появятся позже.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Preview</TableHead>
              <TableHead>Источник</TableHead>
              <TableHead>Роль</TableHead>
              <TableHead>Тип</TableHead>
              <TableHead>Компания</TableHead>
              <TableHead>Conf.</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead>Дата</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((post) => (
              <TableRow key={post.id}>
                <TableCell className="max-w-64 text-sm">
                  <p className="line-clamp-3 whitespace-pre-wrap">
                    {post.preview}
                  </p>
                </TableCell>
                <TableCell className="max-w-32 truncate text-sm">
                  {post.source ? (
                    <span title={post.source.type}>{post.source.title}</span>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell className="max-w-32 truncate text-sm">
                  {post.detected_role ?? "—"}
                </TableCell>
                <TableCell className="text-sm">
                  {post.detected_employment_type ?? "—"}
                </TableCell>
                <TableCell className="max-w-28 truncate text-sm">
                  {post.detected_company ?? "—"}
                </TableCell>
                <TableCell className="text-sm">
                  {post.confidence != null ? post.confidence : "—"}
                </TableCell>
                <TableCell>
                  <Badge variant={statusVariant(post.status)}>
                    {post.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  {formatDate(post.created_at)}
                </TableCell>
                <TableCell>
                  <RadarPostActions
                    postId={post.id}
                    status={post.status}
                    convertedJobId={post.converted_job_id}
                  />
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
