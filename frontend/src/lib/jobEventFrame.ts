/**
 * Authoritative recoverable job-event stream derivation + query helpers.
 *
 * The backend (`JobRepository.event_frame`) keeps no second index: it reads the
 * same authoritative `JOB_EVENTS` collection the event feed/stats/log endpoints
 * read, selects the events whose `seq` is at or after the resume cursor, sorts
 * them by ascending `seq` and returns a frame with a `next_seq` resume cursor.
 * `next_seq` advances past the last returned event, or stays at the cursor when
 * the page is empty, so a client can resume without gaps or duplicates.
 *
 * `lib/jobEventFrame` reproduces that derivation over the same mock seeds so
 * mock mode stays at feature parity with live `/jobs/{job_id}/events` and the
 * parity guard can drive both transports over identical fixtures.
 */

import { ApiError } from "../api/client";
import type { JobEvent, JobEventFrame } from "./types";

/** Mirrored from the authoritative `/jobs/{job_id}/events` endpoint. */
export interface JobEventFrameOptions {
  readonly since?: number;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirror the router's validation so mock and live fail identically with the
 * shared normalized error envelope: a malformed path `job_id` or a negative
 * `since` cursor is rejected with a 422. An unknown-but-valid job is checked
 * against the job seeds by the fetch layer and resolves to `undefined`,
 * mirroring the live 404-to-undefined detail-lookup mapping.
 */
export function validateJobEventFrameArgs(
  jobId: string,
  options: JobEventFrameOptions = {},
): void {
  if (!UUID_PATTERN.test(jobId)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid job id.",
      details: [{ field: "job_id", message: "job_id must be a valid UUID" }],
    });
  }
  if (options.since !== undefined && (!Number.isInteger(options.since) || options.since < 0)) {
    throw new ApiError({
      status: 422,
      code: "validation_error",
      message: "Invalid resume cursor.",
      details: [{ field: "since", message: "since must be a non-negative integer" }],
    });
  }
}

/**
 * Derive a recoverable event frame exactly as the backend repository does:
 * select events at or after `since`, sort by ascending `seq` and resume after
 * the last observed sequence (or keep the cursor for an empty stream). An empty
 * stream yields an empty frame, never an error.
 */
export function deriveJobEventFrame(
  jobId: string,
  events: readonly JobEvent[],
  options: JobEventFrameOptions = {},
): JobEventFrame {
  const { since = 0 } = options;
  const page = events
    .filter((event) => event.seq >= since)
    .slice()
    .sort((a, b) => a.seq - b.seq);
  const last = page[page.length - 1];
  return {
    job_id: jobId,
    events: page,
    next_seq: last ? last.seq + 1 : since,
  };
}

/** Query-string values for the live `/jobs/{job_id}/events` request. */
export function jobEventFrameQueryParams(
  options: JobEventFrameOptions = {},
): Record<string, string | number | undefined> {
  return { since: options.since };
}
