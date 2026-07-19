import "server-only";

import {
  createJobSchema,
  jobFiltersSchema,
  updateJobSchema,
  type CreateJobInput,
  type JobFiltersInput,
  type UpdateJobInput,
} from "@/features/jobs/schema";
import type { Job } from "@/features/jobs/types";
import { createSlug } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/server/auth";
import {
  ConflictError,
  DatabaseOperationError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function assertUuid(id: string): void {
  if (!UUID_RE.test(id)) {
    throw new ValidationError("Некорректный идентификатор.");
  }
}

function parseOrThrow<T>(
  result:
    | { success: true; data: T }
    | {
        success: false;
        error: {
          issues: { message: string; path: PropertyKey[] }[];
        };
      },
): T {
  if (!result.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const key = String(issue.path[0] ?? "_form");
      fieldErrors[key] ??= [];
      fieldErrors[key].push(issue.message);
    }
    const message = result.error.issues[0]?.message ?? "Некорректные данные.";
    throw new ValidationError(message, fieldErrors);
  }
  return result.data;
}

function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

function escapeIlike(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_")
    .replace(/,/g, " ");
}

function shortSuffix(): string {
  return Math.random().toString(36).slice(2, 6);
}

function assertPublishable(job: Job): void {
  const required = createJobSchema.safeParse({
    title: job.title,
    company: job.company,
    description: job.description,
    employment_type: job.employment_type,
    work_format: job.work_format,
    level: job.level,
    location: job.location,
    budget_min: job.budget_min,
    budget_max: job.budget_max,
    budget_currency: job.budget_currency,
    skills: job.skills,
    apply_url: job.apply_url,
    source_url: job.source_url,
    source_name: job.source_name,
    expires_at: job.expires_at,
  });

  if (!required.success) {
    throw new ValidationError("Вакансия не готова к публикации.");
  }

  if (!job.apply_url && !job.source_url) {
    throw new ValidationError(
      "Для публикации нужна хотя бы одна ссылка: apply_url или source_url.",
    );
  }

  if (job.expires_at) {
    const expiresAt = Date.parse(job.expires_at);
    if (!Number.isNaN(expiresAt) && expiresAt < Date.now()) {
      throw new ValidationError("Нельзя опубликовать просроченную вакансию.");
    }
  }
}

export async function listAdminJobs(
  filters: Partial<JobFiltersInput> = {},
): Promise<{ data: Job[]; count: number }> {
  await requireAdmin();

  const parsed = parseOrThrow(jobFiltersSchema.safeParse(filters));
  const supabase = await createClient();

  let query = supabase
    .from("jobs")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(parsed.offset, parsed.offset + parsed.limit - 1);

  if (parsed.status) {
    query = query.eq("status", parsed.status);
  }

  if (parsed.query) {
    const pattern = `%${escapeIlike(parsed.query)}%`;
    query = query.or(`title.ilike.${pattern},company.ilike.${pattern}`);
  }

  const { data, error, count } = await query;

  if (error) {
    throw new DatabaseOperationError();
  }

  return {
    data: data ?? [],
    count: count ?? 0,
  };
}

export async function getAdminJobById(id: string): Promise<Job | null> {
  await requireAdmin();
  assertUuid(id);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new DatabaseOperationError();
  }

  return data;
}

export async function createJobDraft(input: unknown): Promise<Job> {
  await requireAdmin();

  const parsed: CreateJobInput = parseOrThrow(createJobSchema.safeParse(input));
  const supabase = await createClient();
  const baseSlug = createSlug(parsed.title);

  let lastError: { code?: string } | null = null;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const slug =
      attempt === 0 ? baseSlug : `${baseSlug.slice(0, 95)}-${shortSuffix()}`;

    const { data, error } = await supabase
      .from("jobs")
      .insert({
        ...parsed,
        slug,
        status: "draft",
        published_at: null,
      })
      .select("*")
      .single();

    if (!error && data) {
      return data;
    }

    lastError = error;
    if (!isUniqueViolation(error)) {
      throw new DatabaseOperationError();
    }
  }

  if (isUniqueViolation(lastError)) {
    throw new ConflictError("Не удалось подобрать уникальный slug.");
  }

  throw new DatabaseOperationError();
}

export async function updateJob(id: string, input: unknown): Promise<Job> {
  await requireAdmin();
  assertUuid(id);

  const parsed: UpdateJobInput = parseOrThrow(updateJobSchema.safeParse(input));

  const supabase = await createClient();
  const { data: existing, error: existingError } = await supabase
    .from("jobs")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    throw new DatabaseOperationError();
  }

  if (!existing) {
    throw new NotFoundError("Вакансия не найдена.");
  }

  const { data, error } = await supabase
    .from("jobs")
    .update(parsed)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new DatabaseOperationError();
  }

  if (!data) {
    throw new NotFoundError("Вакансия не найдена.");
  }

  return data;
}

export async function publishJob(id: string): Promise<Job> {
  await requireAdmin();
  assertUuid(id);

  const existing = await getAdminJobById(id);
  if (!existing) {
    throw new NotFoundError("Вакансия не найдена.");
  }

  assertPublishable(existing);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .update({
      status: "published",
      published_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new DatabaseOperationError();
  }

  if (!data) {
    throw new NotFoundError("Вакансия не найдена.");
  }

  return data;
}

export async function archiveJob(id: string): Promise<Job> {
  await requireAdmin();
  assertUuid(id);

  const existing = await getAdminJobById(id);
  if (!existing) {
    throw new NotFoundError("Вакансия не найдена.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .update({ status: "archived" })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new DatabaseOperationError();
  }

  if (!data) {
    throw new NotFoundError("Вакансия не найдена.");
  }

  return data;
}

export type { CreateJobInput, JobFiltersInput, UpdateJobInput };
