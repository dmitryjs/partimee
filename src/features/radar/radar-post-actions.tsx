"use client";

import { useActionState } from "react";
import Link from "next/link";

import {
  markRadarPostDuplicateAction,
  skipRadarPostAction,
} from "@/app/admin/radar/actions";
import { initialRadarActionState } from "@/app/admin/radar/action-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RadarPostStatus } from "@/features/radar/types";

type RadarPostActionsProps = {
  postId: string;
  status: RadarPostStatus;
  convertedJobId: string | null;
};

export function RadarPostActions({
  postId,
  status,
  convertedJobId,
}: RadarPostActionsProps) {
  const skipBound = skipRadarPostAction.bind(null, postId);
  const duplicateBound = markRadarPostDuplicateAction.bind(null, postId);

  const [skipState, skipAction, skipPending] = useActionState(
    skipBound,
    initialRadarActionState,
  );
  const [duplicateState, duplicateAction, duplicatePending] = useActionState(
    duplicateBound,
    initialRadarActionState,
  );

  const pending = skipPending || duplicatePending;
  const message = skipState.message || duplicateState.message;
  const success = skipState.success || duplicateState.success;

  if (status === "converted" && convertedJobId) {
    return (
      <Link
        href={`/admin/jobs/${convertedJobId}`}
        className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
      >
        Открыть вакансию
      </Link>
    );
  }

  if (status !== "new") {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      {message ? (
        <Alert variant={success ? "default" : "destructive"}>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <form
          action={skipAction}
          onSubmit={(event) => {
            if (!window.confirm("Пропустить этот пост?")) {
              event.preventDefault();
            }
          }}
        >
          <Button type="submit" variant="outline" size="sm" disabled={pending}>
            {skipPending ? "…" : "Пропустить"}
          </Button>
        </form>

        <form
          action={duplicateAction}
          onSubmit={(event) => {
            if (!window.confirm("Отметить пост как дубликат?")) {
              event.preventDefault();
            }
          }}
        >
          <Button type="submit" variant="outline" size="sm" disabled={pending}>
            {duplicatePending ? "…" : "Дубликат"}
          </Button>
        </form>

        <Link
          href={`/admin/radar/${postId}/convert`}
          className={cn(buttonVariants({ size: "sm" }))}
        >
          Создать вакансию
        </Link>
      </div>
    </div>
  );
}
