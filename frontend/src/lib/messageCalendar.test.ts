import { describe, expect, it } from "vitest";

import { MESSAGE_ROLES } from "./conversationStats";
import type { Conversation, Message, MessageRole, Project } from "./types";
import { REFERENCE_NOW } from "./mock/data";
import {
  DEFAULT_CALENDAR_LIMIT,
  deriveMessageCalendar,
  messageCalendarQueryParams,
  validateMessageCalendarArgs,
} from "./messageCalendar";

const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const QUIET = "0b5c1e2a-1000-4000-8000-000000000009";
const C1 = "0b5c1e2a-5200-4000-8000-000000000001";
const C2 = "0b5c1e2a-5200-4000-8000-000000000002";
const C3 = "0b5c1e2a-5200-4000-8000-000000000003";

function project(id: string, name: string): Project {
  return {
    id,
    name,
    org_id: "0b5c1e2a-0000-4000-8000-000000000001",
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    archived: false,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  };
}

function conversation(id: string, project_id: string): Conversation {
  return {
    id,
    project_id,
    title: `Chat ${id.slice(-1)}`,
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    message_count: 0,
  };
}

function message(id: string, conversation_id: string, role: MessageRole, created_at: string): Message {
  return {
    id,
    conversation_id,
    role,
    content: `${role} message`,
    status: "complete",
    created_at,
  };
}

function seeds() {
  const projects = [project(P1, "Film One"), project(P2, "Film Two"), project(QUIET, "Quiet")];
  const conversations = [conversation(C1, P1), conversation(C2, P1), conversation(C3, P2)];
  const messages: Message[] = [
    message("0b5c1e2a-5300-4000-8000-000000000001", C1, "user", "2026-01-02T01:00:00Z"),
    message("0b5c1e2a-5300-4000-8000-000000000002", C1, "assistant", "2026-01-02T02:00:00Z"),
    message("0b5c1e2a-5300-4000-8000-000000000003", C2, "user", "2026-01-02T10:00:00Z"),
    message("0b5c1e2a-5300-4000-8000-000000000004", C3, "tool", "2026-01-03T00:30:00Z"),
  ];
  return { conversations, messages, projects, now: REFERENCE_NOW };
}

describe("deriveMessageCalendar", () => {
  it("buckets messages into active UTC days ordered newest-first", () => {
    const calendar = deriveMessageCalendar(seeds());
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.days?.map((day) => day.date)).toEqual(["2026-01-03", "2026-01-02"]);
    expect(calendar.total).toBe(2);
    expect(calendar.total_messages).toBe(4);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_messages,
    );
    expect(calendar.newest_message_at).toBe("2026-01-03T00:30:00Z");
  });

  it("zero-fills each day's role breakdown over the canonical roles", () => {
    const calendar = deriveMessageCalendar(seeds());
    const jan2 = calendar.days?.find((day) => day.date === "2026-01-02");
    expect(jan2?.count).toBe(3);
    expect(jan2?.by_role?.map((bucket) => bucket.role)).toEqual(MESSAGE_ROLES);
    expect(jan2?.by_role?.find((bucket) => bucket.role === "assistant")?.count).toBe(1);
    expect(jan2?.by_role?.find((bucket) => bucket.role === "user")?.count).toBe(2);
    for (const day of calendar.days ?? []) {
      expect(day.by_role?.map((bucket) => bucket.role)).toEqual(MESSAGE_ROLES);
      expect((day.by_role ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(day.count);
    }
  });

  it("keeps the whole-scope by_role in lockstep with all messages", () => {
    const calendar = deriveMessageCalendar(seeds());
    expect(calendar.by_role?.map((bucket) => bucket.role)).toEqual(MESSAGE_ROLES);
    expect((calendar.by_role ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_messages,
    );
    expect(calendar.by_role?.find((bucket) => bucket.role === "assistant")?.count).toBe(1);
    expect(calendar.by_role?.find((bucket) => bucket.role === "user")?.count).toBe(2);
    expect(calendar.by_role?.find((bucket) => bucket.role === "tool")?.count).toBe(1);
  });

  it("scopes by project, conversation and role", () => {
    const s = seeds();
    const scoped = deriveMessageCalendar(s, { projectId: P1 });
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-01-02"]);
    expect(scoped.total_messages).toBe(3);

    const byConversation = deriveMessageCalendar(s, { conversationId: C1 });
    expect(byConversation.total_messages).toBe(2);
    expect(byConversation.days?.map((day) => day.date)).toEqual(["2026-01-02"]);

    const byRole = deriveMessageCalendar(s, { role: "tool" });
    expect(byRole.total_messages).toBe(1);
    expect(byRole.days?.map((day) => day.date)).toEqual(["2026-01-03"]);
    expect(byRole.by_role?.find((bucket) => bucket.role === "tool")?.count).toBe(1);
  });

  it("bounds only the day page, leaving totals and by_role untouched", () => {
    const s = seeds();
    const full = deriveMessageCalendar(s);
    const limited = deriveMessageCalendar(s, { limit: 1 });
    expect(limited.days).toEqual(full.days?.slice(0, 1));
    expect(limited.total).toBe(full.total);
    expect(limited.total_messages).toBe(full.total_messages);
    expect(limited.by_role).toEqual(full.by_role);
    expect(limited.newest_message_at).toBe(full.newest_message_at);
  });

  it("returns a zero-filled calendar for a quiet scope", () => {
    const calendar = deriveMessageCalendar(seeds(), { projectId: QUIET });
    expect(calendar.days).toEqual([]);
    expect(calendar.total).toBe(0);
    expect(calendar.total_messages).toBe(0);
    expect(calendar.by_role?.map((bucket) => bucket.count)).toEqual(MESSAGE_ROLES.map(() => 0));
    expect(calendar.newest_message_at).toBeNull();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
  });

  it("skips orphan messages whose conversation is missing", () => {
    const s = seeds();
    const withOrphan = {
      ...s,
      messages: [...s.messages, message("0b5c1e2a-5300-4000-8000-000000000099", QUIET, "user", "2026-01-05T00:00:00Z")],
    };
    expect(deriveMessageCalendar(withOrphan).total_messages).toBe(4);
  });

  it("defaults the page to 30 active days", () => {
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });
});

describe("validateMessageCalendarArgs", () => {
  it("accepts valid, omitted and boundary scopes", () => {
    expect(() => validateMessageCalendarArgs()).not.toThrow();
    expect(() => validateMessageCalendarArgs({ conversationId: C1, projectId: P1, limit: 1 })).not.toThrow();
    expect(() => validateMessageCalendarArgs({ role: "assistant", limit: 365 })).not.toThrow();
  });

  it("mirrors the router's 422 validation for malformed ids, roles and out-of-range limits", () => {
    expect(() => validateMessageCalendarArgs({ conversationId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    expect(() => validateMessageCalendarArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    expect(() => validateMessageCalendarArgs({ role: "bogus" as MessageRole })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    for (const limit of [0, 366, -1, 1.5]) {
      expect(() => validateMessageCalendarArgs({ limit })).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
  });
});

describe("messageCalendarQueryParams", () => {
  it("maps the filters onto the live request query string", () => {
    expect(messageCalendarQueryParams()).toEqual({
      conversation_id: undefined,
      project_id: undefined,
      role: undefined,
      limit: undefined,
    });
    expect(messageCalendarQueryParams({ conversationId: C1, projectId: P1, role: "user", limit: 5 })).toEqual({
      conversation_id: C1,
      project_id: P1,
      role: "user",
      limit: 5,
    });
  });
});
