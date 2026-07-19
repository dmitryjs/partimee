"use client";

import { useActionState } from "react";

import { toggleSourceAction } from "@/app/admin/sources/actions";
import { initialSourceActionState } from "@/app/admin/sources/action-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

type SourceActiveToggleProps = {
  sourceId: string;
  isActive: boolean;
};

export function SourceActiveToggle({
  sourceId,
  isActive,
}: SourceActiveToggleProps) {
  const nextActive = !isActive;
  const bound = toggleSourceAction.bind(null, sourceId, nextActive);
  const [state, formAction, pending] = useActionState(
    bound,
    initialSourceActionState,
  );

  return (
    <div className="flex flex-col gap-1">
      {state.message && !state.success ? (
        <Alert variant="destructive">
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}
      <form action={formAction}>
        <Button
          type="submit"
          variant="outline"
          size="sm"
          disabled={pending}
        >
          {pending
            ? "…"
            : isActive
              ? "Отключить"
              : "Включить"}
        </Button>
      </form>
    </div>
  );
}
