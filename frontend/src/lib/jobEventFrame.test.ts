import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { JobEvent } from "./types";
import {
  deriveJobEventFrame,
  jobEventFrameQueryParams,
  validateJobEventFrameArgs,
} from "./jobEventFrame";

const JOB_ID = "0b5c1e2a-3000-4000-8000-000000000001";

function event(seq: number, type: JobEvent["type"] = "progress"): JobEvent {
  return {
    type,
    job_id: JOB_ID,
    seq,
    message: `event ${seq}`,
    timestamp: `2026-03-18T10:${String(30 - seq).padStart(2, "0")}:00.000Z`,
  };
}

describe("deriveJobEventFrame", () => {
  const events = [event(2), event(0, "status"), event(4, "log"), event(1)];

  it("returns all events in ascending seq order with a resume cursor after the last", () => {
    expect(deriveJobEventFrame(JOB_ID, events)).toEqual({
      job_id: JOB_ID,
      events: [event(0, "status"), event(1), event(2), event(4, "log")],
      next_seq: 5,
    });
  });

  it("resumes from `since` without gaps or duplicates", () => {
    expect(deriveJobEventFrame(JOB_ID, events, { since: 2 })).toEqual({
      job_id: JOB_ID,
      events: [event(2), event(4, "log")],
      next_seq: 5,
    });
  });

  it("keeps the cursor for an empty stream or an out-of-range resume", () => {
    expect(deriveJobEventFrame(JOB_ID, [])).toEqual({
      job_id: JOB_ID,
      events: [],
      next_seq: 0,
    });
    expect(deriveJobEventFrame(JOB_ID, events, { since: 99 })).toEqual({
      job_id: JOB_ID,
      events: [],
      next_seq: 99,
    });
  });

  it("does not mutate the source events array", () => {
    const snapshot = [...events];
    deriveJobEventFrame(JOB_ID, events);
    expect(events).toEqual(snapshot);
  });
});

describe("validateJobEventFrameArgs", () => {
  it("accepts a valid job id and a non-negative integer cursor", () => {
    expect(() => validateJobEventFrameArgs(JOB_ID, { since: 0 })).not.toThrow();
    expect(() => validateJobEventFrameArgs(JOB_ID)).not.toThrow();
  });

  it("rejects a malformed job id with the shared 422 envelope", () => {
    expect(() => validateJobEventFrameArgs("not-a-uuid")).toThrowError(
      expect.objectContaining({
        name: "ApiError",
        status: 422,
        code: "validation_error",
      }) as unknown as ApiError,
    );
  });

  it("rejects a negative or non-integer resume cursor", () => {
    for (const since of [-1, 1.5]) {
      expect(() => validateJobEventFrameArgs(JOB_ID, { since })).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
  });
});

describe("jobEventFrameQueryParams", () => {
  it("maps the resume cursor to the router's `since` query param", () => {
    expect(jobEventFrameQueryParams()).toEqual({ since: undefined });
    expect(jobEventFrameQueryParams({ since: 3 })).toEqual({ since: 3 });
  });
});
