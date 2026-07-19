"use client";

import { useActionState, useState } from "react";

import {
  createSourceAction,
  updateSourceAction,
} from "@/app/admin/sources/actions";
import {
  initialSourceActionState,
  type SourceActionState,
} from "@/app/admin/sources/action-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { JOB_SOURCE_TYPES } from "@/features/sources/schema";
import type { JobSource, JobSourceType } from "@/features/sources/types";

type SourceFormProps =
  | {
      mode: "create";
      source?: undefined;
    }
  | {
      mode: "edit";
      source: JobSource;
    };

function fieldError(
  state: SourceActionState,
  field: string,
): string | undefined {
  return state.fieldErrors?.[field]?.[0];
}

function hintForType(type: JobSourceType): string {
  switch (type) {
    case "telegram":
      return "Нужен url или handle (например @channel).";
    case "rss":
    case "website":
      return "Обязателен url (http/https).";
    case "email":
      return "Handle может быть email-адресом. Url необязателен.";
    case "manual":
      return "Url и handle необязательны.";
    default:
      return "";
  }
}

export function SourceForm({ mode, source }: SourceFormProps) {
  const boundAction =
    mode === "edit"
      ? updateSourceAction.bind(null, source.id)
      : createSourceAction;

  const [state, formAction, pending] = useActionState(
    boundAction,
    initialSourceActionState,
  );

  const [type, setType] = useState<JobSourceType>(
    source?.type ?? "manual",
  );

  return (
    <form action={formAction} className="flex max-w-xl flex-col gap-4">
      {state.message ? (
        <Alert variant={state.success ? "default" : "destructive"}>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Название</Label>
        <Input
          id="title"
          name="title"
          required
          disabled={pending}
          defaultValue={source?.title ?? ""}
          aria-invalid={Boolean(fieldError(state, "title"))}
        />
        {fieldError(state, "title") ? (
          <p className="text-sm text-destructive">{fieldError(state, "title")}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="type">Тип</Label>
        <select
          id="type"
          name="type"
          required
          disabled={pending}
          value={type}
          onChange={(event) => setType(event.target.value as JobSourceType)}
          className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
        >
          {JOB_SOURCE_TYPES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted-foreground">{hintForType(type)}</p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="url">URL</Label>
        <Input
          id="url"
          name="url"
          type="url"
          disabled={pending}
          defaultValue={source?.url ?? ""}
          placeholder="https://"
          aria-invalid={Boolean(fieldError(state, "url"))}
        />
        {fieldError(state, "url") ? (
          <p className="text-sm text-destructive">{fieldError(state, "url")}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="handle">Handle</Label>
        <Input
          id="handle"
          name="handle"
          disabled={pending}
          defaultValue={source?.handle ?? ""}
          placeholder={type === "telegram" ? "@channel" : type === "email" ? "jobs@example.com" : ""}
          aria-invalid={Boolean(fieldError(state, "handle"))}
        />
        {fieldError(state, "handle") ? (
          <p className="text-sm text-destructive">
            {fieldError(state, "handle")}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <input
          id="is_active"
          name="is_active"
          type="checkbox"
          value="true"
          disabled={pending}
          defaultChecked={source?.is_active ?? true}
          className="size-4 rounded border border-input"
        />
        <Label htmlFor="is_active">Активен</Label>
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending
            ? "Сохранение…"
            : mode === "create"
              ? "Создать источник"
              : "Сохранить"}
        </Button>
      </div>
    </form>
  );
}
