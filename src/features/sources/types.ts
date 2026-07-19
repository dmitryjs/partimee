import type { Database } from "@/types/database";

export type JobSource = Database["public"]["Tables"]["job_sources"]["Row"];
export type JobSourceInsert =
  Database["public"]["Tables"]["job_sources"]["Insert"];
export type JobSourceUpdate =
  Database["public"]["Tables"]["job_sources"]["Update"];
export type JobSourceType = Database["public"]["Enums"]["job_source_type"];
