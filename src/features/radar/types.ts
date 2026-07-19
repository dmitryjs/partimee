import type { Database } from "@/types/database";
import type { CreateJobInput } from "@/features/jobs/schema";

export type RadarPost = Database["public"]["Tables"]["radar_posts"]["Row"];
export type RadarPostStatus = Database["public"]["Enums"]["radar_post_status"];

export type RadarSourceSummary = Pick<
  Database["public"]["Tables"]["job_sources"]["Row"],
  "id" | "title" | "type"
>;

export type RadarPostWithSource = RadarPost & {
  source: RadarSourceSummary | null;
};

export type RadarPostListItem = Omit<RadarPost, "raw_text"> & {
  preview: string;
  source: RadarSourceSummary | null;
};

export type ConvertRadarPostInput = CreateJobInput & {
  radar_post_id: string;
};
