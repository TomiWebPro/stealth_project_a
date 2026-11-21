import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { Asset, Conversation, Project } from "./types";
import { deriveSearchResponse } from "./search";
import {
  deriveSearchSuggest,
  searchSuggestQueryParams,
  validateSearchSuggestArgs,
} from "./searchSuggest";

function project(id: string, name: string, description?: string): Project {
  return {
    id,
    org_id: "org-1",
    name,
    description,
    created_by: "user-1",
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  };
}

function asset(
  id: string,
  name: string,
  status: Asset["status"] = "ready",
  tags: string[] = [],
): Asset {
  return {
    id,
    project_id: "project-a",
    type: "image",
    name,
    tags,
    status,
    creator_id: "user-1",
    storage: { key: "Output/x.png", size_bytes: 10, content_type: "image/png" },
    created_at: "2026-01-02T00:00:00Z",
    updated_at: "2026-01-02T00:00:00Z",
  };
}

function conversation(id: string, title: string): Conversation {
  return {
    id,
    project_id: "project-a",
    title,
    created_by: "user-1",
    created_at: "2026-01-03T00:00:00Z",
    updated_at: "2026-01-03T00:00:00Z",
  };
}

const projects: Project[] = [
  project("project-a", "Moonlight", "A short film"),
  project("project-b", "Moonrise"),
];
const assets: Asset[] = [
  asset("asset-a", "Moon concept"),
  asset("asset-tag", "Design frame", "ready", ["moonlight"]),
  asset("asset-deleted", "Moon deleted", "deleted"),
];
const conversations: Conversation[] = [conversation("convo-a", "Moon chat")];

describe("deriveSearchSuggest", () => {
  it("ranks suggestions in the same order and with the same scores as full search", () => {
    const full = deriveSearchResponse("moon", projects, assets, conversations);
    const suggestions = deriveSearchSuggest("moon", projects, assets, conversations);
    expect(suggestions.query).toBe("moon");
    expect(suggestions.total).toBe((full.results ?? []).length);
    expect((suggestions.suggestions ?? []).map((item) => item.id)).toEqual(
      (full.results ?? []).map((result) => result.id),
    );
    expect((suggestions.suggestions ?? []).map((item) => item.score)).toEqual(
      (full.results ?? []).map((result) => result.score),
    );
  });

  it("uses full-search sublabels: project description, asset type, conversation project name", () => {
    const suggestions = deriveSearchSuggest("moon", projects, assets, conversations);
    expect(suggestions.suggestions?.find((item) => item.id === "project-a")).toMatchObject({
      kind: "project",
      label: "Moonlight",
      sublabel: "A short film",
    });
    expect(suggestions.suggestions?.find((item) => item.id === "asset-a")).toMatchObject({
      kind: "asset",
      label: "Moon concept",
      sublabel: "image",
    });
    expect(suggestions.suggestions?.find((item) => item.id === "convo-a")).toMatchObject({
      kind: "conversation",
      label: "Moon chat",
      sublabel: "Moonlight",
    });
  });

  it("scores asset tag matches at 75% of a name match", () => {
    const suggestions = deriveSearchSuggest("moonlight", projects, [asset("asset-tag", "Frame", "ready", ["moonlight"])], []);
    expect(suggestions.suggestions?.find((item) => item.id === "asset-tag")?.score).toBe(0.75);
  });

  it("excludes soft-deleted assets", () => {
    const suggestions = deriveSearchSuggest("moon", projects, assets, conversations);
    expect(suggestions.suggestions?.some((item) => item.id === "asset-deleted")).toBe(false);
  });

  it("filters by kind without changing the score ordering", () => {
    const suggestions = deriveSearchSuggest("moon", projects, assets, conversations, {
      kind: "asset",
    });
    expect(suggestions.suggestions?.every((item) => item.kind === "asset")).toBe(true);
    expect(suggestions.total).toBe(2);
    expect(deriveSearchSuggest("moon", projects, assets, conversations, { kind: "project" }).total).toBe(2);
    expect(
      deriveSearchSuggest("moon", projects, assets, conversations, { kind: "conversation" }).total,
    ).toBe(1);
  });

  it("bounds the page with a whole-scope total counted before paging", () => {
    const suggestions = deriveSearchSuggest("moon", projects, assets, conversations, { limit: 2 });
    expect(suggestions.total).toBe(5);
    expect(suggestions.suggestions).toHaveLength(2);
  });

  it("returns an empty page for a blank or whitespace-only query", () => {
    expect(deriveSearchSuggest("", projects, assets, conversations)).toEqual({
      query: "",
      suggestions: [],
      total: 0,
    });
    expect(deriveSearchSuggest("   ", projects, assets, conversations)).toEqual({
      query: "   ",
      suggestions: [],
      total: 0,
    });
  });

  it("returns an empty page when nothing matches", () => {
    expect(deriveSearchSuggest("zzzz-no-match", projects, assets, conversations)).toEqual({
      query: "zzzz-no-match",
      suggestions: [],
      total: 0,
    });
  });
});

describe("validateSearchSuggestArgs", () => {
  it("accepts empty options and well-formed filters and limits", () => {
    expect(() => validateSearchSuggestArgs("moon")).not.toThrow();
    expect(() => validateSearchSuggestArgs("moon", { kind: "asset", limit: 50 })).not.toThrow();
  });

  it("rejects a blank or over-long query with a 422", () => {
    expect(() => validateSearchSuggestArgs("")).toThrowError(ApiError);
    expect(() => validateSearchSuggestArgs("x".repeat(201))).toThrowError(ApiError);
    try {
      validateSearchSuggestArgs("");
    } catch (cause) {
      expect(cause).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it("rejects an unknown kind with a 422", () => {
    expect(() => validateSearchSuggestArgs("moon", { kind: "mystery" as never })).toThrowError(
      ApiError,
    );
  });

  it.each([0, 51, -1, 1.5])("rejects an out-of-range limit (%s) with a 422", (limit) => {
    expect(() => validateSearchSuggestArgs("moon", { limit })).toThrowError(ApiError);
  });
});

describe("searchSuggestQueryParams", () => {
  it("maps options to the wire query string", () => {
    expect(searchSuggestQueryParams("moon", { kind: "conversation", limit: 5 })).toEqual({
      q: "moon",
      kind: "conversation",
      limit: 5,
    });
    expect(searchSuggestQueryParams("moon")).toEqual({
      q: "moon",
      kind: undefined,
      limit: undefined,
    });
  });
});
