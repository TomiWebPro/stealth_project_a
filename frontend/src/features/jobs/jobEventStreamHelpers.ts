/**
 * Display models for the recoverable job-event stream panel. Every value
 * rendered by `JobEventStreamPanel` is derived here from the raw
 * `JobEventFrame` returned by `useJobEventFrame`, so loading/error/missing/
 * empty/populated states stay consistent across mock and live transports and
 * the JSX stays free of inline derivation.
 *
 * The payload mirrors `GET /jobs/{job_id}/events?since=` (C117/C617): events at
 * or after the resume cursor in ascending `seq` order plus a `next_seq` cursor.
 * Helpers tolerate `undefined` frames/events (query not settled / error / 404)
 * and return zero-filled, render-safe values. Type labels/tones, job status
 * labels and progress formatting come from the canonical event helpers so this
 * view cannot drift from the event feed/stats/board panels.
 */

import { JOB_EVENT_TYPES } from "../../lib/eventStats";
import type { JobEventFrameOptions } from "../../lib/jobEventFrame";
import type { JobEvent, JobEventFrame, JobEventType } from "../../lib/types";
import type { BadgeTone } from "../../ui/Badge";
import { formatRelative } from "../home/format";
import { eventFeedProgressPercent, eventFeedTone } from "./eventFeedHelpers";
import { eventTypeLabel } from "./eventStatsHelpers";
import { jobStatusLabel, jobStatusTone } from "./helpers";

/** Hook query options for the active resume cursor. */
export function buildJobEventFrameOptions(since: number): JobEventFrameOptions {
  return { since };
}

function count(value: number | undefined | null): number {
  return Number.isFinite(value) ? Math.max(0, value as number) : 0;
}

function plural(value: number, noun: string): string {
  if (value === 1) return `1 ${noun}`;
  const suffix = /(s|sh|ch|x)$/.test(noun) ? "es" : "s";
  return `${value} ${noun}${suffix}`;
}

function eventsOf(frame?: JobEventFrame): readonly JobEvent[] {
  return Array.isArray(frame?.events) ? (frame.events as readonly JobEvent[]) : [];
}

/** Compact asset reference for a row, or an empty string when it has none. */
export function jobEventStreamAssetLabel(assetId: string | null | undefined): string {
  if (typeof assetId !== "string" || !assetId) return "";
  return assetId.slice(0, 8);
}

/**
 * Human message for a stream event: prefer the event message, then an error
 * payload, then a stable label derived from its canonical type and sequence.
 * Never returns empty text.
 */
export function jobEventStreamMessage(event: JobEvent, max = 160): string {
  const message = typeof event.message === "string" ? event.message.trim() : "";
  const error = event.error;
  const errorText = error && typeof error.message === "string" ? error.message.trim() : "";
  const source = message || errorText || `${eventTypeLabel(event.type)} event #${event.seq}`;
  const normalized = source.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) return normalized;
  return `${normalized.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/** Render-ready row for one event in the recoverable stream. */
export interface JobEventStreamRow {
  readonly id: string;
  readonly seq: number;
  readonly type: JobEventType;
  readonly typeLabel: string;
  readonly tone: BadgeTone;
  readonly statusLabel: string;
  readonly statusTone: BadgeTone | undefined;
  readonly progressPercent: number | null;
  readonly message: string;
  readonly assetLabel: string;
  readonly timestamp: string;
  readonly timeLabel: string;
}

/** Map a frame to display rows, always in ascending sequence order. */
export function jobEventStreamRows(
  frame?: JobEventFrame,
  now: number = Date.now(),
): readonly JobEventStreamRow[] {
  return eventsOf(frame)
    .filter((event) => Boolean(event) && Number.isFinite(event.seq))
    .slice()
    .sort((a, b) => a.seq - b.seq)
    .map((event) => ({
      id: `${event.job_id}:${event.seq}`,
      seq: event.seq,
      type: event.type,
      typeLabel: eventTypeLabel(event.type),
      tone: eventFeedTone(event.type),
      statusLabel: event.status ? jobStatusLabel(event.status) : "",
      statusTone: event.status ? jobStatusTone(event.status) : undefined,
      progressPercent: eventFeedProgressPercent(event.progress),
      message: jobEventStreamMessage(event),
      assetLabel: jobEventStreamAssetLabel(event.asset_id),
      timestamp: event.timestamp,
      timeLabel: formatRelative(event.timestamp, now),
    }));
}

export interface JobEventStreamBreakdownChip {
  readonly key: JobEventType;
  readonly label: string;
  readonly count: number;
  readonly tone: BadgeTone;
}

/** Zero-filled type breakdown over the events in the current frame. */
export function jobEventStreamBreakdown(
  frame?: JobEventFrame,
): readonly JobEventStreamBreakdownChip[] {
  const events = eventsOf(frame);
  return JOB_EVENT_TYPES.map((type) => ({
    key: type,
    label: eventTypeLabel(type),
    count: events.filter((event) => event.type === type).length,
    tone: eventFeedTone(type),
  }));
}

/** True when the frame carries at least one event. */
export function hasJobEventStreamData(frame?: JobEventFrame): boolean {
  return eventsOf(frame).length > 0;
}

/** Cursor position line for the current frame. */
export function jobEventStreamCursorLabel(frame?: JobEventFrame, since = 0): string {
  const next = Number.isFinite(frame?.next_seq) ? (frame?.next_seq as number) : since;
  return `From seq ${since} · next cursor ${count(next)}`;
}

/** Whether the frame advanced the cursor enough to offer a resume step. */
export function canResumeJobEventStream(frame?: JobEventFrame, since = 0): boolean {
  const next = frame?.next_seq;
  return typeof next === "number" && Number.isFinite(next) && next > since;
}

/** Scope-aware empty-state copy, including the active resume cursor. */
export function jobEventStreamEmptyDescription(since: number): string {
  if (since > 0) {
    return `No events at or after sequence ${since}. Reset to the start to see the full stream.`;
  }
  return "This job has not emitted any execution events yet.";
}

/** Header summary from the visible rows and the frame's resume cursor. */
export function jobEventStreamSummary(
  rows: readonly JobEventStreamRow[],
  frame?: JobEventFrame,
  since = 0,
): string {
  if (rows.length === 0) return `No events from seq ${since}`;
  const first = rows[0]?.seq ?? 0;
  const last = rows[rows.length - 1]?.seq ?? first;
  return `${plural(rows.length, "event")} · seq ${first}–${last} · cursor ${count(frame?.next_seq)}`;
}
