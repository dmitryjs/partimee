import type { Database } from "@/types/database";

export type Job = Database["public"]["Tables"]["jobs"]["Row"];
export type JobInsert = Database["public"]["Tables"]["jobs"]["Insert"];
export type JobUpdate = Database["public"]["Tables"]["jobs"]["Update"];

export type EmploymentType = Database["public"]["Enums"]["employment_type"];
export type WorkFormat = Database["public"]["Enums"]["work_format"];
export type JobLevel = Database["public"]["Enums"]["job_level"];
export type JobStatus = Database["public"]["Enums"]["job_status"];
