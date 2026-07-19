import { z } from "zod";

import { createJobSchema } from "@/features/jobs/schema";
import type { RadarPostStatus } from "@/features/radar/types";

export const RADAR_POST_STATUSES = [
  "new",
  "skipped",
  "converted",
  "duplicate",
] as const satisfies readonly RadarPostStatus[];

export const radarPostIdSchema = z.string().uuid();

export const radarFiltersSchema = z.object({
  status: z.enum(RADAR_POST_STATUSES).optional(),
  query: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  source_id: z.string().uuid().optional(),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

/** Same field rules as createJobSchema; slug/status are never accepted. */
export const convertRadarPostSchema = z.intersection(
  z.object({
    radar_post_id: radarPostIdSchema,
  }),
  createJobSchema,
);

export type RadarFiltersInput = z.infer<typeof radarFiltersSchema>;
export type ConvertRadarPostSchemaInput = z.infer<typeof convertRadarPostSchema>;
