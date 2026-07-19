import Link from "next/link";
import { notFound } from "next/navigation";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import {
  ConvertRadarForm,
  type ConvertRadarFormDefaults,
} from "@/features/radar/convert-radar-form";
import { EMPLOYMENT_TYPES } from "@/features/jobs/schema";
import type { EmploymentType } from "@/features/jobs/types";
import { cn } from "@/lib/utils";
import { getRadarPostById } from "@/server/radar";

type PageProps = {
  params: Promise<{ id: string }>;
};

function resolveEmploymentType(
  value: string | null,
): EmploymentType | "" {
  if (
    value &&
    (EMPLOYMENT_TYPES as readonly string[]).includes(value)
  ) {
    return value as EmploymentType;
  }
  return "";
}

export default async function ConvertRadarPostPage({ params }: PageProps) {
  const { id } = await params;
  const post = await getRadarPostById(id);

  if (!post) {
    notFound();
  }

  const canConvert = post.status === "new";

  const defaults: ConvertRadarFormDefaults = {
    title: post.detected_role ?? "",
    company: post.detected_company ?? "",
    description: post.raw_text,
    employment_type: resolveEmploymentType(post.detected_employment_type),
    work_format: "unknown",
    level: "any",
    skills: post.detected_keywords ?? [],
    source_url: post.source_url,
    source_name: post.source?.title ?? null,
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-medium">Создать черновик из Radar</h1>
        <Link
          href="/admin/radar"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          Назад к Radar
        </Link>
      </div>

      {!canConvert ? (
        <Alert variant="destructive">
          <AlertTitle>Конвертация недоступна</AlertTitle>
          <AlertDescription>
            Пост уже обработан (статус: {post.status}
            {post.converted_job_id
              ? `). Можно открыть связанную вакансию.`
              : ")."}
            {post.converted_job_id ? (
              <>
                {" "}
                <Link
                  href={`/admin/jobs/${post.converted_job_id}`}
                  className="underline underline-offset-4"
                >
                  Открыть вакансию
                </Link>
              </>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <section className="flex max-w-3xl flex-col gap-3">
        <h2 className="text-sm font-medium">Исходный текст</h2>
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-muted/40 p-3 text-sm">
          {post.raw_text}
        </pre>
      </section>

      <section className="flex max-w-3xl flex-col gap-2 text-sm">
        <h2 className="font-medium">Найденные данные</h2>
        <dl className="grid gap-2 sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Роль</dt>
            <dd>{post.detected_role ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Компания</dt>
            <dd>{post.detected_company ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Тип занятости</dt>
            <dd>{post.detected_employment_type ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Confidence</dt>
            <dd>{post.confidence != null ? post.confidence : "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Источник</dt>
            <dd>
              {post.source
                ? `${post.source.title} (${post.source.type})`
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Keywords</dt>
            <dd>
              {post.detected_keywords.length > 0
                ? post.detected_keywords.join(", ")
                : "—"}
            </dd>
          </div>
        </dl>
      </section>

      {canConvert ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium">Форма черновика</h2>
          <ConvertRadarForm radarPostId={post.id} defaults={defaults} />
        </section>
      ) : null}
    </div>
  );
}
