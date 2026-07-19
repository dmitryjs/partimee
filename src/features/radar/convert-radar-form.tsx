"use client";

import { useActionState } from "react";

import { convertRadarPostAction } from "@/app/admin/radar/actions";
import {
  initialRadarActionState,
  type RadarActionState,
} from "@/app/admin/radar/action-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  EMPLOYMENT_TYPES,
  JOB_LEVELS,
  WORK_FORMATS,
} from "@/features/jobs/schema";
import type { EmploymentType, JobLevel, WorkFormat } from "@/features/jobs/types";

export type ConvertRadarFormDefaults = {
  title: string;
  company: string;
  description: string;
  employment_type: EmploymentType | "";
  work_format: WorkFormat;
  level: JobLevel;
  skills: string[];
  source_url: string | null;
  source_name: string | null;
};

type ConvertRadarFormProps = {
  radarPostId: string;
  defaults: ConvertRadarFormDefaults;
};

function fieldError(
  state: RadarActionState,
  field: string,
): string | undefined {
  return state.fieldErrors?.[field]?.[0];
}

export function ConvertRadarForm({
  radarPostId,
  defaults,
}: ConvertRadarFormProps) {
  const [state, formAction, pending] = useActionState(
    convertRadarPostAction,
    initialRadarActionState,
  );

  return (
    <form action={formAction} className="flex max-w-2xl flex-col gap-4">
      <input type="hidden" name="radar_post_id" value={radarPostId} />

      {state.message ? (
        <Alert variant={state.success ? "default" : "destructive"}>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Заголовок</Label>
        <Input
          id="title"
          name="title"
          required
          disabled={pending}
          defaultValue={defaults.title}
          aria-invalid={Boolean(fieldError(state, "title"))}
        />
        {fieldError(state, "title") ? (
          <p className="text-sm text-destructive">{fieldError(state, "title")}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="company">Компания</Label>
        <Input
          id="company"
          name="company"
          required
          disabled={pending}
          defaultValue={defaults.company}
          aria-invalid={Boolean(fieldError(state, "company"))}
        />
        {fieldError(state, "company") ? (
          <p className="text-sm text-destructive">
            {fieldError(state, "company")}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="description">Описание</Label>
        <Textarea
          id="description"
          name="description"
          required
          disabled={pending}
          rows={10}
          defaultValue={defaults.description}
          aria-invalid={Boolean(fieldError(state, "description"))}
        />
        {fieldError(state, "description") ? (
          <p className="text-sm text-destructive">
            {fieldError(state, "description")}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="employment_type">Тип занятости</Label>
          <select
            id="employment_type"
            name="employment_type"
            required
            disabled={pending}
            defaultValue={defaults.employment_type}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
            aria-invalid={Boolean(fieldError(state, "employment_type"))}
          >
            {defaults.employment_type === "" ? (
              <option value="" disabled>
                Выберите…
              </option>
            ) : null}
            {EMPLOYMENT_TYPES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          {fieldError(state, "employment_type") ? (
            <p className="text-sm text-destructive">
              {fieldError(state, "employment_type")}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="work_format">Формат</Label>
          <select
            id="work_format"
            name="work_format"
            disabled={pending}
            defaultValue={defaults.work_format}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
          >
            {WORK_FORMATS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="level">Уровень</Label>
          <select
            id="level"
            name="level"
            disabled={pending}
            defaultValue={defaults.level}
            className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm"
          >
            {JOB_LEVELS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="location">Локация</Label>
        <Input id="location" name="location" disabled={pending} defaultValue="" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="budget_min">Бюджет от</Label>
          <Input
            id="budget_min"
            name="budget_min"
            type="number"
            min={0}
            step="any"
            disabled={pending}
            defaultValue=""
            aria-invalid={Boolean(fieldError(state, "budget_min"))}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="budget_max">Бюджет до</Label>
          <Input
            id="budget_max"
            name="budget_max"
            type="number"
            min={0}
            step="any"
            disabled={pending}
            defaultValue=""
            aria-invalid={Boolean(fieldError(state, "budget_max"))}
          />
          {fieldError(state, "budget_max") ? (
            <p className="text-sm text-destructive">
              {fieldError(state, "budget_max")}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="budget_currency">Валюта</Label>
          <Input
            id="budget_currency"
            name="budget_currency"
            disabled={pending}
            defaultValue=""
            placeholder="RUB"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="skills">Навыки (через запятую)</Label>
        <Input
          id="skills"
          name="skills"
          disabled={pending}
          defaultValue={defaults.skills.join(", ")}
          aria-invalid={Boolean(fieldError(state, "skills"))}
        />
        {fieldError(state, "skills") ? (
          <p className="text-sm text-destructive">
            {fieldError(state, "skills")}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="apply_url">Apply URL</Label>
          <Input
            id="apply_url"
            name="apply_url"
            type="url"
            disabled={pending}
            defaultValue=""
            aria-invalid={Boolean(fieldError(state, "apply_url"))}
          />
          {fieldError(state, "apply_url") ? (
            <p className="text-sm text-destructive">
              {fieldError(state, "apply_url")}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="source_url">Source URL</Label>
          <Input
            id="source_url"
            name="source_url"
            type="url"
            disabled={pending}
            defaultValue={defaults.source_url ?? ""}
            aria-invalid={Boolean(fieldError(state, "source_url"))}
          />
          {fieldError(state, "source_url") ? (
            <p className="text-sm text-destructive">
              {fieldError(state, "source_url")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="source_name">Источник</Label>
          <Input
            id="source_name"
            name="source_name"
            disabled={pending}
            defaultValue={defaults.source_name ?? ""}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="expires_at">Срок (expires_at)</Label>
          <Input
            id="expires_at"
            name="expires_at"
            type="datetime-local"
            disabled={pending}
            defaultValue=""
            aria-invalid={Boolean(fieldError(state, "expires_at"))}
          />
        </div>
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Создание…" : "Создать черновик"}
        </Button>
      </div>
    </form>
  );
}
