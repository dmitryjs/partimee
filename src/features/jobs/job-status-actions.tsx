"use client";

import { useActionState } from "react";

import {
  archiveJobAction,
  publishJobAction,
} from "@/app/admin/jobs/actions";
import { initialJobActionState } from "@/app/admin/jobs/action-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { JobStatus } from "@/features/jobs/types";

type JobStatusActionsProps = {
  jobId: string;
  status: JobStatus;
};

export function JobStatusActions({ jobId, status }: JobStatusActionsProps) {
  const publishBound = publishJobAction.bind(null, jobId);
  const archiveBound = archiveJobAction.bind(null, jobId);

  const [publishState, publishAction, publishPending] = useActionState(
    publishBound,
    initialJobActionState,
  );
  const [archiveState, archiveAction, archivePending] = useActionState(
    archiveBound,
    initialJobActionState,
  );

  const pending = publishPending || archivePending;
  const message = publishState.message || archiveState.message;
  const success = publishState.success || archiveState.success;

  if (status === "archived") {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      {message ? (
        <Alert variant={success ? "default" : "destructive"}>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}

      {status === "draft" ? (
        <Alert>
          <AlertDescription>
            Публикация доступна только вручную. Нужна хотя бы одна ссылка
            (apply_url или source_url). Просроченные вакансии опубликовать
            нельзя.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {status === "draft" ? (
          <form
            action={publishAction}
            onSubmit={(event) => {
              if (
                !window.confirm(
                  "Опубликовать вакансию? Она появится на публичной странице.",
                )
              ) {
                event.preventDefault();
              }
            }}
          >
            <Button type="submit" disabled={pending}>
              {publishPending ? "Публикация…" : "Опубликовать"}
            </Button>
          </form>
        ) : null}

        <form
          action={archiveAction}
          onSubmit={(event) => {
            if (
              !window.confirm(
                "Архивировать вакансию? Она исчезнет из публичной выдачи.",
              )
            ) {
              event.preventDefault();
            }
          }}
        >
          <Button type="submit" variant="outline" disabled={pending}>
            {archivePending ? "Архивация…" : "Архивировать"}
          </Button>
        </form>
      </div>
    </div>
  );
}
