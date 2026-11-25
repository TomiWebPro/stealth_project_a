import { useJobs, useOperations } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { findNavItem } from "../../navigation/routes";
import { PageHeader } from "../../layout/AppLayout";
import { useUiStore } from "../../stores/uiStore";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { EventCalendarPanel } from "./EventCalendarPanel";
import { EventDomainOverviewPanel } from "./EventDomainOverviewPanel";
import { EventFeedPanel } from "./EventFeedPanel";
import { EventOverviewPanel } from "./EventOverviewPanel";
import { EventStatsPanel } from "./EventStatsPanel";
import { JobCalendarPanel } from "./JobCalendarPanel";
import { JobDomainOverviewPanel } from "./JobDomainOverviewPanel";
import { JobFeedPanel } from "./JobFeedPanel";
import { JobEventStreamPanel } from "./JobEventStreamPanel";
import { JobLogConsole } from "./JobLogConsole";
import { JobOverviewPanel } from "./JobOverviewPanel";
import { JobQueuePanel } from "./JobQueuePanel";
import { JobStatsPanel } from "./JobStatsPanel";
import { JobsPanel } from "./JobsPanel";
import { WorkspaceEventBoardPanel } from "./WorkspaceEventBoardPanel";
import { WorkspaceJobBoardPanel } from "./WorkspaceJobBoardPanel";
import { WorkspaceOrchestrationBoardPanel } from "./WorkspaceOrchestrationBoardPanel";
import { WorkspaceRetryBoardPanel } from "./WorkspaceRetryBoardPanel";
import { OrchestrationCalendarPanel } from "./OrchestrationCalendarPanel";
import { OrchestrationFeedPanel } from "./OrchestrationFeedPanel";
import { OrchestrationOverviewPanel } from "./OrchestrationOverviewPanel";
import { OrchestrationStatsPanel } from "./OrchestrationStatsPanel";
import { PlanOverviewPanel } from "./PlanOverviewPanel";
import { RunOverviewPanel } from "./RunOverviewPanel";
import { RetryCalendarPanel } from "./RetryCalendarPanel";
import { RetryDomainOverviewPanel } from "./RetryDomainOverviewPanel";
import { RetryFeedPanel } from "./RetryFeedPanel";
import { RetryOverviewPanel } from "./RetryOverviewPanel";
import { RetryStatsPanel } from "./RetryStatsPanel";
import { OperationExecutionStatsPanel } from "../operations/OperationExecutionStatsPanel";
import { OperationDomainOverviewPanel } from "../operations/OperationDomainOverviewPanel";
import { OperationFeedPanel } from "../operations/OperationFeedPanel";
import { OperationJobFeedPanel } from "../operations/OperationJobFeedPanel";
import { OperationOverviewPanel } from "../operations/OperationOverviewPanel";
import { OperationStatsPanel } from "../operations/OperationStatsPanel";
import { WorkspaceOperationBoardPanel } from "../operations/WorkspaceOperationBoardPanel";

/**
 * Global tasks/jobs screen for routes without a dedicated Phase 1b view.
 * Renders jobs from `useJobs` with all five statuses, progress, and retry.
 */
export function JobsScreen() {
  const activeRoute = useUiStore((state) => state.activeRoute);
  const item = findNavItem(activeRoute);
  const { data, isPending, isError, error, refetch } = useJobs();
  const { data: operationCatalog } = useOperations();

  return (
    <div className="space-y-6">
      <PageHeader
        title={item?.label ?? "Tasks"}
        description={
          item?.description
            ? `${item.description} · Global jobs and task status.`
            : "Global jobs and task status."
        }
        actions={
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        }
      />

      {isPending ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading jobs">
          <Skeleton className="h-24" />
          <Skeleton className="h-64" />
        </div>
      ) : null}

      {isError ? (
        <Card className="p-6">
          <EmptyState
            title="Could not load jobs"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        </Card>
      ) : null}

      <JobStatsPanel
        title="Global job execution stats"
        description="Authoritative workspace-wide lifecycle, outcome and timing metrics."
      />

      <JobDomainOverviewPanel
        title="Global job overview"
        description="Authoritative workspace-wide execution counts, breakdowns and newest jobs."
      />

      <JobCalendarPanel
        title="Global job calendar"
        description="Authoritative job days from the workspace job feed, with status and day filters."
      />

      <OperationStatsPanel />

      <OperationDomainOverviewPanel
        title="Global operation overview dashboard"
        description="Authoritative workspace-wide operation counts, zero-filled breakdowns and newest operations."
      />

      <OperationFeedPanel
        title="Global operation catalog feed"
        description="Operations from the authoritative catalog, ordered by title, with streaming and provider filters."
      />

      <WorkspaceOperationBoardPanel
        title="Global workspace operation board"
        description="Catalog operations with canonical overview shapes and zero-filled asset-type breakdowns."
      />

      <OperationOverviewPanel
        operations={operationCatalog?.operations ?? []}
        title="Global operation overview"
        description="Select a catalog operation to inspect its shape, provider bindings and schema drift."
      />

      <OperationExecutionStatsPanel
        operations={operationCatalog?.operations ?? []}
        title="Global operation execution stats"
        description="Select a catalog operation to inspect its authoritative job history, outcomes and timing."
      />

      <OperationJobFeedPanel
        operations={operationCatalog?.operations ?? []}
        title="Global operation job feed"
        description="Select a catalog operation to inspect its authoritative newest-first job drill-down."
      />

      <OrchestrationStatsPanel
        title="Global orchestration stats"
        description="Authoritative workspace-wide plan, run and step metrics."
      />

      <OrchestrationFeedPanel
        title="Global orchestration feed"
        description="Newest-first plans and runs from the authoritative orchestration stores, with kind filters."
      />

      <OrchestrationCalendarPanel
        title="Global orchestration calendar"
        description="Authoritative plan/run days from the workspace orchestration feed, with kind and day filters."
      />

      <OrchestrationOverviewPanel
        title="Global orchestration overview"
        description="Authoritative orchestration counts, breakdowns and newest plans/runs across the workspace."
      />

      <WorkspaceOrchestrationBoardPanel
        title="Global orchestration board"
        description="Newest-first plans and runs with authoritative overview counts, kind filters and a zero-filled per-stage breakdown."
      />

      <PlanOverviewPanel
        title="Global plan overview"
        description="Select an orchestration plan to inspect its authoritative snapshot, run-stage distribution and newest runs."
      />

      <RunOverviewPanel
        title="Global run overview"
        description="Select an orchestration run to inspect its authoritative snapshot, resolved-job statuses and newest jobs."
      />

      <EventStatsPanel
        title="Global job event stats"
        description="Authoritative workspace-wide status, progress and result event metrics."
      />

      <EventDomainOverviewPanel
        title="Global event overview dashboard"
        description="Authoritative workspace-wide event counts, zero-filled breakdowns and newest events."
      />

      <EventCalendarPanel
        title="Global event calendar"
        description="Authoritative event days from the workspace event stream, with type and day filters."
      />

      <EventFeedPanel
        title="Global job event feed"
        description="Newest-first job events from the authoritative event stream, with type filters."
      />

      <EventOverviewPanel
        title="Global event overview"
        description="Select a job event to inspect its authoritative snapshot, whole-job counts and newest siblings."
      />

      <WorkspaceEventBoardPanel
        title="Global workspace event board"
        description="Newest-first job events with authoritative whole-job counts and a zero-filled event-type breakdown."
      />

      <RetryStatsPanel
        title="Global job retry stats"
        description="Authoritative workspace-wide retry and retried-job metrics."
      />

      <RetryDomainOverviewPanel
        title="Global retry dashboard"
        description="Authoritative workspace-wide retry counts, zero-filled breakdowns and newest retried jobs."
      />

      <RetryCalendarPanel
        title="Global retry calendar"
        description="Authoritative retry days from the workspace retry ledger, with day filters."
      />

      <RetryFeedPanel
        title="Global job retry feed"
        description="Newest-first retried jobs from the authoritative retry ledger."
      />

      <WorkspaceRetryBoardPanel
        title="Global workspace retry board"
        description="Newest-first retried jobs with canonical overview counts and a zero-filled status breakdown."
      />

      <RetryOverviewPanel
        title="Global retry overview"
        description="Select a retried job to inspect its authoritative snapshot, whole-scope counts and newest siblings."
      />

      <JobQueuePanel
        title="Global job dispatch queue"
        description="Authoritative workspace-wide FIFO queue of queued and running jobs."
      />

      <JobFeedPanel
        title="Global job feed"
        description="Newest-first jobs from the authoritative job store, with status filters."
      />

      <WorkspaceJobBoardPanel
        title="Global workspace job board"
        description="Newest-first jobs with authoritative overview counts and a zero-filled status breakdown."
      />

      {data ? (
        <JobsPanel
          jobs={data}
          title="Global task panel"
          description="All jobs from useJobs with progress and retry affordances."
        />
      ) : null}

      <JobOverviewPanel
        jobs={data ?? []}
        title="Global job overview"
        description="Select a job to inspect its authoritative snapshot: identity, counts and newest events."
      />

      <JobLogConsole
        jobs={data ?? []}
        title="Global job log console"
        description="Select a job to inspect its authoritative execution events."
      />

      <JobEventStreamPanel
        jobs={data ?? []}
        title="Global job event stream"
        description="Select a job to inspect its recoverable event stream and resume from its last sequence cursor."
      />
    </div>
  );
}
