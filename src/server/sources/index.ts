import "server-only";

import {
  createSourceSchema,
  sourceFiltersSchema,
  sourceIdSchema,
  updateSourceSchema,
  type CreateSourceInput,
  type SourceFiltersInput,
  type UpdateSourceInput,
} from "@/features/sources/schema";
import type { JobSource } from "@/features/sources/types";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, type CurrentAdmin } from "@/server/auth";
import {
  AppError,
  DatabaseOperationError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";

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

function escapeIlike(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_")
    .replace(/,/g, " ");
}

function assertCanManageSources(admin: CurrentAdmin): void {
  if (admin.role !== "owner" && admin.role !== "admin") {
    throw new AppError("Недостаточно прав для изменения источников.", "FORBIDDEN");
  }
}

function toWritableFields(input: CreateSourceInput | UpdateSourceInput) {
  const payload: {
    title?: string;
    type?: CreateSourceInput["type"];
    url?: string | null;
    handle?: string | null;
    is_active?: boolean;
  } = {};

  if ("title" in input && input.title !== undefined) {
    payload.title = input.title;
  }
  if ("type" in input && input.type !== undefined) {
    payload.type = input.type;
  }
  if ("url" in input && input.url !== undefined) {
    payload.url = input.url;
  }
  if ("handle" in input && input.handle !== undefined) {
    payload.handle = input.handle;
  }
  if ("is_active" in input && input.is_active !== undefined) {
    payload.is_active = input.is_active;
  }

  return payload;
}

export async function listSources(
  filters: Partial<SourceFiltersInput> = {},
): Promise<{ data: JobSource[]; count: number }> {
  await requireAdmin();

  const parsed = parseOrThrow(sourceFiltersSchema.safeParse(filters));
  const supabase = await createClient();

  let query = supabase
    .from("job_sources")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(parsed.offset, parsed.offset + parsed.limit - 1);

  if (parsed.type) {
    query = query.eq("type", parsed.type);
  }

  if (parsed.is_active !== undefined) {
    query = query.eq("is_active", parsed.is_active);
  }

  if (parsed.query) {
    const pattern = `%${escapeIlike(parsed.query)}%`;
    query = query.or(
      `title.ilike.${pattern},url.ilike.${pattern},handle.ilike.${pattern}`,
    );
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

export async function getSourceById(id: string): Promise<JobSource | null> {
  await requireAdmin();
  parseOrThrow(sourceIdSchema.safeParse(id));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("job_sources")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new DatabaseOperationError();
  }

  return data;
}

export async function createSource(input: unknown): Promise<JobSource> {
  const admin = await requireAdmin();
  assertCanManageSources(admin);

  const parsed = parseOrThrow(createSourceSchema.safeParse(input));
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("job_sources")
    .insert({
      title: parsed.title,
      type: parsed.type,
      url: parsed.url,
      handle: parsed.handle,
      is_active: parsed.is_active,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new DatabaseOperationError();
  }

  return data;
}

export async function updateSource(
  id: string,
  input: unknown,
): Promise<JobSource> {
  const admin = await requireAdmin();
  assertCanManageSources(admin);
  parseOrThrow(sourceIdSchema.safeParse(id));

  const patch = parseOrThrow(updateSourceSchema.safeParse(input));
  const existing = await getSourceById(id);
  if (!existing) {
    throw new NotFoundError("Источник не найден.");
  }

  const merged = {
    title: patch.title ?? existing.title,
    type: patch.type ?? existing.type,
    url: patch.url !== undefined ? patch.url : existing.url,
    handle: patch.handle !== undefined ? patch.handle : existing.handle,
    is_active: patch.is_active ?? existing.is_active,
  };

  parseOrThrow(createSourceSchema.safeParse(merged));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("job_sources")
    .update(toWritableFields(merged))
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    throw new DatabaseOperationError();
  }

  return data;
}

export async function toggleSourceActive(
  id: string,
  isActive: boolean,
): Promise<JobSource> {
  const admin = await requireAdmin();
  assertCanManageSources(admin);
  parseOrThrow(sourceIdSchema.safeParse(id));

  if (typeof isActive !== "boolean") {
    throw new ValidationError("Некорректное значение is_active.");
  }

  const existing = await getSourceById(id);
  if (!existing) {
    throw new NotFoundError("Источник не найден.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("job_sources")
    .update({ is_active: isActive })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    throw new DatabaseOperationError();
  }

  return data;
}
