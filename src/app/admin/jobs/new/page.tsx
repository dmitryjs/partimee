import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { JobForm } from "@/features/jobs/job-form";
import { cn } from "@/lib/utils";

export default function AdminNewJobPage() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-medium">Новая вакансия</h1>
        <Link
          href="/admin/jobs"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          К списку
        </Link>
      </div>
      <JobForm mode="create" />
    </div>
  );
}
