import { z } from "zod";

import type {
  EmploymentType,
  JobLevel,
  JobStatus,
  WorkFormat,
} from "@/features/jobs/types";

export const EMPLOYMENT_TYPES = [
  "part_time",
  "project",
  "freelance",
  "contract",
  "internship",
] as const satisfies readonly EmploymentType[];

export const WORK_FORMATS = [
  "remote",
  "hybrid",
  "office",
  "unknown",
] as const satisfies readonly WorkFormat[];

export const JOB_LEVELS = [
  "intern",
  "junior",
  "middle",
  "senior",
  "lead",
  "any",
] as const satisfies readonly JobLevel[];

export const JOB_STATUSES = [
  "draft",
  "published",
  "archived",
] as const satisfies readonly JobStatus[];

const optionalText = (max: number) =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
      if (value === null || value === undefined) {
        return null;
      }
      const trimmed = value.trim();
      return trimmed.length === 0 ? null : trimmed;
    })
    .pipe(z.union([z.string().max(max), z.null()]));

const optionalHttpUrl = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value) => {
    if (value === null || value === undefined) {
      return null;
    }
    const trimmed = value.trim();
    return trimmed.length === 0 ? null : trimmed;
  })
  .pipe(
    z.union([
      z
        .string()
        .url()
        .refine(
          (url) => url.startsWith("http://") || url.startsWith("https://"),
          "URL must start with http:// or https://",
        ),
      z.null(),
    ]),
  );

const optionalBudget = z
  .union([z.number(), z.null(), z.undefined()])
  .transform((value) => (value === undefined ? null : value))
  .pipe(z.union([z.number().min(0), z.null()]));

const skillsSchema = z
  .array(z.string())
  .default([])
  .transform((skills) => {
    const normalized = skills
      .map((skill) => skill.trim())
      .filter((skill) => skill.length > 0);
    return [...new Set(normalized)];
  })
  .pipe(z.array(z.string().max(60)).max(30));

const jobFieldsObject = z.object({
  title: z.string().trim().min(2).max(160),
  company: z.string().trim().min(2).max(120),
  description: z.string().trim().min(20).max(30_000),
  employment_type: z.enum(EMPLOYMENT_TYPES),
  work_format: z.enum(WORK_FORMATS).default("unknown"),
  level: z.enum(JOB_LEVELS).default("any"),
  location: optionalText(160),
  budget_min: optionalBudget,
  budget_max: optionalBudget,
  budget_currency: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
      if (value === null || value === undefined) {
        return null;
      }
      const trimmed = value.trim();
      return trimmed.length === 0 ? null : trimmed.toUpperCase();
    })
    .pipe(z.union([z.string().max(12), z.null()])),
  skills: skillsSchema,
  apply_url: optionalHttpUrl,
  source_url: optionalHttpUrl,
  source_name: optionalText(120),
  expires_at: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
      if (value === null || value === undefined) {
        return null;
      }
      const trimmed = value.trim();
      return trimmed.length === 0 ? null : trimmed;
    })
    .pipe(
      z.union([
        z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
          message: "Invalid ISO date",
        }),
        z.null(),
      ]),
    ),
});

function refineBudgetRange(
  data: {
    budget_min?: number | null;
    budget_max?: number | null;
  },
  ctx: z.RefinementCtx,
) {
  if (
    data.budget_min != null &&
    data.budget_max != null &&
    data.budget_max < data.budget_min
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["budget_max"],
      message: "budget_max must be greater than or equal to budget_min",
    });
  }
}

/** User input for creating a draft. Status is never accepted from the client. */
export const createJobSchema = jobFieldsObject.superRefine(refineBudgetRange);

export const updateJobSchema = jobFieldsObject
  .partial()
  .superRefine(refineBudgetRange);

export const jobFiltersSchema = z.object({
  status: z.enum(JOB_STATUSES).optional(),
  query: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateJobInput = z.infer<typeof updateJobSchema>;
export type JobFiltersInput = z.infer<typeof jobFiltersSchema>;
