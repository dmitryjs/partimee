import { z } from "zod";

import type { JobSourceType } from "@/features/sources/types";

export const JOB_SOURCE_TYPES = [
  "telegram",
  "rss",
  "website",
  "email",
  "manual",
] as const satisfies readonly JobSourceType[];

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
        .max(2000)
        .url()
        .refine(
          (url) => url.startsWith("http://") || url.startsWith("https://"),
          "URL must start with http:// or https://",
        ),
      z.null(),
    ]),
  );

function refineSourceFields(
  data: {
    type: JobSourceType;
    url: string | null;
    handle: string | null;
  },
  ctx: z.RefinementCtx,
) {
  if (data.type === "telegram" && !data.url && !data.handle) {
    ctx.addIssue({
      code: "custom",
      path: ["handle"],
      message: "Для Telegram нужен url или handle.",
    });
  }

  if ((data.type === "rss" || data.type === "website") && !data.url) {
    ctx.addIssue({
      code: "custom",
      path: ["url"],
      message: `Для ${data.type} обязателен url.`,
    });
  }
}

const sourceFieldsObject = z.object({
  title: z.string().trim().min(2).max(160),
  type: z.enum(JOB_SOURCE_TYPES),
  url: optionalHttpUrl,
  handle: optionalText(160),
  is_active: z.boolean(),
});

export const createSourceSchema = sourceFieldsObject.superRefine(
  refineSourceFields,
);

/** Partial patch; type/url/handle rules validated on merged row in the server layer. */
export const updateSourceSchema = sourceFieldsObject.partial();

export const sourceIdSchema = z.string().uuid();

export const sourceFiltersSchema = z.object({
  type: z.enum(JOB_SOURCE_TYPES).optional(),
  is_active: z.boolean().optional(),
  query: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

export type CreateSourceInput = z.infer<typeof createSourceSchema>;
export type UpdateSourceInput = z.infer<typeof updateSourceSchema>;
export type SourceFiltersInput = z.infer<typeof sourceFiltersSchema>;
