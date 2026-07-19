import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { JobForm } from "@/features/jobs/job-form";
import { JobStatusActions } from "@/features/jobs/job-status-actions";
import { cn } from "@/lib/utils";
import { getAdminJobById } from "@/server/jobs";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminEditJobPage({ params }: PageProps) {
  const { id } = await params;
  const job = await getAdminJobById(id);

  if (!job) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-medium">Редактирование</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge>{job.status}</Badge>
            <span className="text-muted-foreground">slug: {job.slug}</span>
          </div>
        </div>
        <Link
          href="/admin/jobs"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          К списку
        </Link>
      </div>

      <JobStatusActions jobId={job.id} status={job.status} />

      <Separator />

      <JobForm mode="edit" job={job} />
    </div>
  );
}
