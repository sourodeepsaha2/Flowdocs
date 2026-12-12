import React, { Suspense } from "react";
import { WorkflowBuilderClient } from "@/components/workflows/WorkflowBuilderClient";
import { PageLoadingSkeleton } from "@/components/ui/LoadingSkeleton";

export default function WorkflowBuilderPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <PageLoadingSkeleton />
        </div>
      }
    >
      <WorkflowBuilderClient />
    </Suspense>
  );
}
