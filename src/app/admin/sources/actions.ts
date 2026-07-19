"use server";

import { revalidatePath } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";

import type { SourceActionState } from "@/app/admin/sources/action-state";
import {
  createSource,
  toggleSourceActive,
  updateSource,
} from "@/server/sources";
import {
  AppError,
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

function formDataToSourceFields(formData: FormData) {
  const isActiveRaw = formData.get("is_active");
  const is_active =
    isActiveRaw === "on" ||
    isActiveRaw === "true" ||
    isActiveRaw === "1";

  return {
    title: String(formData.get("title") ?? ""),
    type: String(formData.get("type") ?? ""),
    url: emptyToNull(formData.get("url")),
    handle: emptyToNull(formData.get("handle")),
    is_active,
  };
}

function toActionState(error: unknown): SourceActionState {
  if (error instanceof ValidationError) {
    return {
      success: false,
      message: error.message,
      fieldErrors: error.fieldErrors,
    };
  }

  if (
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

export async function createSourceAction(
  _prevState: SourceActionState,
  formData: FormData,
): Promise<SourceActionState> {
  try {
    const source = await createSource(formDataToSourceFields(formData));
    revalidatePath("/admin/sources");
    redirect(`/admin/sources/${source.id}`);
  } catch (error) {
    unstable_rethrow(error);
    return toActionState(error);
  }
}

export async function updateSourceAction(
  sourceId: string,
  _prevState: SourceActionState,
  formData: FormData,
): Promise<SourceActionState> {
  try {
    await updateSource(sourceId, formDataToSourceFields(formData));
    revalidatePath("/admin/sources");
    revalidatePath(`/admin/sources/${sourceId}`);
    return {
      success: true,
      message: "Изменения сохранены.",
    };
  } catch (error) {
    unstable_rethrow(error);
    return toActionState(error);
  }
}

export async function toggleSourceAction(
  sourceId: string,
  isActive: boolean,
  _prevState: SourceActionState,
  formData: FormData,
): Promise<SourceActionState> {
  void formData;
  try {
    await toggleSourceActive(sourceId, isActive);
    revalidatePath("/admin/sources");
    revalidatePath(`/admin/sources/${sourceId}`);
    return {
      success: true,
      message: isActive ? "Источник включён." : "Источник отключён.",
    };
  } catch (error) {
    unstable_rethrow(error);
    return toActionState(error);
  }
}
