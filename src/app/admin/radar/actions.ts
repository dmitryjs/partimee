"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";

import type { RadarActionState } from "@/app/admin/radar/action-state";
import {
  convertRadarPostToDraft,
  markRadarPostDuplicate,
  skipRadarPost,
} from "@/server/radar";
import {
  AppError,
  ConflictError,
  DatabaseOperationError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";

function emptyToNull(value: FormDataEntryValue | null): string | null {
  if (value === null) {
    return null;
  }
  const text = String(value).trim();
  return text.length === 0 ? null : text;
}

function parseOptionalNumber(value: FormDataEntryValue | null): number | null {
  const text = emptyToNull(value);
  if (text === null) {
    return null;
  }
  const number = Number(text);
  return Number.isFinite(number) ? number : Number.NaN;
}

function formDataToConvertFields(formData: FormData) {
  const skillsRaw = String(formData.get("skills") ?? "");
  const skills = skillsRaw
    .split(",")
    .map((skill) => skill.trim())
    .filter((skill) => skill.length > 0);

  return {
    radar_post_id: String(formData.get("radar_post_id") ?? ""),
    title: String(formData.get("title") ?? ""),
    company: String(formData.get("company") ?? ""),
    description: String(formData.get("description") ?? ""),
    employment_type: String(formData.get("employment_type") ?? ""),
    work_format: String(formData.get("work_format") ?? "unknown"),
    level: String(formData.get("level") ?? "any"),
    location: emptyToNull(formData.get("location")),
    budget_min: parseOptionalNumber(formData.get("budget_min")),
    budget_max: parseOptionalNumber(formData.get("budget_max")),
    budget_currency: emptyToNull(formData.get("budget_currency")),
    skills,
    apply_url: emptyToNull(formData.get("apply_url")),
    source_url: emptyToNull(formData.get("source_url")),
    source_name: emptyToNull(formData.get("source_name")),
    expires_at: emptyToNull(formData.get("expires_at")),
  };
}

function toActionState(error: unknown): RadarActionState {
  if (error instanceof ValidationError) {
    return {
      success: false,
      message: error.message,
      fieldErrors: error.fieldErrors,
    };
  }

  if (
    error instanceof ConflictError ||
    error instanceof NotFoundError ||
    error instanceof DatabaseOperationError ||
    error instanceof AppError
  ) {
    return {
      success: false,
      message: error.message,
    };
  }

  return {
    success: false,
    message: "Не удалось выполнить операцию.",
  };
}

export async function skipRadarPostAction(
  postId: string,
  _prevState: RadarActionState,
  formData: FormData,
): Promise<RadarActionState> {
  void formData;
  try {
    await skipRadarPost(postId);
    revalidatePath("/admin/radar");
    return {
      success: true,
      message: "Пост пропущен.",
    };
  } catch (error) {
    unstable_rethrow(error);
    return toActionState(error);
  }
}

export async function markRadarPostDuplicateAction(
  postId: string,
  _prevState: RadarActionState,
  formData: FormData,
): Promise<RadarActionState> {
  void formData;
  try {
    await markRadarPostDuplicate(postId);
    revalidatePath("/admin/radar");
    return {
      success: true,
      message: "Пост отмечен как дубликат.",
    };
  } catch (error) {
    unstable_rethrow(error);
    return toActionState(error);
  }
}

export async function convertRadarPostAction(
  _prevState: RadarActionState,
  formData: FormData,
): Promise<RadarActionState> {
  try {
    const { jobId } = await convertRadarPostToDraft(
      formDataToConvertFields(formData),
    );
    revalidatePath("/admin/radar");
    revalidatePath("/admin/jobs");
    redirect(`/admin/jobs/${jobId}`);
  } catch (error) {
    unstable_rethrow(error);
    return toActionState(error);
  }
}
