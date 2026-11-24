import { describe, expect, it } from "vitest";
import { JOB_EVENT_TYPES } from "../../lib/eventStats";
import type { JobEvent, JobEventFrame } from "../../lib/types";
import { formatRelative } from "../home/format";
import {
  buildJobEventFrameOptions,
  canResumeJobEventStream,
  hasJobEventStreamData,
  jobEventStreamAssetLabel,
  jobEventStreamBreakdown,
  jobEventStreamCursorLabel,
  jobEventStreamEmptyDescription,
  jobEventStreamMessage,
  jobEventStreamRows,
  jobEventStreamSummary,
} from "./jobEventStreamHelpers";

const JOB_ID = "00000000-0000-4000-8000-000000000001";
const NOW = "2026-11-24T12:00:00.000Z";
const NOW_MS = Date.parse(NOW);
const EVENT_TIME = "2026-11-24T10:00:00.000Z";

function event(overrides: Partial<JobEvent> = {}): JobEvent {
  return {
    type: "status",
    job_id: JOB_ID,
    seq: 3,
    status: "running",
    progress: 0.5,
    message: "  generating   frames  ",
    asset_id: "00000000-0000-4000-8000-000000000009",
    error: null,
    timestamp: EVENT_TIME,
    ...overrides,
  };
}

function frame(events: readonly JobEvent[] = [event()], next_seq = 4): JobEventFrame {
  return { job_id: JOB_ID, events: [...events], next_seq };
}

describe("buildJobEventFrameOptions", () => {
  it("forwards the resume cursor to the hook query", () => {
    expect(buildJobEventFrameOptions(0)).toEqual({ since: 0 });
    expect(buildJobEventFrameOptions(7)).toEqual({ since: 7 });
  });
});

describe("jobEventStreamAssetLabel", () => {
  it("shortens a present asset reference and blanks a missing one", () => {
    expect(jobEventStreamAssetLabel("abcdefgh-1234")).toBe("abcdefgh");
    expect(jobEventStreamAssetLabel(null)).toBe("");
    expect(jobEventStreamAssetLabel(undefined)).toBe("");
    expect(jobEventStreamAssetLabel("")).toBe("");
  });
});

describe("jobEventStreamMessage", () => {
  it("normalizes whitespace in the event message", () => {
    expect(jobEventStreamMessage(event())).toBe("generating frames");
  });

  it("falls back to the error message when the event message is blank", () => {
    expect(
      jobEventStreamMessage(
        event({
          message: "   ",
          error: { code: "render_failed", message: "  GPU   out of memory ", retryable: true },
        }),
      ),
    ).toBe("GPU out of memory");
  });

  it("falls back to a canonical type/sequence label when both are absent", () => {
    expect(jobEventStreamMessage(event({ type: "progress", message: null, error: null }))).toBe(
      "Progress event #3",
    );
  });

  it("truncates long messages with an ellipsis", () => {
    const long = "x".repeat(50);
    expect(jobEventStreamMessage(event({ message: long }), 10)).toBe("xxxxxxxxx…");
  });
});

describe("jobEventStreamRows", () => {
  it("maps frame events to display rows in ascending sequence order", () => {
    const rows = jobEventStreamRows(
      frame([
        event({ seq: 5, type: "result", status: "succeeded", progress: 0.99, message: "done" }),
        event({ seq: 2, type: "error", status: "failed", progress: -1, message: null, error: { code: "boom", message: "failed", retryable: true } }),
      ]),
      NOW_MS,
    );
    expect(rows.map((row) => row.seq)).toEqual([2, 5]);
    expect(rows[0]).toMatchObject({
      id: `${JOB_ID}:2`,
      type: "error",
      typeLabel: "Error",
      tone: "danger",
      statusLabel: "Failed",
      statusTone: "danger",
      progressPercent: 0,
      message: "failed",
      assetLabel: "00000000",
      timestamp: EVENT_TIME,
      timeLabel: formatRelative(EVENT_TIME, NOW_MS),
    });
    expect(rows[1]).toMatchObject({
      type: "result",
      typeLabel: "Result",
      tone: "success",
      statusLabel: "Succeeded",
      progressPercent: 99,
      message: "done",
    });
  });

  it("leaves status/progress/asset display values blank when absent", () => {
    const [row] = jobEventStreamRows(
      frame([event({ status: null, progress: null, asset_id: null, message: null })]),
      NOW_MS,
    );
    expect(row?.statusLabel).toBe("");
    expect(row?.statusTone).toBeUndefined();
    expect(row?.progressPercent).toBeNull();
    expect(row?.assetLabel).toBe("");
    expect(row?.message).toBe("Status event #3");
  });

  it("returns no rows for a missing or malformed frame", () => {
    expect(jobEventStreamRows(undefined, NOW_MS)).toEqual([]);
    expect(jobEventStreamRows({ job_id: JOB_ID }, NOW_MS)).toEqual([]);
  });
});

describe("jobEventStreamBreakdown", () => {
  it("is zero-filled over the canonical event types and counts the frame events", () => {
    const chips = jobEventStreamBreakdown(
      frame([event({ type: "status" }), event({ type: "status", seq: 4 }), event({ type: "error", seq: 6 })]),
    );
    expect(chips.map((chip) => chip.key)).toEqual([...JOB_EVENT_TYPES]);
    expect(chips.find((chip) => chip.key === "status")?.count).toBe(2);
    expect(chips.find((chip) => chip.key === "error")?.count).toBe(1);
    expect(chips.find((chip) => chip.key === "progress")?.count).toBe(0);
    expect(chips.find((chip) => chip.key === "error")?.tone).toBe("danger");
  });

  it("is entirely zero-filled for a missing frame", () => {
    expect(jobEventStreamBreakdown().every((chip) => chip.count === 0)).toBe(true);
  });
});

describe("hasJobEventStreamData", () => {
  it("reports whether the frame carries events", () => {
    expect(hasJobEventStreamData(frame())).toBe(true);
    expect(hasJobEventStreamData(frame([]))).toBe(false);
    expect(hasJobEventStreamData(undefined)).toBe(false);
  });
});

describe("jobEventStreamCursorLabel", () => {
  it("shows the active cursor and the frame's next sequence", () => {
    expect(jobEventStreamCursorLabel(frame(), 0)).toBe("From seq 0 · next cursor 4");
    expect(jobEventStreamCursorLabel(frame([], 9), 9)).toBe("From seq 9 · next cursor 9");
    expect(jobEventStreamCursorLabel(undefined, 3)).toBe("From seq 3 · next cursor 3");
  });
});

describe("canResumeJobEventStream", () => {
  it("offers resume only when the cursor advanced past the active one", () => {
    expect(canResumeJobEventStream(frame(), 0)).toBe(true);
    expect(canResumeJobEventStream(frame([], 4), 4)).toBe(false);
    expect(canResumeJobEventStream(undefined, 0)).toBe(false);
  });
});

describe("jobEventStreamEmptyDescription", () => {
  it("explains the empty state for the start and for a resumed cursor", () => {
    expect(jobEventStreamEmptyDescription(0)).toContain("has not emitted");
    expect(jobEventStreamEmptyDescription(7)).toContain("sequence 7");
  });
});

describe("jobEventStreamSummary", () => {
  it("describes an empty stream and a populated one", () => {
    expect(jobEventStreamSummary([], frame([], 2), 2)).toBe("No events from seq 2");
    const rows = jobEventStreamRows(frame([event({ seq: 2 }), event({ seq: 6 })]), NOW_MS);
    expect(jobEventStreamSummary(rows, frame([], 7), 0)).toBe(
      "2 events · seq 2–6 · cursor 7",
    );
  });
});
