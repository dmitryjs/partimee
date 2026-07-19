"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";

import type { JobActionState } from "@/app/admin/jobs/action-state";
import {
  archiveJob,
  createJobDraft,
  publishJob,
  updateJob,
} from "@/server/jobs";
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

function formDataToJobFields(formData: FormData) {
  const skillsRaw = String(formData.get("skills") ?? "");
  const skills = skillsRaw
    .split(",")
    .map((skill) => skill.trim())
    .filter((skill) => skill.length > 0);

  return {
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

function toActionState(error: unknown): JobActionState {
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

export async function createJobAction(
  _prevState: JobActionState,
  formData: FormData,
): Promise<JobActionState> {
  try {
    const job = await createJobDraft(formDataToJobFields(formData));
    revalidatePath("/admin/jobs");
    redirect(`/admin/jobs/${job.id}`);
  } catch (error) {
    unstable_rethrow(error);
    return toActionState(error);
  }
}

export async function updateJobAction(
  jobId: string,
  _prevState: JobActionState,
  formData: FormData,
): Promise<JobActionState> {
  try {
    await updateJob(jobId, formDataToJobFields(formData));
    revalidatePath("/admin/jobs");
    revalidatePath(`/admin/jobs/${jobId}`);
    return {
      success: true,
      message: "Изменения сохранены.",
    };
  } catch (error) {
    unstable_rethrow(error);
    return toActionState(error);
  }
}

export async function publishJobAction(
  jobId: string,
  prevState: JobActionState,
  formData: FormData,
): Promise<JobActionState> {
  void prevState;
  void formData;
  try {
    await publishJob(jobId);
    revalidatePath("/admin/jobs");
    revalidatePath(`/admin/jobs/${jobId}`);
    return {
      success: true,
      message: "Вакансия опубликована.",
    };
  } catch (error) {
    unstable_rethrow(error);
    return toActionState(error);
  }
}

export async function archiveJobAction(
  jobId: string,
  prevState: JobActionState,
  formData: FormData,
): Promise<JobActionState> {
  void prevState;
  void formData;
  try {
    await archiveJob(jobId);
    revalidatePath("/admin/jobs");
    revalidatePath(`/admin/jobs/${jobId}`);
    return {
      success: true,
      message: "Вакансия архивирована.",
    };
  } catch (error) {
    unstable_rethrow(error);
    return toActionState(error);
  }
}
