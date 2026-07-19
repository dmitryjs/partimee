import "server-only";

import {
  convertRadarPostSchema,
  radarFiltersSchema,
  radarPostIdSchema,
  type ConvertRadarPostSchemaInput,
  type RadarFiltersInput,
} from "@/features/radar/schema";
import type {
  RadarPostListItem,
  RadarPostWithSource,
  RadarSourceSummary,
} from "@/features/radar/types";
import { createSlug } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import { requireAdmin } from "@/server/auth";
import {
  ConflictError,
  DatabaseOperationError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";

const PREVIEW_LENGTH = 200;

type RpcArgs = Database["public"]["Functions"]["convert_radar_post_to_job"]["Args"];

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

function shortSuffix(): string {
  return Math.random().toString(36).slice(2, 6);
}

function previewText(raw: string): string {
  const normalized = raw.trim().replace(/\s+/g, " ");
  if (normalized.length <= PREVIEW_LENGTH) {
    return normalized;
  }
  return `${normalized.slice(0, PREVIEW_LENGTH)}…`;
}

function mapSource(
  source:
    | RadarSourceSummary
    | RadarSourceSummary[]
    | null
    | undefined,
): RadarSourceSummary | null {
  if (!source) {
    return null;
  }
  if (Array.isArray(source)) {
    return source[0] ?? null;
  }
  return source;
}

function rpcErrorMessage(error: { message?: string } | null): string {
  return error?.message ?? "";
}

export async function listRadarPosts(
  filters: Partial<RadarFiltersInput> = {},
): Promise<{ data: RadarPostListItem[]; count: number }> {
  await requireAdmin();

  const parsed = parseOrThrow(radarFiltersSchema.safeParse(filters));
  const supabase = await createClient();

  let query = supabase
    .from("radar_posts")
    .select(
      `
      id,
      source_id,
      external_id,
      source_url,
      raw_text,
      content_hash,
      detected_keywords,
      detected_role,
      detected_employment_type,
      detected_budget,
      detected_company,
      confidence,
      status,
      converted_job_id,
      published_at,
      created_at,
      updated_at,
      job_sources ( id, title, type )
    `,
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(parsed.offset, parsed.offset + parsed.limit - 1);

  if (parsed.status) {
    query = query.eq("status", parsed.status);
  }

  if (parsed.source_id) {
    query = query.eq("source_id", parsed.source_id);
  }

  if (parsed.query) {
    const pattern = `%${escapeIlike(parsed.query)}%`;
    query = query.or(
      `raw_text.ilike.${pattern},detected_role.ilike.${pattern},detected_company.ilike.${pattern}`,
    );
  }

  const { data, error, count } = await query;

  if (error) {
    throw new DatabaseOperationError();
  }

  const items: RadarPostListItem[] = (data ?? []).map((row) => {
    const { raw_text, job_sources, ...rest } = row;
    return {
      ...rest,
      preview: previewText(raw_text),
      source: mapSource(job_sources),
    };
  });

  return {
    data: items,
    count: count ?? 0,
  };
}

export async function getRadarPostById(
  id: string,
): Promise<RadarPostWithSource | null> {
  await requireAdmin();
  parseOrThrow(radarPostIdSchema.safeParse(id));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("radar_posts")
    .select(
      `
      *,
      job_sources ( id, title, type )
    `,
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new DatabaseOperationError();
  }

  if (!data) {
    return null;
  }

  const { job_sources, ...post } = data;
  return {
    ...post,
    source: mapSource(job_sources),
  };
}

export async function skipRadarPost(id: string): Promise<void> {
  await requireAdmin();
  parseOrThrow(radarPostIdSchema.safeParse(id));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("radar_posts")
    .update({ status: "skipped" })
    .eq("id", id)
    .eq("status", "new")
    .select("id")
    .maybeSingle();

  if (error) {
    throw new DatabaseOperationError();
  }

  if (!data) {
    throw new ConflictError("Пост уже обработан или не найден.");
  }
}

export async function markRadarPostDuplicate(id: string): Promise<void> {
  await requireAdmin();
  parseOrThrow(radarPostIdSchema.safeParse(id));

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("radar_posts")
    .update({ status: "duplicate" })
    .eq("id", id)
    .eq("status", "new")
    .select("id")
    .maybeSingle();

  if (error) {
    throw new DatabaseOperationError();
  }

  if (!data) {
    throw new ConflictError("Пост уже обработан или не найден.");
  }
}

export async function convertRadarPostToDraft(
  input: unknown,
): Promise<{ jobId: string }> {
  await requireAdmin();

  const parsed: ConvertRadarPostSchemaInput = parseOrThrow(
    convertRadarPostSchema.safeParse(input),
  );

  const existing = await getRadarPostById(parsed.radar_post_id);
  if (!existing) {
    throw new NotFoundError("Radar-пост не найден.");
  }

  if (existing.status !== "new") {
    throw new ConflictError("Конвертировать можно только посты со статусом new.");
  }

  const supabase = await createClient();
  const baseSlug = createSlug(parsed.title);

  let lastMessage = "";

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const slug =
      attempt === 0 ? baseSlug : `${baseSlug.slice(0, 95)}-${shortSuffix()}`;

    const args = {
      p_radar_post_id: parsed.radar_post_id,
      p_title: parsed.title,
      p_slug: slug,
      p_company: parsed.company,
      p_description: parsed.description,
      p_employment_type: parsed.employment_type,
      p_work_format: parsed.work_format,
      p_location: parsed.location,
      p_budget_min: parsed.budget_min,
      p_budget_max: parsed.budget_max,
      p_budget_currency: parsed.budget_currency,
      p_skills: parsed.skills,
      p_level: parsed.level,
      p_apply_url: parsed.apply_url,
      p_source_url: parsed.source_url,
      p_source_name: parsed.source_name,
      p_expires_at: parsed.expires_at,
    } as RpcArgs;

    const { data, error } = await supabase.rpc(
      "convert_radar_post_to_job",
      args,
    );

    if (!error && data) {
      return { jobId: data };
    }

    lastMessage = rpcErrorMessage(error);

    if (lastMessage.includes("Slug already taken")) {
      continue;
    }

    if (lastMessage.includes("Radar post already processed")) {
      throw new ConflictError("Radar-пост уже обработан.");
    }

    if (lastMessage.includes("Radar post not found")) {
      throw new NotFoundError("Radar-пост не найден.");
    }

    if (lastMessage.includes("Access denied")) {
      throw new ValidationError("Нет доступа.");
    }

    throw new DatabaseOperationError();
  }

  if (lastMessage.includes("Slug already taken")) {
    throw new ConflictError("Не удалось подобрать уникальный slug.");
  }

  throw new DatabaseOperationError();
}
