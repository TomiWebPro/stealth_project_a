import { describe, expect, it } from "vitest";

import { MESSAGE_ROLES } from "./conversationStats";
import type { Conversation, Message, MessageRole, Project } from "./types";
import { REFERENCE_NOW } from "./mock/data";
import {
  DEFAULT_CALENDAR_LIMIT,
  deriveConversationCalendar,
  conversationCalendarQueryParams,
  validateConversationCalendarArgs,
} from "./conversationCalendar";

const P1 = "0b5c1e2a-1000-4000-8000-000000000001";
const P2 = "0b5c1e2a-1000-4000-8000-000000000002";
const QUIET = "0b5c1e2a-1000-4000-8000-000000000009";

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

function conversation(id: string, project_id: string, created_at: string, message_count: number): Conversation {
  return {
    id,
    project_id,
    title: `Chat ${id.slice(-1)}`,
    created_by: "0b5c1e2a-0000-4000-8000-0000000000aa",
    created_at,
    updated_at: created_at,
    message_count,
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
  const C1 = "0b5c1e2a-5200-4000-8000-000000000001";
  const C2 = "0b5c1e2a-5200-4000-8000-000000000002";
  const C3 = "0b5c1e2a-5200-4000-8000-000000000003";
  const C4 = "0b5c1e2a-5200-4000-8000-000000000004";
  const projects = [project(P1, "Film One"), project(P2, "Film Two")];
  const conversations: Conversation[] = [
    conversation(C1, P1, "2026-01-02T00:00:00Z", 2),
    conversation(C2, P1, "2026-01-02T09:00:00Z", 1),
    conversation(C3, P1, "2026-01-03T00:00:00Z", 1),
    conversation(C4, P2, "2026-01-04T00:00:00Z", 0),
  ];
  const messages: Message[] = [
    message("0b5c1e2a-5300-4000-8000-000000000001", C1, "user", "2026-01-02T01:00:00Z"),
    message("0b5c1e2a-5300-4000-8000-000000000002", C1, "assistant", "2026-01-02T02:00:00Z"),
    message("0b5c1e2a-5300-4000-8000-000000000003", C2, "user", "2026-01-02T10:00:00Z"),
    message("0b5c1e2a-5300-4000-8000-000000000004", C3, "tool", "2026-01-03T00:30:00Z"),
  ];
  return { conversations, messages, projects, now: REFERENCE_NOW };
}

describe("deriveConversationCalendar", () => {
  it("buckets conversations into active UTC days ordered newest-first", () => {
    const s = seeds();
    const calendar = deriveConversationCalendar(s.conversations, s.messages, s.projects, s.now);
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.days?.map((day) => day.date)).toEqual([
      "2026-01-04",
      "2026-01-03",
      "2026-01-02",
    ]);
    expect(calendar.total).toBe(3);
    expect(calendar.total_conversations).toBe(4);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_conversations,
    );
    expect(calendar.newest_conversation_at).toBe("2026-01-04T00:00:00Z");
  });

  it("zero-fills each day's last-message-role breakdown over the canonical roles", () => {
    const s = seeds();
    const calendar = deriveConversationCalendar(s.conversations, s.messages, s.projects, s.now);
    const jan2 = calendar.days?.find((day) => day.date === "2026-01-02");
    expect(jan2?.count).toBe(2);
    expect(jan2?.by_role?.map((bucket) => bucket.role)).toEqual(MESSAGE_ROLES);
    expect(jan2?.by_role?.find((bucket) => bucket.role === "assistant")?.count).toBe(1);
    expect(jan2?.by_role?.find((bucket) => bucket.role === "user")?.count).toBe(1);
    const jan4 = calendar.days?.find((day) => day.date === "2026-01-04");
    expect(jan4?.count).toBe(1);
    expect(jan4?.by_role?.map((bucket) => bucket.count)).toEqual(MESSAGE_ROLES.map(() => 0));
    for (const day of calendar.days ?? []) {
      expect(day.by_role?.map((bucket) => bucket.role)).toEqual(MESSAGE_ROLES);
      expect((day.by_role ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBeLessThanOrEqual(
        day.count,
      );
    }
  });

  it("keeps the whole-scope by_role in lockstep with conversations that have messages", () => {
    const s = seeds();
    const calendar = deriveConversationCalendar(s.conversations, s.messages, s.projects, s.now);
    expect(calendar.by_role?.map((bucket) => bucket.role)).toEqual(MESSAGE_ROLES);
    expect((calendar.by_role ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(3);
    expect(calendar.by_role?.find((bucket) => bucket.role === "assistant")?.count).toBe(1);
    expect(calendar.by_role?.find((bucket) => bucket.role === "user")?.count).toBe(1);
    expect(calendar.by_role?.find((bucket) => bucket.role === "tool")?.count).toBe(1);
  });

  it("scopes to one project", () => {
    const s = seeds();
    const scoped = deriveConversationCalendar(s.conversations, s.messages, s.projects, s.now, {
      projectId: P2,
    });
    expect(scoped.days?.map((day) => day.date)).toEqual(["2026-01-04"]);
    expect(scoped.total_conversations).toBe(1);
    expect(scoped.by_role?.map((bucket) => bucket.count)).toEqual(MESSAGE_ROLES.map(() => 0));

    const filmOne = deriveConversationCalendar(s.conversations, s.messages, s.projects, s.now, {
      projectId: P1,
    });
    expect(filmOne.total_conversations).toBe(3);
    expect(filmOne.days?.map((day) => day.date)).toEqual(["2026-01-03", "2026-01-02"]);
    expect(filmOne.by_role?.find((bucket) => bucket.role === "tool")?.count).toBe(1);
  });

  it("bounds only the day page, leaving totals and by_role untouched", () => {
    const s = seeds();
    const full = deriveConversationCalendar(s.conversations, s.messages, s.projects, s.now);
    const limited = deriveConversationCalendar(s.conversations, s.messages, s.projects, s.now, {
      limit: 2,
    });
    expect(limited.days).toEqual(full.days?.slice(0, 2));
    expect(limited.total).toBe(full.total);
    expect(limited.total_conversations).toBe(full.total_conversations);
    expect(limited.by_role).toEqual(full.by_role);
    expect(limited.newest_conversation_at).toBe(full.newest_conversation_at);
  });

  it("returns a zero-filled calendar for a quiet scope", () => {
    const s = seeds();
    const calendar = deriveConversationCalendar(s.conversations, s.messages, s.projects, s.now, {
      projectId: QUIET,
    });
    expect(calendar.days).toEqual([]);
    expect(calendar.total).toBe(0);
    expect(calendar.total_conversations).toBe(0);
    expect(calendar.by_role?.map((bucket) => bucket.count)).toEqual(MESSAGE_ROLES.map(() => 0));
    expect(calendar.newest_conversation_at).toBeNull();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
  });

  it("defaults the page to 30 active days", () => {
    expect(DEFAULT_CALENDAR_LIMIT).toBe(30);
  });
});

describe("validateConversationCalendarArgs", () => {
  it("accepts valid, omitted and boundary scopes", () => {
    expect(() => validateConversationCalendarArgs()).not.toThrow();
    expect(() => validateConversationCalendarArgs({ projectId: P1, limit: 1 })).not.toThrow();
    expect(() => validateConversationCalendarArgs({ limit: 365 })).not.toThrow();
  });

  it("mirrors the router's 422 validation for malformed ids and out-of-range limits", () => {
    expect(() => validateConversationCalendarArgs({ projectId: "not-a-uuid" })).toThrowError(
      expect.objectContaining({ status: 422, code: "validation_error" }),
    );
    for (const limit of [0, 366, -1, 1.5]) {
      expect(() => validateConversationCalendarArgs({ limit })).toThrowError(
        expect.objectContaining({ status: 422, code: "validation_error" }),
      );
    }
  });
});

describe("conversationCalendarQueryParams", () => {
  it("maps the filters onto the live request query string", () => {
    expect(conversationCalendarQueryParams()).toEqual({
      project_id: undefined,
      limit: undefined,
    });
    expect(conversationCalendarQueryParams({ projectId: P1, limit: 5 })).toEqual({
      project_id: P1,
      limit: 5,
    });
  });
});
