import { useState } from "react";
import { useJobEventFrame } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { Job, JobEventFrame } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildJobEventFrameOptions,
  canResumeJobEventStream,
  hasJobEventStreamData,
  jobEventStreamBreakdown,
  jobEventStreamCursorLabel,
  jobEventStreamEmptyDescription,
  jobEventStreamRows,
  jobEventStreamSummary,
  type JobEventStreamBreakdownChip,
  type JobEventStreamRow,
} from "./jobEventStreamHelpers";
import { jobOptionLabel } from "./jobLogHelpers";

function BreakdownStrip({
  chips,
}: {
  readonly chips: readonly JobEventStreamBreakdownChip[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Stream event types">
      <span className="text-2xs text-content-subtle">Types</span>
      {chips.map((chip) => (
        <Badge key={chip.key} tone={chip.tone}>
          {`${chip.label}: ${chip.count}`}
        </Badge>
      ))}
    </div>
  );
}

function StreamRow({ row }: { readonly row: JobEventStreamRow }) {
  return (
    <li className="flex items-start gap-3 px-3 py-2">
      <span className="w-12 shrink-0 tabular-nums text-2xs text-content-subtle" title={`seq ${row.seq}`}>
        #{row.seq}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={row.tone}>{row.typeLabel}</Badge>
          {row.statusLabel ? (
            <Badge tone={row.statusTone ?? "neutral"}>{row.statusLabel}</Badge>
          ) : null}
          {row.progressPercent !== null ? (
            <span className="text-2xs text-content-subtle">{row.progressPercent}%</span>
          ) : null}
          {row.assetLabel ? (
            <span className="text-2xs text-content-subtle" title={row.assetLabel}>
              asset {row.assetLabel}
            </span>
          ) : null}
        </div>
        <p className="mt-1 text-xs text-content" title={row.message}>
          {row.message}
        </p>
      </div>
      <time className="shrink-0 text-2xs text-content-subtle" dateTime={row.timestamp}>
        {row.timeLabel}
      </time>
    </li>
  );
}

function StreamContent({
  frame,
  since,
  onRefresh,
  onResume,
  onBack,
  onReset,
  canGoBack,
  isFetching,
}: {
  readonly frame: JobEventFrame;
  readonly since: number;
  readonly onRefresh: () => void;
  readonly onResume: () => void;
  readonly onBack: () => void;
  readonly onReset: () => void;
  readonly canGoBack: boolean;
  readonly isFetching: boolean;
}) {
  const rows = jobEventStreamRows(frame);
  return (
    <div className="space-y-3">
      <BreakdownStrip chips={jobEventStreamBreakdown(frame)} />
      {!hasJobEventStreamData(frame) ? (
        <EmptyState title="No events in this frame" description={jobEventStreamEmptyDescription(since)} />
      ) : (
        <>
          <ol className="divide-y divide-line rounded-md border border-line" aria-label="Job event stream">
            {rows.map((row) => (
              <StreamRow key={row.id} row={row} />
            ))}
          </ol>
          <p className="text-xs text-content-subtle" aria-live="polite">
            {jobEventStreamSummary(rows, frame, since)}
          </p>
        </>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onRefresh} disabled={isFetching}>
            Refresh
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onResume}
            disabled={isFetching || !canResumeJobEventStream(frame, since)}
          >
            Resume
          </Button>
          <Button variant="secondary" size="sm" onClick={onBack} disabled={isFetching || !canGoBack}>
            Back
          </Button>
          {since > 0 || canGoBack ? (
            <Button variant="ghost" size="sm" onClick={onReset} disabled={isFetching}>
              Reset
            </Button>
          ) : null}
        </div>
        <span className="text-2xs text-content-subtle">{jobEventStreamCursorLabel(frame, since)}</span>
      </div>
    </div>
  );
}

export interface JobEventStreamPanelProps {
  /** Jobs available to inspect; the panel renders a picker over them. */
  readonly jobs: readonly Job[];
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative recoverable job-event stream (C117 backend / C617 mocks
 * follow-up), backed by the `useJobEventFrame` query so the same view works in
 * mock and live mode. A job picker and resume cursor drive the query; the panel
 * shows a zero-filled type breakdown, ascending event rows and cursor controls
 * (refresh / resume / back / reset). Renders explicit loading, error,
 * missing-data, empty and populated states, and derives every display value in
 * `jobEventStreamHelpers`. Rows stay read-only because there is no job-detail
 * route; no new route is added.
 */
export function JobEventStreamPanel({
  jobs,
  title = "Job event stream",
  description = "Recoverable execution events for a selected job, resumable from its last sequence cursor.",
}: JobEventStreamPanelProps) {
  const [selectedJobId, setSelectedJobId] = useState("");
  const [since, setSince] = useState(0);
  const [cursorHistory, setCursorHistory] = useState<readonly number[]>([]);

  // Fall back to the first job when the current selection disappears (e.g. the
  // job list changed), avoiding an effect that would fight the query cache.
  const activeJobId = jobs.some((job) => job.id === selectedJobId)
    ? selectedJobId
    : (jobs[0]?.id ?? "");

  const { data, isPending, isError, error, refetch, isFetching } = useJobEventFrame(
    activeJobId,
    buildJobEventFrameOptions(since),
  );

  function resetCursor() {
    setSince(0);
    setCursorHistory([]);
  }

  function changeJob(jobId: string) {
    setSelectedJobId(jobId);
    resetCursor();
  }

  function resume() {
    if (!data || !canResumeJobEventStream(data, since)) return;
    setCursorHistory((history) => [...history, since]);
    setSince(data.next_seq ?? since);
  }

  function goBack() {
    const previous = cursorHistory[cursorHistory.length - 1];
    if (previous === undefined) return;
    setCursorHistory((history) => history.slice(0, -1));
    setSince(previous);
  }

  const jobPicker = (
    <label className="flex items-center gap-2 text-xs text-content-muted">
      <span>Job</span>
      <select
        aria-label="Select a job to stream"
        className="h-8 max-w-56 rounded-md border border-line-strong bg-surface-raised px-2 text-xs text-content"
        value={activeJobId}
        onChange={(event) => changeJob(event.target.value)}
        disabled={jobs.length === 0}
      >
        {jobs.length === 0 ? <option value="">No jobs</option> : null}
        {jobs.map((job) => (
          <option key={job.id} value={job.id}>
            {jobOptionLabel(job)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <Card>
      <div className="p-4">
        <SectionHeader title={title} description={description} action={jobPicker} />
      </div>
      <div className="border-t border-line p-4">
        {jobs.length === 0 ? (
          <EmptyState
            title="No jobs to stream"
            description="Submit a job to see its recoverable event stream here."
          />
        ) : isPending ? (
          <div className="space-y-2" aria-busy="true" aria-label="Loading job event stream">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load the event stream"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Event stream unavailable"
            description="This job's event stream could not be resolved."
          />
        ) : (
          <StreamContent
            frame={data}
            since={since}
            onRefresh={() => void refetch()}
            onResume={resume}
            onBack={goBack}
            onReset={resetCursor}
            canGoBack={cursorHistory.length > 0}
            isFetching={isFetching}
          />
        )}
      </div>
    </Card>
  );
}
