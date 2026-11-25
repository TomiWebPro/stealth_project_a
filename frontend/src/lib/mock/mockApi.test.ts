import { afterEach, describe, expect, it } from "vitest";

import type { StreamEvent } from "../../types";
import { ASSET_TYPES } from "../assetStats";
import { COMMENT_REFERENCES } from "../commentStats";
import { MESSAGE_ROLES } from "../conversationStats";
import { buildCollaborationSignalKey } from "../collaborationOverview";
import { extensionId } from "../extensionFeed";
import { UPLOAD_STATUSES } from "../uploadStats";
import {
  ASSETS,
  ASSET_RELATIONSHIPS,
  ASSET_VERSIONS,
  COMMENTS,
  CONVERSATIONS,
  EXTENSIONS,
  JOBS,
  JOB_EVENTS,
  JOB_RETRIES,
  MESSAGES,
  OPERATION_CATALOG,
  ORGANIZATIONS,
  ORGANIZATION_MEMBERS,
  ORCHESTRATION_PLANS,
  ORCHESTRATION_RUNS,
  PIPELINE_CHAINS,
  PRESENCE,
  PROJECTS,
  PROVIDERS,
  REFERENCE_NOW,
  UPLOADS,
  USERS,
} from "./data";
import {
  clearMockFailures,
  fetchActivity,
  fetchActivityCalendar,
  fetchActivityDomainOverview,
  fetchActivityOverview,
  fetchActivityStats,
  fetchAsset,
  fetchAssetCalendar,
  fetchAssetDomainOverview,
  fetchAssetOverview,
  fetchAssetStats,
  fetchAssets,
  fetchAssetsByProject,
  fetchCapabilities,
  fetchCapabilityOverview,
  fetchCapabilityFeed,
  fetchCapabilityStats,
  fetchCapabilityDomainOverview,
  fetchChainOverview,
  fetchCollaborationCalendar,
  fetchCollaborationDomainOverview,
  fetchCollaborationFeed,
  fetchCollaborationOverview,
  fetchCollaborationStats,
  fetchConversation,
  fetchComments,
  fetchCommentOverview,
  fetchConversations,
  fetchConversationStats,
  fetchConversationDomainOverview,
  fetchConversationFeed,
  fetchConversationCalendar,
  fetchMessageFeed,
  fetchMessageCalendar,
  fetchMessageStats,
  fetchMessageDomainOverview,
  fetchConversationOverview,
  fetchMessageOverview,
  fetchCurrentUser,
  fetchDashboard,
  fetchEventOverview,
  fetchEventDomainOverview,
  fetchEventFeed,
  fetchEventStats,
  fetchExtension,
  fetchExtensions,
  fetchExtensionDomainOverview,
  fetchExtensionFeed,
  fetchExtensionOverview,
  fetchExtensionStats,
  fetchHealth,
  fetchVersion,
  fetchHomeSummary,
  fetchJob,
  fetchJobCalendar,
  fetchJobDomainOverview,
  fetchJobFeed,
  fetchJobLogs,
  fetchJobOverview,
  fetchJobQueue,
  fetchJobStats,
  fetchJobs,
  fetchJobsByProject,
  fetchLineageCalendar,
  fetchLineageDomainOverview,
  fetchLineageFeed,
  fetchLineageStats,
  fetchLineageOverview,
  fetchMessages,
  fetchOperations,
  fetchOperationStats,
  fetchOperationDomainOverview,
  fetchOperationExecutionStats,
  fetchOperationJobFeed,
  fetchOperationOverview,
  fetchOrganizationOverview,
  fetchOrganizationDomainOverview,
  fetchOrganizationStats,
  fetchUserCalendar,
  fetchUserDomainOverview,
  fetchUserFeed,
  fetchUserStats,
  fetchPipelineCalendar,
  fetchPipelineFeed,
  fetchPipelineOverview,
  fetchPipelineStats,
  fetchProjectOverview,
  openConversationStream,
  sendMessage,
  setMockFailure,
  fetchOrganizations,
  fetchOrchestrationRun,
  fetchOrchestrationStats,
  fetchOrchestrationFeed,
  fetchOrchestrationOverview,
  fetchOrchestrationCalendar,
  fetchPlanOverview,
  fetchRunOverview,
  fetchPresence,
  fetchProject,
  fetchProjectAudit,
  fetchProjectDetail,
  fetchProjectDomainOverview,
  fetchProjectFeed,
  fetchProjectStats,
  fetchProjects,
  fetchProvider,
  fetchProviders,
  fetchProviderDomainOverview,
  fetchProviderFeed,
  fetchProviderOverview,
  fetchProviderStats,
  fetchCommentCalendar,
  fetchPublishCalendar,
  fetchPublishDomainOverview,
  fetchPublishFeed,
  fetchPublishOverview,
  fetchPublishStats,
  fetchRecentAssets,
  fetchRetryCalendar,
  fetchRetryDomainOverview,
  fetchRetryFeed,
  fetchRetryOverview,
  fetchRetryStats,
  fetchSearch,
  fetchSearchCalendar,
  fetchSearchDomainOverview,
  fetchSearchFeed,
  fetchSearchOverview,
  fetchSearchStats,
  fetchStorageStats,
  fetchTagDomainOverview,
  fetchTagOverview,
  fetchTimeline,
  fetchTimelineCalendar,
  fetchTimelineDomainOverview,
  fetchTimelineOverview,
  fetchTimelineStats,
  fetchUploadCalendar,
  fetchUploadDomainOverview,
  fetchUploadFeed,
  fetchUploadOverview,
  fetchUploadStats,
  fetchMembershipOverview,
  fetchMembershipStats,
  fetchMembershipFeed,
  fetchMembershipDomainOverview,
  fetchMembershipCalendar,
  fetchUserOverview,
  fetchCommentDomainOverview,
  fetchCommentStats,
  fetchCommentFeed,
  fetchVersionCalendar,
  fetchVersionDomainOverview,
  fetchVersionFeed,
  fetchVersionOverview,
  fetchVersionStats,
  fetchWorkflowTemplates,
  resetMockAssets,
  updateAsset,
} from "./mockApi";

afterEach(() => {
  resetMockAssets();
  clearMockFailures();
});

describe("mock API health and version probes (C729)", () => {
  it("returns the same liveness and build payloads as the live router", async () => {
    await expect(fetchHealth()).resolves.toEqual({ status: "ok", version: "0.2.0" });
    await expect(fetchVersion()).resolves.toEqual({ api_version: "v1", build: "0.2.0" });
  });
});

describe("mock API dashboard", () => {
  it("derives a populated snapshot from the authoritative seeds", async () => {
    const summary = await fetchDashboard();
    expect(summary.counts.projects).toBe(PROJECTS.length);
    expect(summary.counts.assets).toBeGreaterThan(0);
    expect(summary.recent_assets?.length).toBeGreaterThan(0);
    expect(summary.generated_at).toBeTruthy();
  });

  it("honours recent_limit and mirrors router validation", async () => {
    expect((await fetchDashboard({ recentLimit: 2 })).recent_assets).toHaveLength(2);
    await expect(fetchDashboard({ recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchDashboard({ recentLimit: 51 })).rejects.toMatchObject({ status: 422 });
  });

  it("surfaces the injectable failure state", async () => {
    setMockFailure("dashboard");
    await expect(fetchDashboard()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API workspace activity (C29)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated, newest-first feed from the authoritative seeds", async () => {
    const feed = await fetchActivity();
    expect((feed.events ?? []).length).toBeGreaterThan(0);
    expect(feed.total).toBeGreaterThanOrEqual(feed.events?.length ?? 0);
    const timestamps = (feed.events ?? []).map((event) => Date.parse(event.timestamp));
    expect(timestamps).toEqual([...timestamps].sort((a, b) => b - a));
    expect(new Set((feed.events ?? []).map((event) => event.kind)).size).toBeGreaterThan(1);
  });

  it("scopes to a project, filters by kind and caps with limit", async () => {
    const scoped = await fetchActivity({ projectId: filmId });
    expect((scoped.events ?? []).every((event) => event.project_id === filmId)).toBe(true);

    const jobsOnly = await fetchActivity({ projectId: filmId, kind: "job", limit: 2 });
    expect(jobsOnly.events).toHaveLength(2);
    expect(jobsOnly.events?.every((event) => event.kind === "job")).toBe(true);
    expect(jobsOnly.total).toBeGreaterThanOrEqual(jobsOnly.events?.length ?? 0);
  });

  it("returns an empty feed for a project with no activity and 404s for an unknown one", async () => {
    expect(await fetchActivity({ projectId: emptyId })).toEqual({ events: [], total: 0 });
    await expect(fetchActivity({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
  });

  it("mirrors router validation and surfaces the injected failure state", async () => {
    await expect(fetchActivity({ kind: "bogus" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchActivity({ limit: 0 })).rejects.toMatchObject({ status: 422 });

    setMockFailure("activity");
    await expect(fetchActivity()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API unified timeline (C365 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated newest-first timeline from the authoritative seeds", async () => {
    const timeline = await fetchTimeline();
    expect((timeline.items ?? []).length).toBeGreaterThan(0);
    expect((timeline.items ?? []).length).toBeLessThanOrEqual(50);
    expect(timeline.total).toBeGreaterThanOrEqual((timeline.items ?? []).length);
    expect(timeline.generated_at).toBe(REFERENCE_NOW);
    expect(timeline.by_kind?.map((entry) => entry.kind)).toEqual([
      "project",
      "asset",
      "job",
      "conversation",
      "message",
      "comment",
      "upload",
    ]);
  });

  it("honors project scope, empty scopes and the unknown-project 404", async () => {
    const scoped = await fetchTimeline({ projectId: filmId });
    expect((scoped.items ?? []).every((entry) => entry.project_id === filmId)).toBe(true);

    // The seeded "Blank Slate" project carries only its own project row and an
    // empty conversation — no assets, jobs, messages, comments or uploads.
    const empty = await fetchTimeline({ projectId: emptyId });
    expect((empty.items ?? []).every((entry) => entry.project_id === emptyId)).toBe(true);
    for (const kind of ["asset", "job", "message", "comment", "upload"] as const) {
      expect(empty.by_kind?.find((entry) => entry.kind === kind)?.count).toBe(0);
    }

    await expect(fetchTimeline({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
  });

  it("mirrors router validation and surfaces the injected failure state", async () => {
    await expect(fetchTimeline({ kind: "bogus" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchTimeline({ limit: 101 })).rejects.toMatchObject({ status: 422 });

    setMockFailure("timeline");
    await expect(fetchTimeline()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
  });
});

describe("mock API timeline statistics (C369 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the timeline feed", async () => {
    const stats = await fetchTimelineStats();
    const feed = await fetchTimeline();
    expect(stats.total_entries).toBe(feed.total);
    expect(stats.generated_at).toBe(REFERENCE_NOW);
    expect(stats.by_kind?.map((entry) => entry.kind)).toEqual([
      "project",
      "asset",
      "job",
      "conversation",
      "message",
      "comment",
      "upload",
    ]);
    expect((stats.by_kind ?? []).reduce((sum, entry) => sum + entry.count, 0)).toBe(
      stats.total_entries,
    );
    expect((stats.by_project ?? []).reduce((sum, entry) => sum + entry.entries, 0)).toBe(
      stats.total_entries,
    );
    expect(stats.total_projects).toBe((stats.by_project ?? []).length);
  });

  it("honors project scope and zero-fills the quiet scope's buckets", async () => {
    const scoped = await fetchTimelineStats({ projectId: filmId });
    expect((scoped.by_project ?? []).every((entry) => entry.project_id === filmId)).toBe(true);
    expect(scoped.total_projects).toBe(1);

    // The seeded "Blank Slate" project carries only its own project row and an
    // empty conversation — no assets, jobs, messages, comments or uploads.
    const quiet = await fetchTimelineStats({ projectId: emptyId });
    expect((quiet.by_project ?? []).every((entry) => entry.project_id === emptyId)).toBe(true);
    expect(quiet.total_projects).toBe(1);
    for (const kind of ["asset", "job", "message", "comment", "upload"] as const) {
      expect(quiet.by_kind?.find((entry) => entry.kind === kind)?.count).toBe(0);
    }
    expect(quiet.newest_entry_at).not.toBeNull();
  });

  it("mirrors router validation, unknown-project 404 and the injected failure", async () => {
    await expect(fetchTimelineStats({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(fetchTimelineStats({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("timelineStats");
    await expect(fetchTimelineStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
  });
});

describe("mock API timeline-domain overview (C570 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a snapshot that agrees with the authoritative stats and feed views", async () => {
    const overview = await fetchTimelineDomainOverview();
    const stats = await fetchTimelineStats();
    const feed = await fetchTimeline();

    expect(overview.counts).toEqual({
      total_entries: stats.total_entries,
      total_projects: stats.total_projects,
    });
    expect(overview.by_kind).toEqual(stats.by_kind);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.newest_entry_at).toBe(stats.newest_entry_at);
    expect(overview.recent_entries).toEqual((feed.items ?? []).slice(0, 5));
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("bounds only the recent page and narrows it by kind", async () => {
    const whole = await fetchTimelineDomainOverview();
    const limited = await fetchTimelineDomainOverview({ recentLimit: 1 });
    const filtered = await fetchTimelineDomainOverview({ kind: "asset" });

    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_kind).toEqual(whole.by_kind);
    expect(limited.recent_entries).toEqual(whole.recent_entries?.slice(0, 1));
    expect(filtered.counts).toEqual(whole.counts);
    expect(filtered.recent_entries?.every((entry) => entry.kind === "asset")).toBe(true);
  });

  it("applies the project scope to both projections", async () => {
    const scoped = await fetchTimelineDomainOverview({ projectId: filmId });
    expect(scoped.counts.total_projects).toBe(1);
    expect(scoped.recent_entries?.every((entry) => entry.project_id === filmId)).toBe(true);
  });

  it("mirrors router validation, unknown-project 404 and the injected failure", async () => {
    await expect(fetchTimelineDomainOverview({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(fetchTimelineDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchTimelineDomainOverview({ kind: "bogus" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("timelineDomainOverview");
    await expect(fetchTimelineDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
  });
});

describe("mock API job-domain overview (C479 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchJobDomainOverview();
    const stats = await fetchJobStats();
    const feed = await fetchJobFeed({ limit: 5 });

    expect(overview.counts).toEqual({
      total: stats.total,
      in_flight: stats.in_flight,
      completed: stats.completed,
      success_rate: stats.success_rate,
      average_duration_seconds: stats.average_duration_seconds,
    });
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_operation).toEqual(stats.by_operation);
    expect(overview.recent_jobs).toEqual(feed.items);
    expect(overview.recent_jobs).toHaveLength(5);
    expect(overview.recent_jobs?.map((item) => item.created_at)).toEqual(
      [...(overview.recent_jobs ?? [])]
        .map((item) => item.created_at)
        .sort((a, b) => b.localeCompare(a)),
    );
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes to one project and zero-fills an empty project", async () => {
    const scoped = await fetchJobDomainOverview({ projectId: filmId });
    expect(scoped.recent_jobs?.every((item) => item.project_id === filmId)).toBe(true);
    expect(scoped.counts.total).toBeGreaterThan(0);

    const empty = await fetchJobDomainOverview({ projectId: emptyId });
    expect(empty.counts.total).toBe(0);
    expect((empty.by_status ?? []).every((bucket) => bucket.count === 0)).toBe(true);
    expect(empty.by_operation).toEqual([]);
    expect(empty.recent_jobs).toEqual([]);
  });

  it("bounds only the recent page and mirrors validation, 404 and injected failure", async () => {
    const whole = await fetchJobDomainOverview();
    const limited = await fetchJobDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.by_operation).toEqual(whole.by_operation);
    expect(limited.recent_jobs).toEqual(whole.recent_jobs?.slice(0, 1));

    await expect(fetchJobDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchJobDomainOverview({ recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchJobDomainOverview({ recentLimit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchJobDomainOverview({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("jobDomainOverview");
    await expect(fetchJobDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API project-domain overview (C483 follow-up)", () => {
  const studioOrgId =
    PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.org_id ?? "";
  const unknownOrgId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchProjectDomainOverview();
    const stats = await fetchProjectStats();
    const feed = await fetchProjectFeed({ limit: 5 });

    expect(overview.counts).toEqual({
      total: stats.total,
      active: stats.active,
      archived: stats.archived,
      total_assets: stats.total_assets,
      total_conversations: stats.total_conversations,
      total_jobs: stats.total_jobs,
      average_assets_per_project: stats.average_assets_per_project,
      average_jobs_per_project: stats.average_jobs_per_project,
    });
    expect(overview.by_lifecycle).toEqual(stats.by_lifecycle);
    expect(overview.recent_projects).toEqual(feed.items);
    expect(overview.recent_projects).toHaveLength(5);
    expect(overview.newest_project_at).toBe(stats.newest_project_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes to one organization and zero-fills an unknown org", async () => {
    const scoped = await fetchProjectDomainOverview({ orgId: studioOrgId });
    expect(scoped.recent_projects?.every((item) => item.org_id === studioOrgId)).toBe(true);
    expect(scoped.counts.total).toBeGreaterThan(0);

    const empty = await fetchProjectDomainOverview({ orgId: unknownOrgId });
    expect(empty.counts.total).toBe(0);
    expect((empty.by_lifecycle ?? []).every((bucket) => bucket.count === 0)).toBe(true);
    expect(empty.recent_projects).toEqual([]);
    expect(empty.newest_project_at).toBeNull();
  });

  it("bounds only the recent page and mirrors validation and injected failure", async () => {
    const whole = await fetchProjectDomainOverview();
    const limited = await fetchProjectDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_lifecycle).toEqual(whole.by_lifecycle);
    expect(limited.newest_project_at).toBe(whole.newest_project_at);
    expect(limited.recent_projects).toEqual(whole.recent_projects?.slice(0, 1));

    await expect(fetchProjectDomainOverview({ orgId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchProjectDomainOverview({ recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchProjectDomainOverview({ recentLimit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("projectDomainOverview");
    await expect(fetchProjectDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API job calendar (C386 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a newest-first day page that agrees with the job feed", async () => {
    const calendar = await fetchJobCalendar({ limit: 365 });
    const feed = await fetchJobFeed();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.total_jobs).toBe(feed.total);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_jobs,
    );
    expect(calendar.by_status?.map((bucket) => bucket.status)).toEqual([
      "queued",
      "running",
      "succeeded",
      "failed",
      "canceled",
    ]);
    expect((calendar.by_status ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_jobs,
    );
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const day of calendar.days ?? []) {
      expect(day.by_status?.map((bucket) => bucket.status)).toEqual(
        calendar.by_status?.map((bucket) => bucket.status),
      );
    }
  });

  it("bounds only the page and scopes by project and status", async () => {
    const scoped = await fetchJobCalendar({ projectId: filmId });
    expect((scoped.days ?? []).length).toBeLessThanOrEqual(scoped.total);
    const statusScoped = await fetchJobCalendar({ status: "failed" });
    expect(statusScoped.by_status?.find((bucket) => bucket.status === "failed")?.count).toBe(
      statusScoped.total_jobs,
    );
    const full = await fetchJobCalendar();
    const limited = await fetchJobCalendar({ limit: 1 });
    expect(limited.days).toEqual(full.days?.slice(0, 1));
    expect(limited.total).toBe(full.total);
    expect(limited.total_jobs).toBe(full.total_jobs);
    expect(limited.by_status).toEqual(full.by_status);
  });

  it("mirrors router validation, unknown-project 404 and the injected failure", async () => {
    await expect(fetchJobCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(fetchJobCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchJobCalendar({ status: "unknown" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchJobCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchJobCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("jobCalendar");
    await expect(fetchJobCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchJobCalendar()).resolves.toBeDefined();
  });
});

describe("mock API asset calendar (C390 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a newest-first day page with zero-filled per-type buckets", async () => {
    const calendar = await fetchAssetCalendar({ limit: 365 });
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.by_type?.map((bucket) => bucket.type)).toContain("image");
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_assets,
    );
    expect((calendar.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_assets,
    );
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const day of calendar.days ?? []) {
      expect(day.by_type?.map((bucket) => bucket.type)).toEqual(
        calendar.by_type?.map((bucket) => bucket.type),
      );
    }
  });

  it("bounds only the page and scopes by project and type", async () => {
    const scoped = await fetchAssetCalendar({ projectId: filmId });
    expect((scoped.days ?? []).length).toBeLessThanOrEqual(scoped.total);
    const typed = await fetchAssetCalendar({ type: "image" });
    expect(typed.by_type?.find((bucket) => bucket.type !== "image")?.count ?? 0).toBe(0);
    const full = await fetchAssetCalendar();
    const limited = await fetchAssetCalendar({ limit: 1 });
    expect(limited.days).toEqual(full.days?.slice(0, 1));
    expect(limited.total).toBe(full.total);
    expect(limited.total_assets).toBe(full.total_assets);
    expect(limited.by_type).toEqual(full.by_type);
  });

  it("mirrors router validation, unknown-project 404 and the injected failure", async () => {
    await expect(fetchAssetCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(fetchAssetCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchAssetCalendar({ type: "unknown" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchAssetCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchAssetCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("assetCalendar");
    await expect(fetchAssetCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchAssetCalendar()).resolves.toBeDefined();
  });
});

describe("mock API version calendar (C394 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a newest-first day page with ascending per-version buckets", async () => {
    const calendar = await fetchVersionCalendar({ limit: 365 });
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.by_version?.map((bucket) => bucket.version)).toEqual(
      [...(calendar.by_version ?? []).map((bucket) => bucket.version)].sort((a, b) => a - b),
    );
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_versions,
    );
    expect((calendar.by_version ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_versions,
    );
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const day of calendar.days ?? []) {
      const versions = (day.by_version ?? []).map((bucket) => bucket.version);
      expect(versions).toEqual([...versions].sort((a, b) => a - b));
      expect((day.by_version ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(day.count);
    }
  });

  it("bounds only the page and scopes by project", async () => {
    const scoped = await fetchVersionCalendar({ projectId: filmId });
    expect((scoped.days ?? []).length).toBeLessThanOrEqual(scoped.total);
    const full = await fetchVersionCalendar();
    const limited = await fetchVersionCalendar({ limit: 1 });
    expect(limited.days).toEqual(full.days?.slice(0, 1));
    expect(limited.total).toBe(full.total);
    expect(limited.total_versions).toBe(full.total_versions);
    expect(limited.by_version).toEqual(full.by_version);
  });

  it("mirrors router validation, unknown-project 404 and the injected failure", async () => {
    await expect(fetchVersionCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(fetchVersionCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchVersionCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchVersionCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("versionCalendar");
    await expect(fetchVersionCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchVersionCalendar()).resolves.toBeDefined();
  });
});

describe("mock API publish calendar (C398 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a newest-first day page with zero-filled per-type buckets", async () => {
    const calendar = await fetchPublishCalendar({ limit: 365 });
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.by_type?.map((bucket) => bucket.type)).toEqual(ASSET_TYPES);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_published,
    );
    expect((calendar.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_published,
    );
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const day of calendar.days ?? []) {
      expect(day.by_type?.map((bucket) => bucket.type)).toEqual(ASSET_TYPES);
      expect((day.by_type ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(day.count);
    }
  });

  it("bounds only the page and scopes by project", async () => {
    const scoped = await fetchPublishCalendar({ projectId: filmId });
    expect((scoped.days ?? []).length).toBeLessThanOrEqual(scoped.total);
    const full = await fetchPublishCalendar();
    const limited = await fetchPublishCalendar({ limit: 1 });
    expect(limited.days).toEqual(full.days?.slice(0, 1));
    expect(limited.total).toBe(full.total);
    expect(limited.total_published).toBe(full.total_published);
    expect(limited.by_type).toEqual(full.by_type);
  });

  it("mirrors router validation, unknown-project 404 and the injected failure", async () => {
    await expect(fetchPublishCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(fetchPublishCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchPublishCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchPublishCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("publishCalendar");
    await expect(fetchPublishCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchPublishCalendar()).resolves.toBeDefined();
  });
});

describe("mock API activity calendar (C382 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a newest-first day page that agrees with the activity feed", async () => {
    const calendar = await fetchActivityCalendar({ limit: 365 });
    const feed = await fetchActivity();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.total_events).toBe(feed.total);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_events,
    );
    expect(calendar.by_kind?.map((bucket) => bucket.kind)).toEqual([
      "asset",
      "publish",
      "job",
      "comment",
    ]);
    expect((calendar.by_kind ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_events,
    );
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const day of calendar.days ?? []) {
      expect(day.by_kind?.map((bucket) => bucket.kind)).toEqual(
        calendar.by_kind?.map((bucket) => bucket.kind),
      );
    }
  });

  it("bounds only the page and scopes by project", async () => {
    const scoped = await fetchActivityCalendar({ projectId: filmId });
    expect((scoped.days ?? []).length).toBeLessThanOrEqual(scoped.total);
    const full = await fetchActivityCalendar();
    const limited = await fetchActivityCalendar({ limit: 1 });
    expect(limited.days).toEqual(full.days?.slice(0, 1));
    expect(limited.total).toBe(full.total);
    expect(limited.total_events).toBe(full.total_events);
    expect(limited.by_kind).toEqual(full.by_kind);
  });

  it("mirrors router validation, unknown-project 404 and the injected failure", async () => {
    await expect(fetchActivityCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(fetchActivityCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchActivityCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchActivityCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("activityCalendar");
    await expect(fetchActivityCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchActivityCalendar()).resolves.toBeDefined();
  });
});

describe("mock API timeline activity calendar (C378 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a newest-first day page that agrees with the timeline feed", async () => {
    // Ask for every active day so the whole-scope day counts can be compared to
    // the feed total; the 30-day default page is checked separately below.
    const calendar = await fetchTimelineCalendar({ limit: 365 });
    const feed = await fetchTimeline();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.total_entries).toBe(feed.total);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_entries,
    );
    expect(calendar.by_kind?.map((bucket) => bucket.kind)).toEqual([
      "project",
      "asset",
      "job",
      "conversation",
      "message",
      "comment",
      "upload",
    ]);
    expect((calendar.by_kind ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_entries,
    );
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const day of calendar.days ?? []) {
      expect(day.by_kind?.map((bucket) => bucket.kind)).toEqual(calendar.by_kind?.map((b) => b.kind));
    }
  });

  it("bounds only the page and scopes by project", async () => {
    const scoped = await fetchTimelineCalendar({ projectId: filmId });
    expect((scoped.days ?? []).length).toBeLessThanOrEqual(scoped.total);
    const full = await fetchTimelineCalendar();
    const limited = await fetchTimelineCalendar({ limit: 1 });
    expect(limited.days).toEqual(full.days?.slice(0, 1));
    expect(limited.total).toBe(full.total);
    expect(limited.total_entries).toBe(full.total_entries);
    expect(limited.by_kind).toEqual(full.by_kind);
  });

  it("mirrors router validation, unknown-project 404 and the injected failure", async () => {
    await expect(fetchTimelineCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(fetchTimelineCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchTimelineCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchTimelineCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("timelineCalendar");
    await expect(fetchTimelineCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchTimelineCalendar()).resolves.toBeDefined();
  });
});

describe("mock API single timeline-entry overview (C374 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const entryKey = `project:${filmId}`;
  const missingKey = `project:00000000-0000-4000-8000-000000000000`;

  it("derives a populated snapshot that agrees with the timeline feed", async () => {
    const overview = await fetchTimelineOverview(entryKey);
    const feed = await fetchTimeline();
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.entry_key).toBe(entryKey);
    expect(overview?.kind).toBe("project");
    expect(overview?.entry_id).toBe(filmId);
    expect(overview?.project_id).toBe(filmId);
    expect(overview?.project_name).toContain("Moonshot");
    expect(overview?.counts.workspace_entries).toBe(feed.total);
    expect(overview?.counts.project_entries).toBeGreaterThan(0);
    expect(overview?.counts.by_kind?.map((row) => row.kind)).toEqual([
      "project",
      "asset",
      "job",
      "conversation",
      "message",
      "comment",
      "upload",
    ]);
    expect((overview?.counts.by_kind ?? []).reduce((sum, row) => sum + row.count, 0)).toBe(
      overview?.counts.project_entries,
    );
  });

  it("bounds the sibling page while keeping counts unbounded", async () => {
    const limited = await fetchTimelineOverview(entryKey, { recentLimit: 1 });
    const full = await fetchTimelineOverview(entryKey, { recentLimit: 50 });
    expect(limited?.recent_entries).toHaveLength(1);
    expect(full?.counts.project_entries).toBe(full?.recent_entries?.length);
    expect(limited?.counts.project_entries).toBe(full?.counts.project_entries);
  });

  it("resolves unknown entries to undefined and mirrors 422 validation", async () => {
    await expect(fetchTimelineOverview(missingKey)).resolves.toBeUndefined();
    await expect(fetchTimelineOverview(`message:${filmId}`)).resolves.toBeUndefined();
    await expect(fetchTimelineOverview("not-a-key")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchTimelineOverview(entryKey, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
  });

  it("surfaces the injected failure state", async () => {
    setMockFailure("timelineOverview");
    await expect(fetchTimelineOverview(entryKey)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchTimelineOverview(entryKey)).resolves.toBeDefined();
  });
});

describe("mock API conversation stats (C45 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot from the authoritative seeds", async () => {
    const stats = await fetchConversationStats();
    expect(stats.total_conversations).toBe(3);
    expect(stats.total_messages).toBe(5);
    expect(stats.average_messages_per_conversation).toBeCloseTo(5 / 3, 3);
    expect(stats.last_activity_at).toBeTruthy();
    expect(stats.by_role?.reduce((sum, entry) => sum + entry.count, 0)).toBe(5);
    expect(stats.by_status?.reduce((sum, entry) => sum + entry.count, 0)).toBe(5);
    expect(stats.generated_at).toBeTruthy();
  });

  it("scopes conversations and messages to one project", async () => {
    const scoped = await fetchConversationStats({ projectId: filmId });
    const filmConversations = CONVERSATIONS.filter(
      (conversation) => conversation.project_id === filmId,
    );
    expect(scoped.total_conversations).toBe(filmConversations.length);
    expect(scoped.total_messages).toBeGreaterThan(0);
    expect(scoped.total_messages).toBeLessThan(5);
  });

  it("returns an empty snapshot for a project whose conversation has no messages", async () => {
    const stats = await fetchConversationStats({ projectId: emptyId });
    expect(stats.total_conversations).toBe(1);
    expect(stats.total_messages).toBe(0);
    expect(stats.average_messages_per_conversation).toBe(0);
    expect(stats.last_activity_at).toBeTruthy();
  });

  it("mirrors router validation, 404s unknown projects and surfaces the injected failure", async () => {
    await expect(fetchConversationStats({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchConversationStats({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("conversationStats");
    await expect(fetchConversationStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API conversation-domain overview (C488 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchConversationDomainOverview();
    const stats = await fetchConversationStats();
    const feed = await fetchConversationFeed({ limit: 5 });

    expect(overview.counts).toEqual({
      total_conversations: stats.total_conversations,
      total_messages: stats.total_messages,
      average_messages_per_conversation: stats.average_messages_per_conversation,
    });
    expect(overview.by_role).toEqual(stats.by_role);
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.recent_conversations).toEqual(feed.items);
    expect(overview.recent_conversations).toHaveLength(3);
    expect(overview.last_activity_at).toBe(stats.last_activity_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the whole snapshot to one project", async () => {
    const scoped = await fetchConversationDomainOverview({ projectId: filmId });
    expect(scoped.counts.total_conversations).toBeGreaterThan(0);
    expect(
      scoped.recent_conversations?.every((item) => item.project_id === filmId),
    ).toBe(true);
  });

  it("bounds only the recent page and mirrors validation, 404 and injected failure", async () => {
    const whole = await fetchConversationDomainOverview();
    const limited = await fetchConversationDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_role).toEqual(whole.by_role);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.last_activity_at).toBe(whole.last_activity_at);
    expect(limited.recent_conversations).toEqual(whole.recent_conversations?.slice(0, 1));

    await expect(fetchConversationDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchConversationDomainOverview({ recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchConversationDomainOverview({ recentLimit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchConversationDomainOverview({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("conversationDomainOverview");
    await expect(fetchConversationDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API asset stats (C49 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot from the authoritative asset seeds", async () => {
    const stats = await fetchAssetStats();
    expect(stats.total).toBe(ASSETS.filter((asset) => asset.status !== "deleted").length);
    expect(stats.total_size_bytes).toBeGreaterThan(0);
    expect(stats.total_versions).toBeGreaterThanOrEqual(stats.total);
    expect(stats.newest_asset_at).toBeTruthy();
    expect(stats.by_type?.reduce((sum, entry) => sum + entry.count, 0)).toBe(stats.total);
    expect(stats.by_status?.reduce((sum, entry) => sum + entry.count, 0)).toBe(stats.total);
    expect(stats.generated_at).toBeTruthy();
  });

  it("scopes every metric to one project and yields zeros for an empty one", async () => {
    const scoped = await fetchAssetStats({ projectId: filmId });
    expect(scoped.total).toBe(
      ASSETS.filter(
        (asset) => asset.project_id === filmId && asset.status !== "deleted",
      ).length,
    );
    expect(
      (scoped.by_type ?? []).reduce((sum, entry) => sum + entry.count, 0),
    ).toBe(scoped.total);

    const empty = await fetchAssetStats({ projectId: emptyId });
    expect(empty.total).toBe(0);
    expect(empty.newest_asset_at).toBeNull();
    expect(empty.total_size_bytes).toBe(0);
  });

  it("mirrors router validation, 404s unknown projects and surfaces the injected failure", async () => {
    await expect(fetchAssetStats({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchAssetStats({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("assetStats");
    await expect(fetchAssetStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API project stats (C53 follow-up)", () => {
  const orgId = PROJECTS[0]?.org_id ?? "";

  it("derives a populated snapshot from the authoritative seeds", async () => {
    const stats = await fetchProjectStats();
    expect(stats.total).toBe(PROJECTS.length);
    expect(stats.active + stats.archived).toBe(PROJECTS.length);
    expect(stats.by_lifecycle).toEqual([
      { lifecycle: "active", count: stats.active },
      { lifecycle: "archived", count: stats.archived },
    ]);
    expect(stats.total_assets).toBeGreaterThan(0);
    expect(stats.total_conversations).toBeGreaterThan(0);
    expect(stats.total_jobs).toBeGreaterThan(0);
    expect(stats.newest_project_at).toBeTruthy();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes every metric to one organization and zeroes an unknown org", async () => {
    const scoped = await fetchProjectStats({ orgId });
    expect(scoped.total).toBe(PROJECTS.filter((project) => project.org_id === orgId).length);

    const unknown = await fetchProjectStats({ orgId: "00000000-0000-4000-8000-000000000000" });
    expect(unknown.total).toBe(0);
    expect(unknown.by_lifecycle).toEqual([
      { lifecycle: "active", count: 0 },
      { lifecycle: "archived", count: 0 },
    ]);
    expect(unknown.newest_project_at).toBeNull();
  });

  it("mirrors router validation and surfaces the injected failure", async () => {
    await expect(fetchProjectStats({ orgId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("projectStats");
    await expect(fetchProjectStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API organization stats (C69 follow-up)", () => {
  const orgId = ORGANIZATIONS[0]?.id ?? "";

  it("derives a populated snapshot from the authoritative auth seeds", async () => {
    const stats = await fetchOrganizationStats();
    expect(stats.total_organizations).toBe(ORGANIZATIONS.length);
    expect(stats.total_members).toBe(ORGANIZATION_MEMBERS.length);
    expect(stats.total_users).toBe(USERS.length);
    expect(stats.by_role?.reduce((sum, entry) => sum + entry.members, 0)).toBe(
      ORGANIZATION_MEMBERS.length,
    );
    expect(stats.by_organization?.reduce((sum, entry) => sum + entry.members, 0)).toBe(
      ORGANIZATION_MEMBERS.length,
    );
    expect(stats.average_members_per_org).toBe(ORGANIZATION_MEMBERS.length / ORGANIZATIONS.length);
    expect(stats.newest_org_at).toBeTruthy();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes members and orgs to one organization and zeroes an unknown org", async () => {
    const scoped = await fetchOrganizationStats({ orgId });
    expect(scoped.total_organizations).toBe(1);
    expect(scoped.total_members).toBe(ORGANIZATION_MEMBERS.filter((m) => m.org_id === orgId).length);
    expect(scoped.by_organization).toEqual([{ org_id: orgId, members: scoped.total_members }]);

    const unknown = await fetchOrganizationStats({ orgId: "00000000-0000-4000-8000-000000000000" });
    expect(unknown.total_organizations).toBe(0);
    expect(unknown.total_members).toBe(0);
    // The user total stays global even for an unknown org scope.
    expect(unknown.total_users).toBe(USERS.length);
    expect(unknown.by_organization).toEqual([]);
    expect(unknown.newest_org_at).toBeNull();
  });

  it("mirrors router validation and surfaces the injected failure", async () => {
    await expect(fetchOrganizationStats({ orgId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("organizationStats");
    await expect(fetchOrganizationStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API organization-domain overview (C541 follow-up)", () => {
  const orgId = ORGANIZATIONS[0]?.id ?? "";

  it("derives a populated snapshot agreeing with the organization stats/feed", async () => {
    const overview = await fetchOrganizationDomainOverview();
    const stats = await fetchOrganizationStats();

    expect(overview.generated_at).toBe(REFERENCE_NOW);
    expect(overview.counts.total_organizations).toBe(stats.total_organizations);
    expect(overview.counts.total_members).toBe(stats.total_members);
    expect(overview.counts.total_users).toBe(stats.total_users);
    expect(overview.counts.average_members_per_org).toBe(stats.average_members_per_org);
    expect(overview.by_role).toEqual(stats.by_role);
    expect(overview.by_organization).toEqual(stats.by_organization);
    expect(overview.newest_org_at).toBe(stats.newest_org_at);
    expect((overview.recent_organizations ?? []).length).toBeGreaterThan(0);
  });

  it("narrows the whole snapshot by org and bounds only the recent page", async () => {
    const whole = await fetchOrganizationDomainOverview();
    const scoped = await fetchOrganizationDomainOverview({ orgId });
    const limited = await fetchOrganizationDomainOverview({ recentLimit: 1 });

    expect(scoped.counts.total_organizations).toBe(1);
    expect(scoped.counts.total_users).toBe(whole.counts.total_users);
    expect(scoped.recent_organizations).toHaveLength(1);
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_role).toEqual(whole.by_role);
    expect(limited.recent_organizations).toEqual(whole.recent_organizations?.slice(0, 1));
  });

  it("zero-fills an unknown org and mirrors router-style 422 validation", async () => {
    const unknown = await fetchOrganizationDomainOverview({
      orgId: "00000000-0000-4000-8000-000000000000",
    });
    expect(unknown.counts.total_organizations).toBe(0);
    expect(unknown.recent_organizations).toEqual([]);

    await expect(
      fetchOrganizationDomainOverview({ orgId: "not-a-uuid" }),
    ).rejects.toMatchObject({ status: 422, code: "validation_error" });
    await expect(fetchOrganizationDomainOverview({ recentLimit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
  });

  it("injects a failure for the organization-domain overview domain", async () => {
    setMockFailure("organizationDomainOverview");
    await expect(fetchOrganizationDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API user-domain overview (C550 follow-up)", () => {
  const orgId = ORGANIZATIONS[0]?.id ?? "";

  it("derives a populated snapshot agreeing with the user stats/feed projections", async () => {
    const overview = await fetchUserDomainOverview();
    const stats = await fetchUserStats();
    const feed = await fetchUserFeed();

    expect(overview.generated_at).toBe(REFERENCE_NOW);
    expect(overview.counts.total_users).toBe(stats.total_users);
    expect(overview.counts.with_avatar).toBe(stats.with_avatar);
    expect(overview.counts.total_memberships).toBe(stats.total_memberships);
    expect(overview.counts.average_memberships_per_user).toBe(stats.average_memberships_per_user);
    expect(overview.by_role).toEqual(stats.by_role);
    expect(overview.by_organization).toEqual(stats.by_organization);
    expect(overview.newest_user_at).toBe(stats.newest_user_at);
    expect(overview.recent_users).toEqual((feed.items ?? []).slice(0, 5));
    expect((overview.recent_users ?? []).length).toBeGreaterThan(0);
  });

  it("narrows the whole snapshot by org and bounds only the recent page", async () => {
    const whole = await fetchUserDomainOverview();
    const scoped = await fetchUserDomainOverview({ orgId });
    const limited = await fetchUserDomainOverview({ recentLimit: 1 });

    expect(scoped.counts.total_users).toBe(whole.counts.total_users);
    expect(scoped.counts.total_memberships).toBe(
      (await fetchUserStats({ orgId })).total_memberships,
    );
    expect(scoped.recent_users?.length).toBeGreaterThan(0);
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_role).toEqual(whole.by_role);
    expect(limited.recent_users).toEqual(whole.recent_users?.slice(0, 1));
  });

  it("zero-fills an unknown org and mirrors router-style 422 validation", async () => {
    const unknown = await fetchUserDomainOverview({
      orgId: "00000000-0000-4000-8000-000000000000",
    });
    expect(unknown.counts.total_memberships).toBe(0);
    expect(unknown.recent_users?.every((item) => item.membership_count === 0)).toBe(true);

    await expect(
      fetchUserDomainOverview({ orgId: "not-a-uuid" }),
    ).rejects.toMatchObject({ status: 422, code: "validation_error" });
    await expect(fetchUserDomainOverview({ recentLimit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
  });

  it("injects a failure for the user-domain overview domain", async () => {
    setMockFailure("userDomainOverview");
    await expect(fetchUserDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API organization overview (C226 follow-up)", () => {
  const orgId = ORGANIZATIONS[0]?.id ?? "";

  it("derives a populated snapshot from the authoritative auth/project seeds", async () => {
    const overview = await fetchOrganizationOverview(orgId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.org_id).toBe(orgId);
    expect(overview?.name).toBe(ORGANIZATIONS[0]?.name);
    expect(overview?.slug).toBe(ORGANIZATIONS[0]?.slug);
    expect(overview?.counts.members).toBe(
      ORGANIZATION_MEMBERS.filter((member) => member.org_id === orgId).length,
    );
    expect(overview?.counts.projects).toBe(
      PROJECTS.filter((project) => project.org_id === orgId).length,
    );
    expect(overview?.by_role?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(
      overview?.counts.members,
    );
    expect(overview?.recent_members?.length).toBeLessThanOrEqual(5);
    expect(overview?.recent_members?.[0]).not.toHaveProperty("org_id");
  });

  it("bounds the recent lists without bounding the whole-scope counts", async () => {
    const whole = await fetchOrganizationOverview(orgId);
    const limited = await fetchOrganizationOverview(orgId, { recentLimit: 1 });
    expect(limited?.counts).toEqual(whole?.counts);
    expect(limited?.recent_members).toHaveLength(1);
    expect(limited?.recent_projects).toHaveLength(1);
  });

  it("resolves an unknown org to undefined and mirrors router validation/failure", async () => {
    await expect(
      fetchOrganizationOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
    await expect(fetchOrganizationOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchOrganizationOverview(orgId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("organizationOverview");
    await expect(fetchOrganizationOverview(orgId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API pipeline stats (C73 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives a populated snapshot from the authoritative chain seeds", async () => {
    const stats = await fetchPipelineStats();
    expect(stats.total_chains).toBe(PIPELINE_CHAINS.length);
    expect(stats.total_jobs).toBe(
      PIPELINE_CHAINS.reduce(
        (sum, item) => sum + (item.job_ids?.length ?? (item.job_id ? 1 : 0)),
        0,
      ),
    );
    expect(stats.by_kind?.map((entry) => entry.kind)).toEqual(["training", "shot", "splat"]);
    expect(stats.by_kind?.reduce((sum, entry) => sum + entry.chains, 0)).toBe(
      PIPELINE_CHAINS.length,
    );
    expect((stats.by_project ?? []).length).toBeGreaterThan(0);
    expect(stats.newest_chain_at).toBeTruthy();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the snapshot to one project and zero-fills an unseeded project", async () => {
    const scoped = await fetchPipelineStats({ projectId: filmId });
    expect(scoped.total_chains).toBe(PIPELINE_CHAINS.filter((c) => c.project_id === filmId).length);
    expect(scoped.by_project).toEqual([{ project_id: filmId, chains: scoped.total_chains }]);

    const empty = await fetchPipelineStats({ projectId: emptyId });
    expect(empty.total_chains).toBe(0);
    expect(empty.by_project).toEqual([]);
    expect(empty.newest_chain_at).toBeNull();
    expect(empty.by_kind?.every((entry) => entry.chains === 0)).toBe(true);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchPipelineStats({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchPipelineStats({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("pipelineStats");
    await expect(fetchPipelineStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API pipeline calendar (C446 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives newest-first UTC days with zero-filled kind breakdowns from the chain seeds", async () => {
    const calendar = await fetchPipelineCalendar();
    expect(calendar.total_chains).toBe(PIPELINE_CHAINS.length);
    expect(calendar.total).toBeGreaterThan(0);
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.by_kind?.map((entry) => entry.kind)).toEqual(["training", "shot", "splat"]);
    expect(calendar.by_kind?.reduce((sum, entry) => sum + entry.count, 0)).toBe(
      PIPELINE_CHAINS.length,
    );
    expect(calendar.total).toBe(calendar.days?.length);
    expect(calendar.days?.every((day) => /^\d{4}-\d{2}-\d{2}$/.test(day.date))).toBe(true);
    expect(calendar.days?.every((day) => day.by_kind?.length === 3)).toBe(true);
    expect(
      calendar.days?.every((day) => day.by_kind?.reduce((sum, entry) => sum + entry.count, 0) === day.count),
    ).toBe(true);
    expect(calendar.newest_chain_at).toBeTruthy();
  });

  it("scopes to one project and zero-fills an unseeded project", async () => {
    const scoped = await fetchPipelineCalendar({ projectId: filmId });
    expect(scoped.total_chains).toBe(
      PIPELINE_CHAINS.filter((chain) => chain.project_id === filmId).length,
    );
    expect(scoped.days?.every((day) => day.by_kind?.every((entry) => entry.count >= 0))).toBe(true);

    const empty = await fetchPipelineCalendar({ projectId: emptyId });
    expect(empty).toMatchObject({ days: [], total: 0, total_chains: 0, newest_chain_at: null });
    expect(empty.by_kind?.every((entry) => entry.count === 0)).toBe(true);
  });

  it("filters to one kind and bounds the active-day page without changing totals", async () => {
    const whole = await fetchPipelineCalendar();
    const splat = await fetchPipelineCalendar({ kind: "splat" });
    expect(splat.total_chains).toBe(PIPELINE_CHAINS.filter((chain) => chain.kind === "splat").length);
    expect(splat.by_kind).toEqual([
      { kind: "training", count: 0 },
      { kind: "shot", count: 0 },
      { kind: "splat", count: splat.total_chains },
    ]);

    const limited = await fetchPipelineCalendar({ limit: 1 });
    expect(limited.days?.length).toBe(1);
    expect(limited.total).toBe(whole.total);
    expect(limited.total_chains).toBe(whole.total_chains);
    expect(limited.newest_chain_at).toBe(whole.newest_chain_at);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchPipelineCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchPipelineCalendar({ kind: "mystery" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchPipelineCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchPipelineCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchPipelineCalendar({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("pipelineCalendar");
    await expect(fetchPipelineCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API pipeline overview (C466 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchPipelineOverview();
    const [stats, feed] = await Promise.all([fetchPipelineStats(), fetchPipelineFeed()]);

    expect(overview.counts).toEqual({
      chains: stats.total_chains,
      jobs: stats.total_jobs,
      assets: stats.total_assets,
    });
    expect(overview.by_kind).toEqual(stats.by_kind);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_chains).toEqual((feed.items ?? []).slice(0, 5));
    expect(overview.newest_chain_at).toBe((feed.items ?? [])[0]?.created_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes to one project and zero-fills an unseeded project", async () => {
    const scoped = await fetchPipelineOverview({ projectId: filmId });
    expect(scoped.recent_chains?.every((item) => item.project_id === filmId)).toBe(true);
    expect(scoped.counts.chains).toBe(PIPELINE_CHAINS.filter((c) => c.project_id === filmId).length);

    const empty = await fetchPipelineOverview({ projectId: emptyId });
    expect(empty.counts).toEqual({ chains: 0, jobs: 0, assets: 0 });
    expect(empty.recent_chains).toEqual([]);
    expect(empty.newest_chain_at).toBeNull();
  });

  it("bounds only the recent page and mirrors validation, 404 and injected failure", async () => {
    const whole = await fetchPipelineOverview();
    const limited = await fetchPipelineOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.recent_chains).toEqual(whole.recent_chains?.slice(0, 1));
    expect(limited.newest_chain_at).toBe(whole.newest_chain_at);

    await expect(fetchPipelineOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchPipelineOverview({ recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchPipelineOverview({ recentLimit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchPipelineOverview({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("pipelineOverview");
    await expect(fetchPipelineOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API asset-domain overview (C474 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchAssetDomainOverview();
    const stats = await fetchAssetStats();

    expect(overview.counts).toEqual({
      total: stats.total,
      total_size_bytes: stats.total_size_bytes,
      total_versions: stats.total_versions,
    });
    expect(overview.by_type).toEqual(stats.by_type);
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.recent_assets).toHaveLength(5);
    expect(overview.recent_assets?.map((item) => item.created_at)).toEqual(
      [...(overview.recent_assets ?? [])]
        .map((item) => item.created_at)
        .sort((a, b) => b.localeCompare(a)),
    );
    expect(overview.newest_asset_at).toBe(stats.newest_asset_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes to one project and zero-fills an unseeded project", async () => {
    const scoped = await fetchAssetDomainOverview({ projectId: filmId });
    expect(scoped.recent_assets?.every((item) => item.project_id === filmId)).toBe(true);
    expect(scoped.counts.total).toBeGreaterThan(0);

    const empty = await fetchAssetDomainOverview({ projectId: emptyId });
    expect(empty.counts).toEqual({ total: 0, total_size_bytes: 0, total_versions: 0 });
    expect(empty.recent_assets).toEqual([]);
    expect(empty.newest_asset_at).toBeNull();
  });

  it("bounds only the recent page and mirrors validation, 404 and injected failure", async () => {
    const whole = await fetchAssetDomainOverview();
    const limited = await fetchAssetDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_type).toEqual(whole.by_type);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.newest_asset_at).toBe(whole.newest_asset_at);
    expect(limited.recent_assets).toEqual(whole.recent_assets?.slice(0, 1));

    await expect(fetchAssetDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchAssetDomainOverview({ recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchAssetDomainOverview({ recentLimit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchAssetDomainOverview({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("assetDomainOverview");
    await expect(fetchAssetDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API lineage stats (C77 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives a populated snapshot from the authoritative relationship seeds", async () => {
    const stats = await fetchLineageStats();
    // The unknown-source link is excluded; every other seed has a live source.
    expect(stats.total_relationships).toBe(
      ASSET_RELATIONSHIPS.filter((rel) =>
        ASSETS.some((asset) => asset.id === rel.from_asset_id && asset.status !== "deleted"),
      ).length,
    );
    expect(stats.by_type?.reduce((sum, entry) => sum + entry.count, 0)).toBe(
      stats.total_relationships,
    );
    expect(stats.by_type?.map((entry) => entry.type)).toEqual([
      "derived_from",
      "variant_of",
      "uses_input",
      "related_to",
      "duplicate_of",
    ]);
    expect((stats.by_project ?? []).length).toBeGreaterThan(0);
    expect(stats.total_linked_assets).toBeGreaterThan(0);
    expect(stats.newest_relationship_at).toBeTruthy();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the snapshot to one project and zero-fills an unseeded project", async () => {
    const scoped = await fetchLineageStats({ projectId: filmId });
    expect(scoped.by_project).toEqual([{ project_id: filmId, relationships: scoped.total_relationships }]);
    expect(scoped.total_relationships).toBeGreaterThan(0);

    const empty = await fetchLineageStats({ projectId: emptyId });
    expect(empty.total_relationships).toBe(0);
    expect(empty.total_linked_assets).toBe(0);
    expect(empty.by_project).toEqual([]);
    expect(empty.newest_relationship_at).toBeNull();
    expect(empty.by_type?.every((entry) => entry.count === 0)).toBe(true);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchLineageStats({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchLineageStats({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("lineageStats");
    await expect(fetchLineageStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API lineage domain overview (C525 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("combines whole-scope stats with a bounded newest-first relationship page", async () => {
    const overview = await fetchLineageDomainOverview();
    const stats = await fetchLineageStats();
    const feed = await fetchLineageFeed();

    expect(overview.counts).toEqual({
      total_relationships: stats.total_relationships,
      total_linked_assets: stats.total_linked_assets,
    });
    expect(overview.by_type).toEqual(stats.by_type);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.newest_relationship_at).toBe(stats.newest_relationship_at);
    expect(overview.recent_relationships).toEqual((feed.items ?? []).slice(0, 5));
    expect(overview.generated_at).toBe(REFERENCE_NOW);
    expect(overview.counts.total_relationships).toBeGreaterThan(0);
  });

  it("bounds only the recent page and scopes the whole snapshot by project", async () => {
    const whole = await fetchLineageDomainOverview();
    const limited = await fetchLineageDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_type).toEqual(whole.by_type);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_relationship_at).toBe(whole.newest_relationship_at);
    expect(limited.recent_relationships).toEqual(whole.recent_relationships?.slice(0, 1));

    const scoped = await fetchLineageDomainOverview({ projectId: filmId });
    expect(scoped.recent_relationships?.every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchLineageDomainOverview({ projectId: emptyId });
    expect(empty.counts.total_relationships).toBe(0);
    expect(empty.recent_relationships).toEqual([]);
    expect(empty.newest_relationship_at).toBeNull();
    expect(empty.by_type?.every((entry) => entry.count === 0)).toBe(true);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchLineageDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchLineageDomainOverview({ recentLimit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
      details: [{ field: "recent_limit" }],
    });
    await expect(
      fetchLineageDomainOverview({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("lineageDomainOverview");
    await expect(fetchLineageDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API lineage calendar (C430 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives newest-first UTC days whose totals agree with the relationship seeds", async () => {
    const calendar = await fetchLineageCalendar();
    const liveAssets = new Set(
      ASSETS.filter((asset) => asset.status !== "deleted").map((asset) => asset.id),
    );
    const canonical = ASSET_RELATIONSHIPS.filter((rel) => liveAssets.has(rel.from_asset_id));

    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.total_relationships).toBe(canonical.length);
    expect(calendar.total).toBe((calendar.days ?? []).length);
    expect(calendar.by_type?.map((bucket) => bucket.type)).toEqual([
      "derived_from",
      "variant_of",
      "uses_input",
      "related_to",
      "duplicate_of",
    ]);
    expect(calendar.by_type?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_relationships,
    );
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_relationships,
    );
    for (const day of calendar.days ?? []) {
      expect(day.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(day.by_type?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(day.count);
    }
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(calendar.newest_relationship_at).toBeTruthy();
  });

  it("scopes to one project, zero-fills an unseeded project and bounds the page", async () => {
    const liveAssets = new Map(
      ASSETS.filter((asset) => asset.status !== "deleted").map((asset) => [asset.id, asset]),
    );
    const filmLinks = ASSET_RELATIONSHIPS.filter(
      (rel) => liveAssets.get(rel.from_asset_id)?.project_id === filmId,
    ).length;

    const scoped = await fetchLineageCalendar({ projectId: filmId });
    expect(scoped.total_relationships).toBe(filmLinks);
    expect(scoped.total_relationships).toBeGreaterThan(0);

    const empty = await fetchLineageCalendar({ projectId: emptyId });
    expect(empty).toEqual({
      days: [],
      total: 0,
      total_relationships: 0,
      by_type: [
        { type: "derived_from", count: 0 },
        { type: "variant_of", count: 0 },
        { type: "uses_input", count: 0 },
        { type: "related_to", count: 0 },
        { type: "duplicate_of", count: 0 },
      ],
      newest_relationship_at: null,
      generated_at: REFERENCE_NOW,
    });

    const whole = await fetchLineageCalendar();
    const limited = await fetchLineageCalendar({ limit: 1 });
    expect(limited.days ?? []).toHaveLength(1);
    expect(limited.total).toBe(whole.total);
    expect(limited.total_relationships).toBe(whole.total_relationships);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchLineageCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchLineageCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchLineageCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchLineageCalendar({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("lineageCalendar");
    await expect(fetchLineageCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API orchestration calendar (C434 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const planProjects = new Map(ORCHESTRATION_PLANS.map((plan) => [plan.plan_id, plan.project_id]));
  const canonical = [
    ...ORCHESTRATION_PLANS.map((plan) => ({ kind: "plan", projectId: plan.project_id })),
    ...ORCHESTRATION_RUNS.filter((run) => planProjects.has(run.plan_id)).map((run) => ({
      kind: "run",
      projectId: planProjects.get(run.plan_id),
    })),
  ];

  it("derives newest-first UTC days whose totals agree with the plan/run seeds", async () => {
    const calendar = await fetchOrchestrationCalendar();

    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.total_items).toBe(canonical.length);
    expect(calendar.total).toBe((calendar.days ?? []).length);
    expect(calendar.by_kind?.map((bucket) => bucket.kind)).toEqual(["plan", "run"]);
    expect(calendar.by_kind?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_items,
    );
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_items,
    );
    for (const day of calendar.days ?? []) {
      expect(day.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(day.by_kind?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(day.count);
    }
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(calendar.newest_item_at).toBeTruthy();
  });

  it("scopes to one project, filters by kind, zero-fills an unseeded project and bounds the page", async () => {
    const scoped = await fetchOrchestrationCalendar({ projectId: filmId });
    expect(scoped.total_items).toBe(canonical.filter((item) => item.projectId === filmId).length);
    expect(scoped.total_items).toBeGreaterThan(0);

    const empty = await fetchOrchestrationCalendar({ projectId: emptyId });
    expect(empty.total_items).toBe(0);
    expect(empty).toMatchObject({ days: [], total: 0, newest_item_at: null });
    expect(empty.by_kind?.every((bucket) => bucket.count === 0)).toBe(true);

    const runs = await fetchOrchestrationCalendar({ kind: "run" });
    expect(runs.total_items).toBe(canonical.filter((item) => item.kind === "run").length);
    expect(runs.by_kind).toEqual([
      { kind: "plan", count: 0 },
      { kind: "run", count: runs.total_items },
    ]);

    const whole = await fetchOrchestrationCalendar();
    const limited = await fetchOrchestrationCalendar({ limit: 1 });
    expect((limited.days ?? []).length).toBe(Math.min(1, whole.total));
    expect(limited.total).toBe(whole.total);
    expect(limited.total_items).toBe(whole.total_items);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchOrchestrationCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchOrchestrationCalendar({ kind: "mystery" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchOrchestrationCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchOrchestrationCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchOrchestrationCalendar({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("orchestrationCalendar");
    await expect(fetchOrchestrationCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API orchestration overview (C470 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const planProjects = new Map(ORCHESTRATION_PLANS.map((plan) => [plan.plan_id, plan.project_id]));
  const filmRuns = ORCHESTRATION_RUNS.filter((run) => planProjects.get(run.plan_id) === filmId);

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchOrchestrationOverview();
    const [stats, feed] = await Promise.all([fetchOrchestrationStats(), fetchOrchestrationFeed()]);

    expect(overview.counts).toEqual({
      plans: stats.total_plans,
      runs: stats.total_runs,
      steps: stats.total_steps,
      jobs_linked: stats.total_jobs_linked,
    });
    expect(overview.by_stage).toEqual(stats.by_stage);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_items).toEqual(feed.items?.slice(0, 5));
    expect(overview.newest_plan_at).toBe(stats.newest_plan_at);
    expect(overview.newest_run_at).toBe(stats.newest_run_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes to one project and zero-fills an unseeded project", async () => {
    const scoped = await fetchOrchestrationOverview({ projectId: filmId });
    expect(scoped.recent_items?.every((item) => item.project_id === filmId)).toBe(true);
    expect(scoped.counts.plans).toBe(
      ORCHESTRATION_PLANS.filter((plan) => plan.project_id === filmId).length,
    );
    expect(scoped.counts.runs).toBe(filmRuns.length);

    const empty = await fetchOrchestrationOverview({ projectId: emptyId });
    expect(empty.counts).toEqual({ plans: 0, runs: 0, steps: 0, jobs_linked: 0 });
    expect(empty.recent_items).toEqual([]);
    expect(empty.newest_plan_at).toBeNull();
    expect(empty.newest_run_at).toBeNull();
  });

  it("narrows only the recent page by kind", async () => {
    const whole = await fetchOrchestrationOverview();
    const plansOnly = await fetchOrchestrationOverview({ kind: "plan" });
    const runsOnly = await fetchOrchestrationOverview({ kind: "run" });

    for (const narrowed of [plansOnly, runsOnly]) {
      expect(narrowed.counts).toEqual(whole.counts);
      expect(narrowed.by_stage).toEqual(whole.by_stage);
      expect(narrowed.by_project).toEqual(whole.by_project);
      expect(narrowed.newest_plan_at).toBe(whole.newest_plan_at);
      expect(narrowed.newest_run_at).toBe(whole.newest_run_at);
    }
    expect(plansOnly.recent_items?.every((item) => item.kind === "plan")).toBe(true);
    expect(runsOnly.recent_items?.every((item) => item.kind === "run")).toBe(true);
  });

  it("bounds only the recent page and mirrors validation, 404 and injected failure", async () => {
    const whole = await fetchOrchestrationOverview();
    const limited = await fetchOrchestrationOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_stage).toEqual(whole.by_stage);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.recent_items).toEqual(whole.recent_items?.slice(0, 1));
    expect(limited.newest_plan_at).toBe(whole.newest_plan_at);
    expect(limited.newest_run_at).toBe(whole.newest_run_at);

    await expect(fetchOrchestrationOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchOrchestrationOverview({ kind: "mystery" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const recentLimit of [0, 51]) {
      await expect(fetchOrchestrationOverview({ recentLimit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(
      fetchOrchestrationOverview({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("orchestrationOverview");
    await expect(fetchOrchestrationOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API collaboration stats (C81 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives a populated snapshot from the authoritative presence/comment seeds", async () => {
    const stats = await fetchCollaborationStats();
    expect(stats.total_presence).toBe(PRESENCE.length);
    expect(stats.total_comments).toBe(COMMENTS.length);
    expect(stats.by_state?.reduce((sum, entry) => sum + entry.count, 0)).toBe(PRESENCE.length);
    expect(stats.by_state?.map((entry) => entry.state)).toEqual(["online", "away", "offline"]);
    expect((stats.by_project ?? []).length).toBeGreaterThan(0);
    expect(stats.total_participants).toBeGreaterThan(0);
    expect(stats.newest_presence_at).toBeTruthy();
    expect(stats.newest_comment_at).toBeTruthy();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the snapshot to one project and zero-fills an unseeded project", async () => {
    const scoped = await fetchCollaborationStats({ projectId: filmId });
    expect(scoped.by_project).toEqual([
      {
        project_id: filmId,
        comments: COMMENTS.filter((comment) => comment.project_id === filmId).length,
        presence: PRESENCE.filter((entry) => entry.project_id === filmId).length,
      },
    ]);
    expect(scoped.total_presence).toBeGreaterThan(0);

    const empty = await fetchCollaborationStats({ projectId: emptyId });
    expect(empty.total_presence).toBe(0);
    expect(empty.total_comments).toBe(0);
    expect(empty.total_participants).toBe(0);
    expect(empty.by_project).toEqual([]);
    expect(empty.newest_presence_at).toBeNull();
    expect(empty.newest_comment_at).toBeNull();
    expect(empty.by_state?.every((entry) => entry.count === 0)).toBe(true);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchCollaborationStats({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchCollaborationStats({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("collaborationStats");
    await expect(fetchCollaborationStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API collaboration domain overview (C529 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("combines whole-scope stats with a bounded newest-first signal page", async () => {
    const overview = await fetchCollaborationDomainOverview();
    const stats = await fetchCollaborationStats();
    const feed = await fetchCollaborationFeed();

    expect(overview.counts).toEqual({
      total_presence: stats.total_presence,
      total_comments: stats.total_comments,
      total_participants: stats.total_participants,
    });
    expect(overview.by_state).toEqual(stats.by_state);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.newest_presence_at).toBe(stats.newest_presence_at);
    expect(overview.newest_comment_at).toBe(stats.newest_comment_at);
    expect(overview.recent_signals).toEqual((feed.items ?? []).slice(0, 5));
    expect(overview.generated_at).toBe(REFERENCE_NOW);
    expect(overview.counts.total_presence).toBe(PRESENCE.length);
    expect(overview.counts.total_comments).toBe(COMMENTS.length);
  });

  it("bounds only the recent page and scopes the whole snapshot by project", async () => {
    const whole = await fetchCollaborationDomainOverview();
    const limited = await fetchCollaborationDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_state).toEqual(whole.by_state);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_presence_at).toBe(whole.newest_presence_at);
    expect(limited.newest_comment_at).toBe(whole.newest_comment_at);
    expect(limited.recent_signals).toEqual(whole.recent_signals?.slice(0, 1));

    const scoped = await fetchCollaborationDomainOverview({ projectId: filmId });
    expect(scoped.recent_signals?.every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchCollaborationDomainOverview({ projectId: emptyId });
    expect(empty.counts.total_presence).toBe(0);
    expect(empty.counts.total_comments).toBe(0);
    expect(empty.recent_signals).toEqual([]);
    expect(empty.newest_presence_at).toBeNull();
    expect(empty.newest_comment_at).toBeNull();
    expect(empty.by_state?.every((entry) => entry.count === 0)).toBe(true);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchCollaborationDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchCollaborationDomainOverview({ recentLimit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
      details: [{ field: "recent_limit" }],
    });
    await expect(
      fetchCollaborationDomainOverview({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("collaborationDomainOverview");
    await expect(fetchCollaborationDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API activity stats (C89 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const publishCount = ASSETS.filter(
    (asset) => asset.metadata?.["publish_receipt"] !== undefined,
  ).length;

  it("derives a populated snapshot from the authoritative activity seeds", async () => {
    const stats = await fetchActivityStats();
    expect(stats.total_events).toBe(ASSETS.length + publishCount + JOBS.length + COMMENTS.length);
    expect(stats.by_kind).toEqual([
      { kind: "asset", count: ASSETS.length },
      { kind: "publish", count: publishCount },
      { kind: "job", count: JOBS.length },
      { kind: "comment", count: COMMENTS.length },
    ]);
    expect(stats.total_participants).toBeGreaterThan(0);
    expect((stats.by_project ?? []).length).toBeGreaterThan(0);
    expect(stats.newest_event_at).toBeTruthy();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the snapshot to one project and zero-fills an unseeded project", async () => {
    const scoped = await fetchActivityStats({ projectId: filmId });
    expect(scoped.by_project).toEqual([
      {
        project_id: filmId,
        events: expect.any(Number),
        participants: expect.any(Number),
      },
    ]);
    expect(scoped.by_project?.[0]?.events).toBeGreaterThan(0);
    expect(scoped.total_events).toBe(scoped.by_project?.[0]?.events);

    const empty = await fetchActivityStats({ projectId: emptyId });
    expect(empty.total_events).toBe(0);
    expect(empty.total_participants).toBe(0);
    expect(empty.by_project).toEqual([]);
    expect(empty.newest_event_at).toBeNull();
    expect(empty.by_kind?.every((entry) => entry.count === 0)).toBe(true);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchActivityStats({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchActivityStats({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("activityStats");
    await expect(fetchActivityStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API activity overview (C290 follow-up)", () => {
  it("derives a populated snapshot from the authoritative activity seeds", async () => {
    const feed = await fetchActivity();
    const seededId = feed.events?.[0]?.id ?? "";
    const overview = await fetchActivityOverview(seededId);

    expect(overview).toBeDefined();
    expect(overview?.id).toBe(seededId);
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.project_name).toBeTruthy();
    expect(overview?.counts.workspace_events).toBe(feed.total);
    expect(overview?.counts.total_events).toBeGreaterThanOrEqual(1);
    expect(overview?.counts.by_kind).toHaveLength(4);
    expect(overview?.recent_events?.length).toBeGreaterThanOrEqual(1);
  });

  it("bounds the sibling page by recentLimit without bounding the counts", async () => {
    const seededId = (await fetchActivity()).events?.[0]?.id ?? "";
    const full = await fetchActivityOverview(seededId);
    const limited = await fetchActivityOverview(seededId, { recentLimit: 1 });

    expect(limited?.counts).toEqual(full?.counts);
    expect(limited?.recent_events).toHaveLength(1);
  });

  it("mirrors router validation and resolves a well-formed missing id to undefined", async () => {
    await expect(fetchActivityOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    const seededId = (await fetchActivity()).events?.[0]?.id ?? "";
    await expect(fetchActivityOverview(seededId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchActivityOverview("asset-00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
  });

  it("injects a failure for the activityOverview domain", async () => {
    const seededId = (await fetchActivity()).events?.[0]?.id ?? "";
    setMockFailure("activityOverview");
    await expect(fetchActivityOverview(seededId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API orchestration stats (C85 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives a populated snapshot from the authoritative plan/run seeds", async () => {
    const stats = await fetchOrchestrationStats();
    expect(stats.total_plans).toBe(ORCHESTRATION_PLANS.length);
    expect(stats.total_runs).toBe(ORCHESTRATION_RUNS.length);
    expect(stats.total_steps).toBe(
      ORCHESTRATION_PLANS.reduce((sum, plan) => sum + (plan.steps ?? []).length, 0),
    );
    expect(stats.total_jobs_linked).toBe(
      ORCHESTRATION_RUNS.reduce((sum, run) => sum + (run.job_ids ?? []).length, 0),
    );
    expect(stats.by_stage?.map((entry) => entry.stage)).toEqual([
      "plan",
      "resolve",
      "submit",
      "await",
      "collect",
      "done",
    ]);
    expect(stats.by_stage?.reduce((sum, entry) => sum + entry.count, 0)).toBe(
      ORCHESTRATION_RUNS.length,
    );
    expect((stats.by_project ?? []).length).toBeGreaterThan(0);
    expect(stats.newest_plan_at).toBeTruthy();
    expect(stats.newest_run_at).toBeTruthy();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the snapshot to one project and zero-fills an unseeded project", async () => {
    const scoped = await fetchOrchestrationStats({ projectId: filmId });
    expect(scoped.by_project).toEqual([
      {
        project_id: filmId,
        plans: ORCHESTRATION_PLANS.filter((plan) => plan.project_id === filmId).length,
        runs: ORCHESTRATION_RUNS.filter(
          (run) => ORCHESTRATION_PLANS.some((plan) => plan.plan_id === run.plan_id && plan.project_id === filmId),
        ).length,
      },
    ]);
    expect(scoped.total_plans).toBeGreaterThan(0);

    const empty = await fetchOrchestrationStats({ projectId: emptyId });
    expect(empty.total_plans).toBe(0);
    expect(empty.total_runs).toBe(0);
    expect(empty.total_steps).toBe(0);
    expect(empty.total_jobs_linked).toBe(0);
    expect(empty.by_project).toEqual([]);
    expect(empty.newest_plan_at).toBeNull();
    expect(empty.newest_run_at).toBeNull();
    expect(empty.by_stage?.every((entry) => entry.count === 0)).toBe(true);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchOrchestrationStats({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchOrchestrationStats({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("orchestrationStats");
    await expect(fetchOrchestrationStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API provider stats (C57 follow-up)", () => {
  it("derives a populated snapshot from the authoritative provider seeds", async () => {
    const stats = await fetchProviderStats();
    expect(stats.total).toBe(PROVIDERS.length);
    expect(stats.available + stats.degraded + stats.unavailable).toBe(PROVIDERS.length);
    expect(stats.by_status).toEqual([
      { status: "available", count: stats.available },
      { status: "unavailable", count: stats.unavailable },
      { status: "degraded", count: stats.degraded },
    ]);
    expect(stats.by_location ?? []).toHaveLength(3);
    expect(stats.total_capabilities).toBeGreaterThan(0);
    expect(stats.unique_operations).toBeGreaterThan(0);
    expect(stats.by_operation ?? []).toHaveLength(stats.unique_operations);
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("narrows the snapshot to one location/status and zero-fills an empty slice", async () => {
    const cloud = await fetchProviderStats({ location: "cloud" });
    expect(cloud.total).toBe(PROVIDERS.filter((provider) => provider.location === "cloud").length);
    expect(cloud.by_location).toEqual([
      { location: "local", count: 0 },
      { location: "studio", count: 0 },
      { location: "cloud", count: cloud.total },
    ]);

    const degraded = await fetchProviderStats({ status: "degraded" });
    expect(degraded.total).toBe(PROVIDERS.filter((provider) => provider.status === "degraded").length);
    expect(degraded.available).toBe(0);
    expect(degraded.degraded).toBe(degraded.total);

    const empty = await fetchProviderStats({ location: "studio", status: "unavailable" });
    expect(empty.total).toBe(0);
    expect(empty.by_operation).toEqual([]);
  });

  it("mirrors router validation and surfaces the injected failure", async () => {
    await expect(fetchProviderStats({ location: "moon" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchProviderStats({ status: "busy" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("providerStats");
    await expect(fetchProviderStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API provider feed (C185 follow-up)", () => {
  it("derives a deterministic feed from the authoritative provider seeds", async () => {
    const feed = await fetchProviderFeed();
    expect(feed.total).toBe(PROVIDERS.length);
    expect(feed.items).toHaveLength(PROVIDERS.length);
    expect((feed.items ?? []).map((item) => item.name)).toEqual(
      [...PROVIDERS].map((provider) => provider.name).sort(),
    );
    const local = feed.items?.find((item) => item.provider_id === "prov_local");
    expect(local).toMatchObject({
      provider_id: "prov_local",
      name: "Local Runtime",
      location: "local",
      status: "available",
      operation_ids: ["image-to-image", "text-to-image", "upscale"],
      capability_count: 3,
    });
    expect(feed.generated_at).toBe(REFERENCE_NOW);
  });

  it("filters, pages and keeps the whole-scope total", async () => {
    const cloud = await fetchProviderFeed({ location: "cloud" });
    expect(cloud.total).toBe(2);
    const paged = await fetchProviderFeed({ limit: 1 });
    expect(paged.total).toBe(PROVIDERS.length);
    expect(paged.items).toHaveLength(1);
    expect(await fetchProviderFeed({ location: "local", status: "degraded" })).toMatchObject({
      items: [],
      total: 0,
    });
  });

  it("mirrors router validation and surfaces the injected failure", async () => {
    await expect(fetchProviderFeed({ location: "moon" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchProviderFeed({ status: "busy" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchProviderFeed({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("providerFeed");
    await expect(fetchProviderFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API extension stats (C61 follow-up)", () => {
  it("derives a populated snapshot from the authoritative extension seeds", async () => {
    const stats = await fetchExtensionStats();
    expect(stats.total_registered).toBe(EXTENSIONS.length);
    expect(stats.total_installed).toBe(EXTENSIONS.length);
    expect(stats.by_type?.filter((entry) => entry.count > 0)).toHaveLength(
      new Set(EXTENSIONS.map((extension) => extension.manifest.type)).size,
    );
    expect(stats.enabled).toBe(EXTENSIONS.filter((extension) => extension.status === "enabled").length);
    expect(stats.signed).toBe(EXTENSIONS.filter((extension) => extension.signed).length);
    expect(stats.verified).toBe(EXTENSIONS.filter((extension) => extension.verified).length);
    expect(stats.unique_permissions).toBeGreaterThan(0);
    expect(stats.by_permission ?? []).toHaveLength(stats.unique_permissions);
    expect(stats.total_capabilities).toBeGreaterThan(0);
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("narrows the type/status slices independently and zero-fills an empty slice", async () => {
    const ui = await fetchExtensionStats({ type: "ui" });
    expect(ui.total_registered).toBe(EXTENSIONS.filter((extension) => extension.manifest.type === "ui").length);
    expect(ui.total_installed).toBe(EXTENSIONS.length);

    const enabled = await fetchExtensionStats({ status: "enabled" });
    expect(enabled.total_installed).toBe(EXTENSIONS.filter((extension) => extension.status === "enabled").length);
    expect(enabled.total_registered).toBe(EXTENSIONS.length);

    const empty = await fetchExtensionStats({ type: "bundle", status: "update_available" });
    expect(empty.total_registered).toBe(0);
    expect(empty.total_installed).toBe(0);
    expect(empty.by_permission).toEqual([]);
  });

  it("mirrors router validation and surfaces the injected failure", async () => {
    await expect(fetchExtensionStats({ type: "mystery" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchExtensionStats({ status: "bogus" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("extensionStats");
    await expect(fetchExtensionStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API home summary", () => {
  it("includes only active (non-archived) projects", async () => {
    const summary = await fetchHomeSummary();

    expect(summary.projects.length).toBeGreaterThan(0);
    // "Archive 2025" is the only archived seed project.
    expect(summary.projects.some((project) => project.name.startsWith("Archive"))).toBe(false);
  });

  it("counts assets per project", async () => {
    const summary = await fetchHomeSummary();

    for (const project of summary.projects) {
      expect(project.assetCount).toBeGreaterThanOrEqual(0);
    }
  });

  it("returns most recent assets first, capped at six", async () => {
    const summary = await fetchHomeSummary();
    const createdTimes = summary.recentAssets.map((asset) => Date.parse(asset.created_at));

    expect(summary.recentAssets.length).toBeLessThanOrEqual(6);
    const sortedDesc = [...createdTimes].sort((a, b) => b - a);
    expect(createdTimes).toEqual(sortedDesc);
  });

  it("surfaces only queued or running jobs as active", async () => {
    const summary = await fetchHomeSummary();

    expect(summary.activeJobs.length).toBeGreaterThan(0);
    expect(
      summary.activeJobs.every((job) => job.status === "queued" || job.status === "running"),
    ).toBe(true);
  });

  it("flattens provider capabilities into operation ids", async () => {
    const summary = await fetchHomeSummary();

    expect(summary.providers.length).toBeGreaterThan(0);
    for (const provider of summary.providers) {
      expect(Array.isArray(provider.operations)).toBe(true);
    }
  });
});

describe("mock API list helpers", () => {
  it("lists all projects including archived ones", async () => {
    const projects = await fetchProjects();
    expect(projects.some((project) => project.archived)).toBe(true);
  });

  it("fetches a single project by id", async () => {
    const projects = await fetchProjects();
    const target = projects[0];
    expect(target).toBeDefined();
    if (!target) return;
    await expect(fetchProject(target.id)).resolves.toMatchObject({ id: target.id });
    await expect(fetchProject("00000000-0000-4000-8000-000000000000")).resolves.toBeUndefined();
  });

  it("respects the recent-assets limit", async () => {
    const assets = await fetchRecentAssets(2);
    expect(assets.length).toBeLessThanOrEqual(2);
  });

  it("lists only the requested project's assets", async () => {
    const projects = await fetchProjects();
    const target = projects.find((project) => !project.archived);
    expect(target).toBeDefined();
    if (!target) return;
    const assets = await fetchAssetsByProject(target.id);
    expect(assets.every((asset) => asset.project_id === target.id)).toBe(true);
  });

  it("drills an empty project with zero assets and zero jobs", async () => {
    const projects = await fetchProjects();
    const empty = projects.find((project) => project.name.startsWith("Blank Slate"));
    expect(empty).toBeDefined();
    if (!empty) return;
    expect(empty.archived).toBe(false);
    await expect(fetchAssetsByProject(empty.id)).resolves.toEqual([]);
    await expect(fetchJobs(empty.id)).resolves.toEqual([]);
    await expect(fetchJobs(empty.id, "failed")).resolves.toEqual([]);
    const detail = await fetchProjectDetail(empty.id);
    expect(detail?.assets).toEqual([]);
    expect(detail?.jobs).toEqual([]);
  });

  it("covers archived-only filter state with archived projects present", async () => {
    const projects = await fetchProjects();
    const archived = projects.filter((project) => project.archived);
    expect(archived.length).toBeGreaterThan(0);
    expect(archived.every((project) => project.name.startsWith("Archive"))).toBe(true);
  });

  it("lists jobs with full lifecycle coverage", async () => {
    const jobs = await fetchJobs();
    const statuses = new Set(jobs.map((job) => job.status));
    for (const status of ["queued", "running", "succeeded", "failed", "canceled"] as const) {
      expect(statuses.has(status)).toBe(true);
    }
    const failed = jobs.find((job) => job.status === "failed");
    expect(failed?.error?.retryable).toBe(true);
  });

  it("filters jobs by status", async () => {
    const failed = await fetchJobs(undefined, "failed");
    expect(failed.length).toBeGreaterThan(0);
    expect(failed.every((job) => job.status === "failed")).toBe(true);
    const projects = await fetchProjects();
    const film = projects.find((project) => project.name.startsWith("Moonshot"));
    expect(film).toBeDefined();
    if (!film) return;
    const filmFailed = await fetchJobs(film.id, "failed");
    expect(filmFailed.every((job) => job.project_id === film.id && job.status === "failed")).toBe(true);
  });

  it("scopes jobs by project", async () => {
    const projects = await fetchProjects();
    const target = projects.find((project) => !project.archived);
    expect(target).toBeDefined();
    if (!target) return;
    const jobs = await fetchJobs(target.id);
    expect(jobs.every((job) => job.project_id === target.id)).toBe(true);
    const byProject = await fetchJobsByProject(target.id);
    expect(byProject).toEqual(jobs);
  });

  it("surfaces failed retryable jobs through detail and by-id queries", async () => {
    const projects = await fetchProjects();
    const film = projects.find((project) => project.name.startsWith("Moonshot"));
    expect(film).toBeDefined();
    if (!film) return;
    const detail = await fetchProjectDetail(film.id);
    const failed = detail?.jobs.find((job) => job.status === "failed");
    expect(failed?.error?.retryable).toBe(true);
    expect(failed?.error?.code).toBe("TRAIN_OOM");
    expect(failed).toBeDefined();
    if (!failed) return;
    await expect(fetchJob(failed.id)).resolves.toMatchObject({
      id: failed.id,
      status: "failed",
      error: { code: "TRAIN_OOM", retryable: true },
    });
    await expect(fetchJob("00000000-0000-4000-8000-000000000000")).resolves.toBeUndefined();
  });

  it("returns project detail with matching assets and jobs", async () => {
    const projects = await fetchProjects();
    const target = projects.find((project) => !project.archived);
    expect(target).toBeDefined();
    if (!target) return;
    const detail = await fetchProjectDetail(target.id);
    expect(detail?.project.id).toBe(target.id);
    expect(detail?.assets.every((asset) => asset.project_id === target.id)).toBe(true);
    expect(detail?.jobs.every((job) => job.project_id === target.id)).toBe(true);
  });

  it("returns undefined detail for unknown projects", async () => {
    await expect(fetchProjectDetail("00000000-0000-4000-8000-000000000000")).resolves.toBeUndefined();
  });

  it("covers the LoRA consistency chain on the film project", async () => {
    const projects = await fetchProjects();
    const film = projects.find((project) => project.name.startsWith("Moonshot"));
    expect(film).toBeDefined();
    if (!film) return;
    const assets = await fetchAssetsByProject(film.id);
    const types = new Set(assets.map((asset) => asset.type));
    for (const type of ["image", "dataset", "lora", "video", "splat", "scene", "resource"] as const) {
      expect(types.has(type)).toBe(true);
    }
    const loraIds = assets.filter((asset) => asset.type === "lora").map((asset) => asset.id);
    expect(loraIds).toHaveLength(3);

    const firstFrames = assets.filter((asset) =>
      (asset.tags ?? []).includes("first-frame"),
    );
    const lastFrames = assets.filter((asset) =>
      (asset.tags ?? []).includes("last-frame"),
    );
    expect(firstFrames.length).toBeGreaterThan(0);
    expect(lastFrames.length).toBeGreaterThan(0);

    const shots = ["s01_c01", "s01_c02", "s02_c01", "s02_c02"] as const;
    for (const shot of shots) {
      const video = assets.find(
        (asset) => asset.type === "video" && asset.metadata?.["shot"] === shot,
      );
      expect(video).toBeDefined();
      expect(String(video?.storage.key)).toContain("/Publish/");
      const receipt = video?.metadata?.["publish_receipt"];
      expect(typeof receipt).toBe("object");
      for (const loraId of loraIds) {
        expect(video?.parent_asset_ids).toContain(loraId);
      }
    }

    const flf2v = assets.find(
      (asset) => asset.type === "video" && asset.provenance?.operation_id === "flf2v",
    );
    expect(flf2v).toBeDefined();
    const flf2vLast = lastFrames.find((asset) =>
      (flf2v?.parent_asset_ids ?? []).includes(asset.id),
    );
    expect(flf2vLast).toBeDefined();

    const sequences = new Set(
      assets
        .filter((asset) => typeof asset.metadata?.["sequence"] === "string")
        .map((asset) => asset.metadata?.["sequence"]),
    );
    expect(sequences.has("s01")).toBe(true);
    expect(sequences.has("s02")).toBe(true);

    const published = assets.filter((asset) =>
      String(asset.storage.key).includes("/Publish/"),
    );
    expect(published.length).toBeGreaterThan(0);
    expect(
      published.every((asset) => {
        const receipt = asset.metadata?.["publish_receipt"] as
          | { comment?: unknown; publisher?: unknown; sidecar?: unknown }
          | undefined;
        return (
          typeof receipt?.comment === "string" &&
          typeof receipt?.publisher === "string" &&
          typeof receipt?.sidecar === "string"
        );
      }),
    ).toBe(true);
  });

  it("fetches assets and single assets by id", async () => {
    const assets = await fetchAssets();
    expect(assets.length).toBeGreaterThan(0);
    const createdTimes = assets.map((asset) => Date.parse(asset.created_at));
    expect(createdTimes).toEqual([...createdTimes].sort((a, b) => b - a));
    const target = assets[0];
    expect(target).toBeDefined();
    if (!target) return;
    await expect(fetchAsset(target.id)).resolves.toMatchObject({ id: target.id });
    await expect(
      fetchAsset("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
  });

  it("fetches providers and a single provider by id", async () => {
    const providers = await fetchProviders();
    expect(providers.length).toBeGreaterThan(0);
    const local = await fetchProvider("prov_local");
    expect(local?.name).toBe("Local Runtime");
    await expect(
      fetchProvider("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
  });

  it("lists workflow-template resources with filter queries", async () => {
    const templates = await fetchWorkflowTemplates();
    expect(templates.length).toBeGreaterThanOrEqual(3);
    expect(
      templates.every(
        (asset) => asset.type === "resource" && asset.metadata?.["template"] === true,
      ),
    ).toBe(true);
    expect(templates.map((a) => a.name)).toEqual([...templates.map((a) => a.name)].sort());
    const projects = await fetchProjects();
    const film = projects.find((project) => project.name.startsWith("Moonshot"));
    expect(film).toBeDefined();
    if (!film) return;
    const scoped = await fetchWorkflowTemplates(film.id);
    expect(scoped.every((asset) => asset.project_id === film.id)).toBe(true);
    await expect(fetchWorkflowTemplates("00000000-0000-4000-8000-000000000000")).resolves.toEqual([]);
  });

  it("seeds Ver_001/Ver_002 chains with Output/Publish keys and publish receipts", async () => {
    const v2Out = await fetchAsset("0b5c1e2a-2000-4000-8000-000000000028");
    const v2Pub = await fetchAsset("0b5c1e2a-2000-4000-8000-000000000029");
    expect(v2Out?.storage.key).toContain("/Shots/s01_c01/Ver_002/Compose/Output/");
    expect(v2Pub?.storage.key).toContain("/Shots/s01_c01/Ver_002/Compose/Publish/");
    const receipt = v2Pub?.metadata?.["publish_receipt"] as
      | { comment?: string; publisher?: string; sidecar?: string }
      | undefined;
    expect(receipt?.comment).toContain("supersedes");
    expect(typeof receipt?.publisher).toBe("string");
    expect(receipt?.sidecar).toBe("Publish/s01_c01_v002.sidecar.json");
    expect(v2Out?.metadata?.["publish_receipt"]).toBeUndefined();
  });

  it("covers single-item detail for new workflow-template and version seeds", async () => {
    const template = await fetchAsset("0b5c1e2a-2000-4000-8000-000000000030");
    expect(template?.type).toBe("resource");
    expect(template?.metadata?.["template"]).toBe(true);
    const templateMeta = template?.metadata?.["workflow_template"] as
      | { operation_id?: string }
      | undefined;
    expect(templateMeta?.operation_id).toBe("dataset-prep");

    await expect(fetchAsset("0b5c1e2a-2000-4000-8000-000000000031")).resolves.toMatchObject({
      type: "resource",
      name: "lora-train-template.json",
    });
    await expect(fetchAsset("ffffffff-0000-4000-8000-000000000000")).resolves.toBeUndefined();

    await expect(fetchJob("0b5c1e2a-3000-4000-8000-000000000016")).resolves.toMatchObject({
      status: "failed",
    });
    await expect(fetchJob("ffffffff-0000-4000-8000-000000000000")).resolves.toBeUndefined();
    await expect(fetchProvider("prov_train")).resolves.toMatchObject({
      id: "prov_train",
      location: "cloud",
    });
    await expect(fetchProvider("ffffffff-0000-4000-8000-000000000000")).resolves.toBeUndefined();
  });

  it("exposes a pipeline operation catalog with stable ids", async () => {
    const catalog = await fetchOperations();
    const ids = new Set((catalog.operations ?? []).map((operation) => operation.id));
    for (const id of [
      "text-to-image",
      "dataset-prep",
      "lora-train",
      "image-to-video",
      "flf2v",
      "upscale",
      "3d-reconstruction",
      "splat-train",
    ]) {
      expect(ids.has(id)).toBe(true);
    }
    expect(catalog.version).toBe("v1");
  });

  it("flattens provider capabilities and filters by operation", async () => {
    const all = await fetchCapabilities();
    expect(all.length).toBeGreaterThan(0);
    expect(all.every((row) => typeof row.provider_id === "string")).toBe(true);
    const train = await fetchCapabilities("lora-train");
    expect(train.length).toBeGreaterThan(0);
    expect(train.every((row) => row.operation_id === "lora-train")).toBe(true);
    await expect(fetchCapabilities("no-such-operation")).resolves.toEqual([]);
  });

  it("lists conversations by project and their messages in transcript order", async () => {
    const projects = await fetchProjects();
    const film = projects.find((project) => project.name.startsWith("Moonshot"));
    expect(film).toBeDefined();
    if (!film) return;

    const conversations = await fetchConversations(film.id);
    expect(conversations.length).toBeGreaterThan(0);
    expect(conversations.every((c) => c.project_id === film.id)).toBe(true);
    await expect(fetchConversations("00000000-0000-4000-8000-000000000000")).resolves.toEqual([]);

    const target = conversations[0];
    expect(target).toBeDefined();
    if (!target) return;
    await expect(fetchConversation(target.id)).resolves.toMatchObject({ id: target.id });
    await expect(
      fetchConversation("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();

    const messages = await fetchMessages(target.id);
    expect(messages.length).toBeGreaterThan(0);
    const times = messages.map((message) => Date.parse(message.created_at));
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect((await fetchMessages(target.id, 1)).length).toBeLessThanOrEqual(1);
    await expect(fetchMessages("00000000-0000-4000-8000-000000000000")).resolves.toEqual([]);
  });

  it("seeds auth, orchestration, presence, comments, storage and extensions", async () => {
    const user = await fetchCurrentUser();
    expect(user.email).toContain("@");
    expect((await fetchOrganizations()).length).toBeGreaterThan(0);

    const runs = await fetchOrchestrationRun("0b5c1e2a-6000-4000-8000-000000000001");
    expect(runs?.job_ids?.length).toBeGreaterThan(0);
    await expect(fetchOrchestrationRun("missing")).resolves.toBeUndefined();

    const projects = await fetchProjects();
    const film = projects.find((project) => project.name.startsWith("Moonshot"));
    const empty = projects.find((project) => project.name.startsWith("Blank Slate"));
    expect(film).toBeDefined();
    expect(empty).toBeDefined();
    if (!film || !empty) return;

    expect((await fetchPresence(film.id)).length).toBeGreaterThan(0);
    await expect(fetchPresence(empty.id)).resolves.toEqual([]);
    expect((await fetchComments(film.id)).length).toBeGreaterThan(0);
    await expect(fetchComments(film.id, "missing-asset")).resolves.toEqual([]);
    await expect(fetchComments(empty.id)).resolves.toEqual([]);

    const stats = await fetchStorageStats(film.id);
    expect(stats.project_id).toBe(film.id);
    expect(stats.quota.limit).toBeGreaterThan(0);
    const emptyStats = await fetchStorageStats(empty.id);
    expect(emptyStats.object_count).toBe(0);

    const extensions = await fetchExtensions();
    expect(extensions.length).toBeGreaterThanOrEqual(3);
    expect(new Set(extensions.map((e) => e.status)).size).toBeGreaterThan(1);
    await expect(fetchExtension("comfyui-local-adapter")).resolves.toMatchObject({
      status: "enabled",
    });
    await expect(fetchExtension("missing")).resolves.toBeUndefined();
  });
});

describe("mock chat writes and streams", () => {
  const syntheticConversationId = "00000000-0000-4000-8000-000000000099";

  async function waitForEvents(events: readonly StreamEvent[], count: number): Promise<void> {
    const deadline = Date.now() + 5_000;
    while (events.length < count && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }

  it("sendMessage persists an authoritative message visible on refetch", async () => {
    const message = await sendMessage(syntheticConversationId, {
      content: "Make it so",
      operation_id: "text-to-image",
    });

    expect(message).toMatchObject({
      conversation_id: syntheticConversationId,
      role: "user",
      content: "Make it so",
      status: "complete",
      operation_id: "text-to-image",
    });
    expect(message.id).toMatch(/^0b5c1e2a-7000-4000-8000-\d{12}$/);
    await expect(fetchMessages(syntheticConversationId)).resolves.toEqual([message]);
    await expect(fetchMessages(syntheticConversationId, 1)).resolves.toEqual([message]);
    await expect(fetchMessages("00000000-0000-4000-8000-000000000098")).resolves.toEqual([]);
  });

  it("streams ordered events from the resume cursor and stops on close", async () => {
    const events: StreamEvent[] = [];
    const stream = openConversationStream("c1", 10);
    const unsubscribe = stream.onEvent((event) => events.push(event));
    await waitForEvents(events, 4);

    expect(events.map((event) => event.type)).toEqual([
      "message_start",
      "delta",
      "delta",
      "message_complete",
    ]);
    expect(events.map((event) => event.seq)).toEqual([11, 12, 13, 14]);
    unsubscribe();
    stream.close();

    const afterClose: StreamEvent[] = [];
    const closed = openConversationStream("c1");
    closed.onEvent((event) => afterClose.push(event));
    closed.close();
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(afterClose).toEqual([]);
  });

  it("exposes guardable error states that reset cleanly", async () => {
    try {
      setMockFailure("home");
      await expect(fetchHomeSummary()).rejects.toMatchObject({
        status: 503,
        code: "mock_failure",
      });

      setMockFailure("*");
      await expect(fetchProjects()).rejects.toMatchObject({ code: "mock_failure" });
      await expect(fetchMessages("c1")).rejects.toMatchObject({ code: "mock_failure" });
      await expect(sendMessage("c1", { content: "x" })).rejects.toMatchObject({
        code: "mock_failure",
      });

      setMockFailure("*", false);
      setMockFailure("stream");
      const events: StreamEvent[] = [];
      const stream = openConversationStream("c1");
      stream.onEvent((event) => events.push(event));
      await waitForEvents(events, 1);
      expect(events[0]).toMatchObject({ type: "error", error: "Mock stream failure" });
      stream.close();
    } finally {
      clearMockFailures();
    }

    await expect(fetchHomeSummary()).resolves.toBeDefined();
    await expect(fetchProjects()).resolves.toBeDefined();
  });
});

describe("mock API asset writes", () => {
  const MISSING_ID = "00000000-0000-4000-8000-000000000000";

  it("persists a name/tags/metadata patch and surfaces it on every read", async () => {
    const assets = await fetchAssets();
    const target = assets[0];
    expect(target).toBeDefined();
    if (!target) return;

    const updated = await updateAsset(target.id, {
      name: "Renamed frame",
      tags: ["reviewed", "ready"],
      metadata: { review_note: "looks good" },
    });

    expect(updated).toMatchObject({
      id: target.id,
      name: "Renamed frame",
      tags: ["reviewed", "ready"],
      metadata: { review_note: "looks good" },
    });
    expect(Date.parse(updated.updated_at)).toBeGreaterThan(Date.parse(target.updated_at));
    await expect(fetchAsset(target.id)).resolves.toMatchObject({ name: "Renamed frame" });
    expect((await fetchAssets()).find((asset) => asset.id === target.id)?.name).toBe(
      "Renamed frame",
    );
    expect(
      (await fetchAssetsByProject(target.project_id)).find((asset) => asset.id === target.id)
        ?.name,
    ).toBe("Renamed frame");
    const detail = await fetchProjectDetail(target.project_id);
    expect(detail?.assets.find((asset) => asset.id === target.id)?.name).toBe("Renamed frame");
    expect((await fetchRecentAssets(20)).find((asset) => asset.id === target.id)?.name).toBe(
      "Renamed frame",
    );
    expect((await fetchHomeSummary()).recentAssets.find((asset) => asset.id === target.id)?.name).toBe(
      "Renamed frame",
    );
  });

  it("treats null tags/metadata as no-change, matching the backend repository", async () => {
    const assets = await fetchAssets();
    const target = assets.find((asset) => (asset.tags ?? []).length > 0);
    expect(target).toBeDefined();
    if (!target) return;

    const updated = await updateAsset(target.id, {
      name: target.name,
      tags: null,
      metadata: null,
    });

    expect(updated.tags).toEqual(target.tags);
    expect(updated.metadata).toEqual(target.metadata);
  });

  it("rejects a null name, unknown ids and injected failure states", async () => {
    const assets = await fetchAssets();
    const target = assets[0];
    expect(target).toBeDefined();
    if (!target) return;

    await expect(updateAsset(target.id, { name: null })).rejects.toMatchObject({
      status: 400,
      code: "invalid_request",
      details: [{ field: "name", message: "name is required and cannot be null" }],
    });
    await expect(updateAsset(MISSING_ID, { name: "x" })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    expect((await fetchAsset(target.id))?.name).toBe(target.name);

    setMockFailure("assets");
    await expect(updateAsset(target.id, { name: "x" })).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });

  it("keeps seed fixtures pristine after a write is reset", async () => {
    const before = await fetchAssets();
    const target = before[0];
    expect(target).toBeDefined();
    if (!target) return;

    await updateAsset(target.id, { name: "Temporary" });
    expect((await fetchAsset(target.id))?.name).toBe("Temporary");

    resetMockAssets();
    expect((await fetchAsset(target.id))?.name).toBe(target.name);
  });
});

describe("mock API project audit (C20)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("returns a populated, newest-first feed for a production project", async () => {
    const trail = await fetchProjectAudit(filmId);
    expect(trail?.project_id).toBe(filmId);
    expect(trail?.events?.length ?? 0).toBeGreaterThan(0);
    const timestamps = (trail?.events ?? []).map((event) => Date.parse(event.timestamp));
    expect(timestamps).toEqual([...timestamps].sort((a, b) => b - a));
  });

  it("returns an empty feed for a project with no assets or jobs", async () => {
    expect(await fetchProjectAudit(emptyId)).toEqual({ project_id: emptyId, events: [] });
  });

  it("resolves unknown projects to undefined", async () => {
    expect(await fetchProjectAudit(missingId)).toBeUndefined();
  });

  it("supports kind and limit filters", async () => {
    const full = await fetchProjectAudit(filmId);
    const jobsOnly = await fetchProjectAudit(filmId, { kind: "job", limit: 2 });
    expect(jobsOnly?.events).toHaveLength(2);
    expect(jobsOnly?.events?.every((event) => event.kind === "job")).toBe(true);
    expect(full?.events?.length ?? 0).toBeGreaterThan(jobsOnly?.events?.length ?? 0);
  });

  it("surfaces the injected failure state as a normalized ApiError", async () => {
    setMockFailure("audit");
    await expect(fetchProjectAudit(filmId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API cross-domain search (C22)", () => {
  it("returns ranked matches derived from the seeded stores", async () => {
    const response = await fetchSearch("moon");
    expect(response.query).toBe("moon");
    expect((response.results ?? []).length).toBeGreaterThan(1);
    expect(response.results?.some((result) => result.kind === "project")).toBe(true);
    expect(response.results?.some((result) => result.kind === "asset")).toBe(true);
    // Highest-scoring match is the prefix project name.
    expect(response.results?.[0]).toMatchObject({ kind: "project", score: 1 });
  });

  it("filters by kind and caps results with limit", async () => {
    const assetsOnly = await fetchSearch("moon", { kind: "asset" });
    expect(assetsOnly.results?.length).toBeGreaterThan(0);
    expect(assetsOnly.results?.every((result) => result.kind === "asset")).toBe(true);

    const capped = await fetchSearch("moon", { limit: 2 });
    expect(capped.results).toHaveLength(2);
  });

  it("returns an empty feed for a query with no matches", async () => {
    expect(await fetchSearch("zzzz-no-such-thing")).toEqual({
      query: "zzzz-no-such-thing",
      results: [],
    });
  });

  it("mirrors router validation and the injectable failure state", async () => {
    await expect(fetchSearch("")).rejects.toMatchObject({ status: 422, code: "validation_error" });
    await expect(fetchSearch("ok", { limit: 500 })).rejects.toMatchObject({ status: 422 });

    setMockFailure("search");
    await expect(fetchSearch("moon")).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API search overview (C306 follow-up)", () => {
  const film = PROJECTS.find((project) => project.name.startsWith("Moonshot"));
  const liveAssets = ASSETS.filter((asset) => asset.status !== "deleted");
  const liveAsset = liveAssets.find((asset) => asset.project_id === film?.id) ?? liveAssets[0];
  const deletedAsset = ASSETS.find((asset) => asset.status === "deleted");
  const convo = CONVERSATIONS[0];

  it("derives a document snapshot with joined project, whole-scope counts and a bounded sibling page", async () => {
    const overview = await fetchSearchOverview("project", film?.id ?? "", { recentLimit: 2 });
    expect(overview).toMatchObject({
      kind: "project",
      id: film?.id,
      project_name: film?.name,
      generated_at: REFERENCE_NOW,
    });
    expect(overview?.counts.project_documents).toBeGreaterThan(0);
    expect(overview?.counts.workspace_documents).toBe(
      PROJECTS.length + liveAssets.length + CONVERSATIONS.length,
    );
    expect(overview?.counts.by_kind).toHaveLength(3);
    expect(overview?.recent_documents?.length).toBeLessThanOrEqual(2);
  });

  it("projects asset and conversation documents", async () => {
    const assetOverview = await fetchSearchOverview("asset", liveAsset?.id ?? "");
    expect(assetOverview).toMatchObject({ kind: "asset", id: liveAsset?.id });
    const convoOverview = await fetchSearchOverview("conversation", convo?.id ?? "");
    expect(convoOverview).toMatchObject({
      kind: "conversation",
      id: convo?.id,
      title: convo?.title,
    });
  });

  it("normalizes an unknown document and a soft-deleted asset to undefined", async () => {
    await expect(
      fetchSearchOverview("asset", "00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
    if (deletedAsset) {
      await expect(fetchSearchOverview("asset", deletedAsset.id)).resolves.toBeUndefined();
    }
  });

  it("mirrors router validation and the injected failure", async () => {
    await expect(fetchSearchOverview("mystery" as never, liveAsset?.id ?? "")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchSearchOverview("asset", "not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchSearchOverview("asset", liveAsset?.id ?? "", { recentLimit: 0 }),
    ).rejects.toMatchObject({ status: 422, code: "validation_error" });

    setMockFailure("searchOverview");
    await expect(fetchSearchOverview("project", film?.id ?? "")).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API search index stats (C93 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const liveAssets = ASSETS.filter((asset) => asset.status !== "deleted");

  it("derives a populated snapshot from the authoritative document seeds", async () => {
    const stats = await fetchSearchStats();
    expect(stats.by_kind).toEqual([
      { kind: "project", count: PROJECTS.length },
      { kind: "asset", count: liveAssets.length },
      { kind: "conversation", count: CONVERSATIONS.length },
    ]);
    expect(stats.total_documents).toBe(PROJECTS.length + liveAssets.length + CONVERSATIONS.length);
    expect(stats.newest_document_at).toBeTruthy();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the snapshot to one project, counting the project itself", async () => {
    const scoped = await fetchSearchStats({ projectId: filmId });
    expect(scoped.by_kind?.[0]).toEqual({ kind: "project", count: 1 });
    expect(scoped.total_documents).toBe(
      (scoped.by_kind ?? []).reduce((sum, bucket) => sum + bucket.count, 0),
    );

    // A project with no assets still counts itself plus any conversations,
    // mirroring the backend's scoped-project document selection.
    const empty = await fetchSearchStats({ projectId: emptyId });
    const emptyConversations = CONVERSATIONS.filter(
      (conversation) => conversation.project_id === emptyId,
    ).length;
    expect(empty.by_kind).toEqual([
      { kind: "project", count: 1 },
      { kind: "asset", count: 0 },
      { kind: "conversation", count: emptyConversations },
    ]);
    expect(empty.total_documents).toBe(1 + emptyConversations);
    expect(empty.newest_document_at).toBeTruthy();
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchSearchStats({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchSearchStats({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("searchStats");
    await expect(fetchSearchStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API search feed (C302 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const liveAssets = ASSETS.filter((asset) => asset.status !== "deleted");

  it("derives a newest-first feed from the authoritative document seeds", async () => {
    const feed = await fetchSearchFeed();
    expect(feed.total).toBe(PROJECTS.length + liveAssets.length + CONVERSATIONS.length);
    expect(feed.generated_at).toBe(REFERENCE_NOW);
    expect((feed.items ?? []).length).toBeLessThanOrEqual(feed.total);

    // Descending `updated_at` across all projected documents.
    const timestamps = (feed.items ?? []).map((item) => item.updated_at);
    expect(timestamps).toEqual([...timestamps].sort((a, b) => (a > b ? -1 : a < b ? 1 : 0)));
    expect(feed.items?.some((item) => item.kind === "asset" && item.subtitle === "image")).toBe(true);
  });

  it("scopes to one project and filters by kind independently", async () => {
    const scoped = await fetchSearchFeed({ projectId: filmId });
    expect(scoped.items?.every((item) => item.project_id === filmId)).toBe(true);
    expect(scoped.items?.filter((item) => item.kind === "project").map((item) => item.id)).toEqual([
      filmId,
    ]);

    const assetsOnly = await fetchSearchFeed({ kind: "asset" });
    expect(assetsOnly.items?.every((item) => item.kind === "asset")).toBe(true);
    expect(assetsOnly.total).toBe(liveAssets.length);

    const both = await fetchSearchFeed({ projectId: filmId, kind: "asset" });
    expect(both.items?.every((item) => item.kind === "asset" && item.project_id === filmId)).toBe(true);
  });

  it("bounds the page without changing the whole-scope total and handles an empty scope", async () => {
    const limited = await fetchSearchFeed({ limit: 2 });
    expect(limited.total).toBe(PROJECTS.length + liveAssets.length + CONVERSATIONS.length);
    expect(limited.items ?? []).toHaveLength(2);

    const empty = await fetchSearchFeed({ projectId: emptyId, kind: "asset" });
    expect(empty.items).toEqual([]);
    expect(empty.total).toBe(0);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchSearchFeed({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchSearchFeed({ kind: "mystery" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchSearchFeed({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchSearchFeed({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("searchFeed");
    await expect(fetchSearchFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API search calendar (C450 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const liveAssets = ASSETS.filter((asset) => asset.status !== "deleted");

  it("derives newest-first UTC days with zero-filled kind breakdowns from the document seeds", async () => {
    const calendar = await fetchSearchCalendar();
    expect(calendar.total_documents).toBe(PROJECTS.length + liveAssets.length + CONVERSATIONS.length);
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.by_kind?.map((entry) => entry.kind)).toEqual(["project", "asset", "conversation"]);
    expect(calendar.by_kind?.reduce((sum, entry) => sum + entry.count, 0)).toBe(
      calendar.total_documents,
    );
    expect(calendar.total).toBe(calendar.days?.length);
    expect(calendar.days?.every((day) => /^\d{4}-\d{2}-\d{2}$/.test(day.date))).toBe(true);
    expect(calendar.days?.every((day) => day.by_kind?.length === 3)).toBe(true);
    expect(
      calendar.days?.every(
        (day) => day.by_kind?.reduce((sum, entry) => sum + entry.count, 0) === day.count,
      ),
    ).toBe(true);
    expect(calendar.newest_document_at).toBeTruthy();
  });

  it("scopes to one project and zero-fills an unseeded project", async () => {
    const scoped = await fetchSearchCalendar({ projectId: filmId });
    expect(scoped.days?.every((day) => day.by_kind?.every((entry) => entry.count >= 0))).toBe(true);

    const empty = await fetchSearchCalendar({ projectId: emptyId, kind: "asset" });
    expect(empty).toMatchObject({ days: [], total: 0, total_documents: 0, newest_document_at: null });
    expect(empty.by_kind?.every((entry) => entry.count === 0)).toBe(true);
  });

  it("filters to one kind and bounds the active-day page without changing totals", async () => {
    const whole = await fetchSearchCalendar();
    const assets = await fetchSearchCalendar({ kind: "asset" });
    expect(assets.total_documents).toBe(liveAssets.length);
    expect(assets.by_kind).toEqual([
      { kind: "project", count: 0 },
      { kind: "asset", count: liveAssets.length },
      { kind: "conversation", count: 0 },
    ]);

    const limited = await fetchSearchCalendar({ limit: 1 });
    expect(limited.days?.length).toBe(1);
    expect(limited.total).toBe(whole.total);
    expect(limited.total_documents).toBe(whole.total_documents);
    expect(limited.newest_document_at).toBe(whole.newest_document_at);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchSearchCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchSearchCalendar({ kind: "mystery" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchSearchCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchSearchCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchSearchCalendar({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("searchCalendar");
    await expect(fetchSearchCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API upload statistics (C97 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives the authoritative snapshot from the upload ticket seeds", async () => {
    const stats = await fetchUploadStats();
    const completed = UPLOADS.filter((ticket) => ticket.status === "complete");
    const pending = UPLOADS.filter((ticket) => ticket.status === "pending");

    expect(stats.total_tickets).toBe(UPLOADS.length);
    expect(stats.pending).toBe(pending.length);
    expect(stats.completed).toBe(completed.length);
    expect(stats.bytes_uploaded).toBe(
      completed.reduce((sum, ticket) => sum + ticket.size_bytes, 0),
    );
    expect(stats.by_status).toEqual([
      { status: "pending", count: pending.length },
      { status: "complete", count: completed.length },
    ]);
    expect(stats.by_project?.length).toBeGreaterThan(0);
    expect(stats.newest_upload_at).toBeTruthy();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the snapshot to one project and zero-fills an unseeded project", async () => {
    const scoped = await fetchUploadStats({ projectId: filmId });
    expect(scoped.total_tickets).toBe(
      UPLOADS.filter((ticket) => ticket.project_id === filmId).length,
    );
    expect(scoped.by_project).toHaveLength(1);

    const empty = await fetchUploadStats({ projectId: emptyId });
    expect(empty.total_tickets).toBe(0);
    expect(empty.bytes_uploaded).toBe(0);
    expect(empty.by_status?.every((bucket) => bucket.count === 0)).toBe(true);
    expect(empty.by_project).toEqual([]);
    expect(empty.newest_upload_at).toBeNull();
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchUploadStats({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchUploadStats({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("uploadStats");
    await expect(fetchUploadStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API conversation feed (C133 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  // The brand project has no seeded conversations, so its feed is genuinely empty.
  const noConversationsId = PROJECTS.find((project) => project.name.startsWith("Northlight"))?.id ?? "";

  it("derives a newest-first feed with joined project names, previews and whole-scope totals", async () => {
    const feed = await fetchConversationFeed();
    expect(feed.generated_at).toBe(REFERENCE_NOW);
    expect(feed.total).toBe(CONVERSATIONS.length);
    expect((feed.items ?? []).length).toBe(CONVERSATIONS.length);

    const dates = (feed.items ?? []).map((item) => item.updated_at);
    expect([...dates].sort().reverse()).toEqual(dates);
    for (const item of feed.items ?? []) {
      const project = PROJECTS.find((candidate) => candidate.id === item.project_id);
      expect(item.project_name).toBe(project?.name ?? "Unknown project");
      expect(item.title).toBeTruthy();
    }
    const withMessages = (feed.items ?? []).find((item) => item.message_count > 0);
    expect(withMessages?.last_message_role).toBeTruthy();
    expect(withMessages?.last_message_excerpt).toBeTruthy();
    const empty = (feed.items ?? []).find((item) => item.message_count === 0);
    expect(empty?.last_message_role).toBeNull();
    expect(empty?.last_message_excerpt).toBeNull();
  });

  it("scopes to one project and bounds the page without changing the total", async () => {
    const full = await fetchConversationFeed();
    const paged = await fetchConversationFeed({ limit: 2 });
    expect(paged.total).toBe(full.total);
    expect((paged.items ?? []).length).toBe(2);
    expect((paged.items ?? []).map((item) => item.conversation_id)).toEqual(
      (full.items ?? []).slice(0, 2).map((item) => item.conversation_id),
    );

    const scoped = await fetchConversationFeed({ projectId: filmId });
    expect((scoped.items ?? []).every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchConversationFeed({ projectId: noConversationsId });
    expect(empty).toMatchObject({ items: [], total: 0 });
  });

  it("mirrors router validation, 404s unknown projects and surfaces the injected failure", async () => {
    await expect(fetchConversationFeed({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const limit of [0, 201]) {
      await expect(fetchConversationFeed({ limit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(
      fetchConversationFeed({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("conversationFeed");
    await expect(fetchConversationFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
  });
});

describe("mock API message feed (C329 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const conversationId = CONVERSATIONS.find((c) => c.project_id === filmId)?.id ?? "";

  it("derives a newest-first feed with joined context and whole-scope totals", async () => {
    const feed = await fetchMessageFeed();
    expect(feed.generated_at).toBe(REFERENCE_NOW);
    expect(feed.total).toBe(MESSAGES.length);
    expect((feed.items ?? []).map((item) => item.message_id)).toEqual(
      [...MESSAGES]
        .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
        .map((message) => message.id),
    );
    for (const item of feed.items ?? []) {
      const conversation = CONVERSATIONS.find((candidate) => candidate.id === item.conversation_id);
      const project = PROJECTS.find((candidate) => candidate.id === item.project_id);
      expect(item.conversation_title).toBe(conversation?.title);
      expect(item.project_name).toBe(project?.name ?? "Unknown project");
      expect(item.content_preview).toBeTruthy();
    }
  });

  it("scopes by conversation/project/role and bounds the page without changing the total", async () => {
    const full = await fetchMessageFeed();
    const paged = await fetchMessageFeed({ limit: 2 });
    expect(paged.total).toBe(full.total);
    expect((paged.items ?? []).length).toBe(2);

    const scoped = await fetchMessageFeed({ projectId: filmId });
    expect((scoped.items ?? []).every((item) => item.project_id === filmId)).toBe(true);

    const byConversation = await fetchMessageFeed({ conversationId });
    expect((byConversation.items ?? []).every((item) => item.conversation_id === conversationId)).toBe(true);

    const byRole = await fetchMessageFeed({ role: "tool" });
    expect(byRole).toMatchObject({ items: [], total: 0 });
  });

  it("mirrors router validation, 404s unknown conversations/projects and surfaces the injected failure", async () => {
    for (const bad of [
      { conversationId: "not-a-uuid" },
      { projectId: "not-a-uuid" },
      { role: "author" as never },
      { limit: 0 },
      { limit: 201 },
    ]) {
      await expect(fetchMessageFeed(bad)).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(
      fetchMessageFeed({ conversationId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "conversation_not_found" });
    await expect(
      fetchMessageFeed({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "project_not_found" });

    setMockFailure("messageFeed");
    await expect(fetchMessageFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
  });
});

describe("mock API message stats (C333 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const conversationId = CONVERSATIONS.find((c) => c.project_id === filmId)?.id ?? "";

  it("derives seed-backed zero-filled metrics with a generated-at stamp", async () => {
    const stats = await fetchMessageStats();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
    expect(stats.total).toBe(MESSAGES.length);
    expect(stats.by_role?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(stats.total);
    expect(stats.by_status?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(stats.total);
    expect(stats.total_conversations).toBeGreaterThan(0);
    expect(stats.total_projects).toBeGreaterThan(0);
    expect(stats.average_content_length).toBeGreaterThan(0);
    expect(stats.newest_message_at).toBeTruthy();
  });

  it("narrows by conversation/project/role/status and supports the empty scope", async () => {
    expect((await fetchMessageStats({ conversationId })).total).toBe(
      MESSAGES.filter((message) => message.conversation_id === conversationId).length,
    );
    expect((await fetchMessageStats({ projectId: filmId })).total).toBeGreaterThan(0);
    expect((await fetchMessageStats({ role: "tool" })).total).toBe(0);
    expect((await fetchMessageStats({ status: "streaming" })).total).toBeGreaterThan(0);
    const empty = await fetchMessageStats({ role: "tool", status: "error" });
    expect(empty).toMatchObject({ total: 0, by_conversation: [], newest_message_at: null });
  });

  it("mirrors router validation, 404s unknown scopes and surfaces the injected failure", async () => {
    for (const bad of [
      { conversationId: "not-a-uuid" },
      { projectId: "not-a-uuid" },
      { role: "author" as never },
      { status: "done" as never },
    ]) {
      await expect(fetchMessageStats(bad)).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(
      fetchMessageStats({ conversationId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "conversation_not_found" });
    await expect(
      fetchMessageStats({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "project_not_found" });

    setMockFailure("messageStats");
    await expect(fetchMessageStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
  });
});

describe("mock API upload feed (C129 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives a newest-first feed with joined project names and whole-scope totals", async () => {
    const feed = await fetchUploadFeed();
    expect(feed.generated_at).toBe(REFERENCE_NOW);
    expect(feed.total).toBe(UPLOADS.length);
    expect((feed.items ?? []).length).toBe(UPLOADS.length);

    const dates = (feed.items ?? []).map((item) => item.created_at);
    expect([...dates].sort().reverse()).toEqual(dates);
    for (const item of feed.items ?? []) {
      const project = PROJECTS.find((candidate) => candidate.id === item.project_id);
      expect(item.project_name).toBe(project?.name ?? "Unknown project");
      expect(item.filename).toBeTruthy();
      expect(item.content_type).toBeTruthy();
      expect(item.expires_at).toBeTruthy();
    }
  });

  it("scopes to one project and bounds the page without changing the total", async () => {
    const full = await fetchUploadFeed();
    const paged = await fetchUploadFeed({ limit: 2 });
    expect(paged.total).toBe(full.total);
    expect((paged.items ?? []).length).toBe(2);
    expect((paged.items ?? []).map((item) => item.upload_id)).toEqual(
      (full.items ?? []).slice(0, 2).map((item) => item.upload_id),
    );

    const scoped = await fetchUploadFeed({ projectId: filmId });
    expect((scoped.items ?? []).every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchUploadFeed({ projectId: emptyId });
    expect(empty).toMatchObject({ items: [], total: 0 });
  });

  it("mirrors router validation, 404s unknown projects and surfaces the injected failure", async () => {
    await expect(fetchUploadFeed({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const limit of [0, 201]) {
      await expect(fetchUploadFeed({ limit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(
      fetchUploadFeed({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("uploadFeed");
    await expect(fetchUploadFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API event stream statistics (C101 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives the authoritative snapshot from the job event seeds", async () => {
    const stats = await fetchEventStats();
    const jobIds = new Set(JOB_EVENTS.map((entry) => entry.job_id));

    expect(stats.total_events).toBe(JOB_EVENTS.length);
    expect(stats.total_jobs).toBe(jobIds.size);
    expect(stats.by_type?.map((bucket) => bucket.type)).toEqual([
      "status",
      "progress",
      "intermediate",
      "result",
      "error",
      "log",
    ]);
    expect(stats.by_type?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(JOB_EVENTS.length);
    expect(stats.by_job?.length).toBeGreaterThan(0);
    expect(stats.newest_event_at).toBeTruthy();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes events to one project (skipping orphan jobs) and zero-fills an unseeded project", async () => {
    const jobProjects = new Map(JOBS.map((job) => [job.id, job.project_id]));
    const filmEventCount = JOB_EVENTS.filter(
      (entry) => jobProjects.get(entry.job_id) === filmId,
    ).length;

    const scoped = await fetchEventStats({ projectId: filmId });
    expect(scoped.total_events).toBe(filmEventCount);
    expect(scoped.total_jobs).toBeGreaterThan(0);
    expect(scoped.by_job?.every((entry) => jobProjects.get(entry.job_id) === filmId)).toBe(true);

    const empty = await fetchEventStats({ projectId: emptyId });
    expect(empty.total_events).toBe(0);
    expect(empty.total_jobs).toBe(0);
    expect(empty.by_type?.every((bucket) => bucket.count === 0)).toBe(true);
    expect(empty.by_job).toEqual([]);
    expect(empty.newest_event_at).toBeNull();
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchEventStats({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchEventStats({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("eventStats");
    await expect(fetchEventStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API event-domain overview (C534 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("combines whole-scope stats with a bounded newest-first event page", async () => {
    const overview = await fetchEventDomainOverview();
    const stats = await fetchEventStats();
    const feed = await fetchEventFeed();

    expect(overview.counts).toEqual({
      total_events: stats.total_events,
      total_jobs: stats.total_jobs,
    });
    expect(overview.by_type).toEqual(stats.by_type);
    expect(overview.by_job).toEqual(stats.by_job);
    expect(overview.recent_events).toEqual((feed.items ?? []).slice(0, 5));
    expect(overview.newest_event_at).toBe(stats.newest_event_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
    expect(overview.counts.total_events).toBe(JOB_EVENTS.length);
  });

  it("bounds only the recent page and scopes the whole snapshot by project", async () => {
    const whole = await fetchEventDomainOverview();
    const limited = await fetchEventDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_type).toEqual(whole.by_type);
    expect(limited.by_job).toEqual(whole.by_job);
    expect(limited.newest_event_at).toBe(whole.newest_event_at);
    expect(limited.recent_events).toEqual(whole.recent_events?.slice(0, 1));

    const scoped = await fetchEventDomainOverview({ projectId: filmId });
    expect(scoped.recent_events?.every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchEventDomainOverview({ projectId: emptyId });
    expect(empty.counts).toEqual({ total_events: 0, total_jobs: 0 });
    expect(empty.recent_events).toEqual([]);
    expect(empty.newest_event_at).toBeNull();
    expect(empty.by_type?.every((bucket) => bucket.count === 0)).toBe(true);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchEventDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchEventDomainOverview({ recentLimit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
      details: [{ field: "recent_limit" }],
    });
    await expect(
      fetchEventDomainOverview({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("eventDomainOverview");
    await expect(fetchEventDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API per-job execution log (C117 follow-up)", () => {
  const failedJobId = JOBS.find((job) => job.status === "failed")?.id ?? "";

  it("derives a chronological, level-filtered, paginated log from the event seeds", async () => {
    const frame = await fetchJobLogs(failedJobId);
    const expected = JOB_EVENTS.filter((entry) => entry.job_id === failedJobId);

    expect(frame?.job_id).toBe(failedJobId);
    expect(frame?.total).toBe(expected.length);
    expect((frame?.entries ?? []).map((entry) => entry.seq)).toEqual(
      expected.map((entry) => entry.seq),
    );
    expect(frame?.entries?.[0]?.level).toBe("info");
    expect(frame?.entries?.at(-1)?.level).toBe("error");
    expect(frame?.entries?.at(-1)?.error).toMatchObject({ code: "TRAIN_OOM" });
    expect(frame?.next_seq).toBe((expected.at(-1)?.seq ?? 0) + 1);

    const errors = await fetchJobLogs(failedJobId, { level: "error" });
    expect((errors?.entries ?? []).map((entry) => entry.seq)).toEqual([2]);
    expect(errors?.total).toBe(1);

    const page = await fetchJobLogs(failedJobId, { sinceSeq: 1, limit: 1 });
    expect((page?.entries ?? []).map((entry) => entry.seq)).toEqual([1]);
    expect(page?.next_seq).toBe(2);
    expect(page?.total).toBe(expected.length);
  });

  it("resolves an unknown job to undefined and mirrors router 422 validation", async () => {
    await expect(fetchJobLogs("00000000-0000-4000-8000-000000000000")).resolves.toBeUndefined();
    await expect(fetchJobLogs("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchJobLogs(failedJobId, { level: "verbose" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchJobLogs(failedJobId, { sinceSeq: -1 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchJobLogs(failedJobId, { limit: 201 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("jobLogs");
    await expect(fetchJobLogs(failedJobId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API job dispatch queue (C121 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives the active FIFO queue with whole-queue counters from the job seeds", async () => {
    const view = await fetchJobQueue();
    const expected = JOBS.filter(
      (job) => job.status === "queued" || job.status === "running",
    ).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));

    expect(view.total).toBe(expected.length);
    expect(view.waiting).toBe(expected.filter((job) => job.status === "queued").length);
    expect(view.running).toBe(expected.filter((job) => job.status === "running").length);
    expect(view.generated_at).toBe(REFERENCE_NOW);
    expect((view.entries ?? []).map((entry) => entry.job_id)).toEqual(expected.map((job) => job.id));
    expect((view.entries ?? [])[0]?.position).toBe(1);
    expect((view.entries ?? []).at(-1)?.position).toBe(expected.length);
  });

  it("bounds the page, scopes to one project and returns an empty view for an idle project", async () => {
    const full = await fetchJobQueue();
    const paged = await fetchJobQueue({ limit: 2 });
    expect(paged.total).toBe(full.total);
    expect((paged.entries ?? []).map((entry) => entry.position)).toEqual([1, 2]);

    const scoped = await fetchJobQueue({ projectId: filmId });
    expect((scoped.entries ?? []).length).toBeGreaterThan(0);
    expect((scoped.entries ?? []).every((entry) => entry.project_id === filmId)).toBe(true);

    const empty = await fetchJobQueue({ projectId: emptyId });
    expect(empty).toMatchObject({ total: 0, waiting: 0, running: 0, entries: [] });
  });

  it("mirrors router validation, 404s unknown projects and surfaces the injected failure", async () => {
    await expect(fetchJobQueue({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const limit of [0, 201]) {
      await expect(fetchJobQueue({ limit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(
      fetchJobQueue({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("jobQueue");
    await expect(fetchJobQueue()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API asset overview (C205 follow-up)", () => {
  const rootAsset =
    ASSETS.find((asset) => asset.metadata?.["publish_receipt"] !== undefined) ?? ASSETS[0];
  const assetId = rootAsset?.id ?? "";

  it("derives a populated snapshot with identity, counts and recent versions", async () => {
    const overview = await fetchAssetOverview(assetId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.asset_id).toBe(assetId);
    expect(overview?.asset_name).toBe(rootAsset?.name);
    expect(overview?.project_id).toBe(rootAsset?.project_id);
    expect(overview?.published).toBe(true);
    expect(overview?.counts.versions).toBe(
      ASSET_VERSIONS.filter((version) => version.asset_id === assetId).length,
    );
    expect(overview?.counts.comments).toBe(
      COMMENTS.filter((comment) => comment.asset_id === assetId).length,
    );
    expect(overview?.counts.tags).toBe(rootAsset?.tags?.length ?? 0);
    const keys = (overview?.recent_versions ?? []).map((item) => item.version);
    expect(keys).toEqual([...keys].sort((a, b) => b - a));
  });

  it("bounds the recent-version list without changing the totals", async () => {
    const whole = await fetchAssetOverview(assetId);
    const limited = await fetchAssetOverview(assetId, { recentLimit: 1 });
    expect(limited?.counts).toEqual(whole?.counts);
    expect(limited?.recent_versions).toHaveLength(1);
  });

  it("mirrors router validation, the unknown-asset 404 and the injected failure", async () => {
    await expect(fetchAssetOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchAssetOverview(assetId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchAssetOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();

    setMockFailure("assetOverview");
    await expect(fetchAssetOverview(assetId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API conversation overview (C209 follow-up)", () => {
  const film = CONVERSATIONS.find((conversation) => conversation.message_count && conversation.message_count > 0);
  const empty = CONVERSATIONS.find((conversation) => conversation.message_count === 0);
  const conversationId = film?.id ?? "";

  it("derives a populated snapshot with identity, counts and a last-message preview", async () => {
    const overview = await fetchConversationOverview(conversationId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.conversation_id).toBe(conversationId);
    expect(overview?.title).toBe(film?.title);
    expect(overview?.message_count).toBe(film?.message_count);
    expect(overview?.counts.total).toBe(
      MESSAGES.filter((message) => message.conversation_id === conversationId).length,
    );
    expect((overview?.counts.by_role ?? []).reduce((sum, row) => sum + row.count, 0)).toBe(
      overview?.counts.total,
    );
    expect((overview?.counts.by_status ?? []).reduce((sum, row) => sum + row.count, 0)).toBe(
      overview?.counts.total,
    );
    expect(overview?.last_message_role).toBe("assistant");
    expect(overview?.last_message_excerpt).toContain("Dataset prep");
  });

  it("derives a zero-filled snapshot for an empty conversation", async () => {
    const overview = await fetchConversationOverview(empty?.id ?? "");
    expect(overview?.counts.total).toBe(0);
    expect((overview?.counts.by_role ?? []).every((row) => row.count === 0)).toBe(true);
    expect((overview?.counts.by_status ?? []).every((row) => row.count === 0)).toBe(true);
    expect(overview?.last_message_role).toBeNull();
    expect(overview?.last_message_excerpt).toBeNull();
    expect(overview?.recent_messages).toEqual([]);
  });

  it("bounds the recent-message list without changing the totals", async () => {
    const whole = await fetchConversationOverview(conversationId);
    const limited = await fetchConversationOverview(conversationId, { recentLimit: 1 });
    expect(limited?.counts).toEqual(whole?.counts);
    expect(limited?.recent_messages).toHaveLength(1);
    expect(limited?.last_message_excerpt).toBe(whole?.last_message_excerpt);
  });

  it("mirrors router validation, the unknown-conversation 404 and the injected failure", async () => {
    await expect(fetchConversationOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchConversationOverview(conversationId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchConversationOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();

    setMockFailure("conversationOverview");
    await expect(fetchConversationOverview(conversationId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API message overview (C270 follow-up)", () => {
  const film = CONVERSATIONS.find((conversation) => conversation.message_count && conversation.message_count > 0);
  const conversationId = film?.id ?? "";
  const messages = MESSAGES.filter((message) => message.conversation_id === conversationId);
  const messageId = messages[0]?.id ?? "";

  it("derives a populated snapshot with identity, position and whole-conversation counts", async () => {
    const overview = await fetchMessageOverview(conversationId, messageId);
    expect(overview).toBeDefined();
    expect(overview?.message_id).toBe(messageId);
    expect(overview?.conversation_id).toBe(conversationId);
    expect(overview?.conversation_title).toBe(film?.title);
    expect(overview?.position).toBeGreaterThanOrEqual(1);
    expect(overview?.counts.total).toBe(messages.length);
    expect((overview?.counts.by_role ?? []).reduce((sum, row) => sum + row.count, 0)).toBe(
      overview?.counts.total,
    );
    expect((overview?.counts.by_status ?? []).reduce((sum, row) => sum + row.count, 0)).toBe(
      overview?.counts.total,
    );
    expect(overview?.recent_siblings?.[0]?.id).toBe(messages[messages.length - 1]?.id);
  });

  it("bounds the sibling page without changing counts or position", async () => {
    const whole = await fetchMessageOverview(conversationId, messageId);
    const limited = await fetchMessageOverview(conversationId, messageId, { recentLimit: 1 });
    expect(limited?.counts).toEqual(whole?.counts);
    expect(limited?.position).toBe(whole?.position);
    expect(limited?.recent_siblings).toHaveLength(1);
  });

  it("mirrors router validation, both 404s and the injected failure", async () => {
    await expect(fetchMessageOverview("not-a-uuid", messageId)).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchMessageOverview(conversationId, "not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchMessageOverview(conversationId, messageId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchMessageOverview("00000000-0000-4000-8000-000000000000", messageId),
    ).resolves.toBeUndefined();
    await expect(
      fetchMessageOverview(conversationId, "00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();

    setMockFailure("messageOverview");
    await expect(fetchMessageOverview(conversationId, messageId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API job overview (C213 follow-up)", () => {
  const jobId = JOB_EVENTS[0]?.job_id ?? "";
  const quietJobId = JOBS.find((job) => !JOB_EVENTS.some((event) => event.job_id === job.id))?.id ?? "";

  it("derives a populated snapshot with identity, event/retry counts and recent events", async () => {
    const overview = await fetchJobOverview(jobId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.job_id).toBe(jobId);
    expect(overview?.counts.events).toBe(
      JOB_EVENTS.filter((event) => event.job_id === jobId).length,
    );
    expect(overview?.counts.retries).toBe(
      JOB_RETRIES.filter((entry) => entry.job_id === jobId).length,
    );
    expect((overview?.counts.by_event_type ?? []).reduce((sum, row) => sum + row.count, 0)).toBe(
      overview?.counts.events,
    );
    expect((overview?.recent_events ?? []).length).toBeGreaterThan(0);
  });

  it("derives a zero-filled snapshot for a job with no events or retries", async () => {
    const overview = await fetchJobOverview(quietJobId);
    expect(overview?.counts.events).toBe(0);
    expect(overview?.counts.retries).toBe(0);
    expect((overview?.counts.by_event_type ?? []).every((row) => row.count === 0)).toBe(true);
    expect(overview?.recent_events).toEqual([]);
  });

  it("bounds the recent-event list without changing the totals", async () => {
    const whole = await fetchJobOverview(jobId);
    const limited = await fetchJobOverview(jobId, { recentLimit: 1 });
    expect(limited?.counts).toEqual(whole?.counts);
    expect(limited?.recent_events).toHaveLength(1);
  });

  it("mirrors router validation, the unknown-job 404 and the injected failure", async () => {
    await expect(fetchJobOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchJobOverview(jobId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchJobOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();

    setMockFailure("jobOverview");
    await expect(fetchJobOverview(jobId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API event overview (C274 follow-up)", () => {
  const seed = JOB_EVENTS[0];
  const jobId = seed?.job_id ?? "";
  const seq = seed?.seq ?? 0;
  const jobEvents = JOB_EVENTS.filter((event) => event.job_id === jobId);

  it("derives a populated snapshot with joined context and whole-job counts", async () => {
    const overview = await fetchEventOverview(jobId, seq);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.job_id).toBe(jobId);
    expect(overview?.seq).toBe(seq);
    expect(overview?.type).toBe(seed?.type);
    expect(overview?.operation_id).toBe(JOBS.find((job) => job.id === jobId)?.operation_id);
    expect(overview?.counts.total).toBe(jobEvents.length);
    expect((overview?.counts.by_type ?? []).reduce((sum, row) => sum + row.count, 0)).toBe(
      overview?.counts.total,
    );
    expect(overview?.recent_siblings?.[0]?.seq).toBe(
      [...jobEvents].sort((a, b) => b.timestamp.localeCompare(a.timestamp) || b.seq - a.seq)[0]?.seq,
    );
  });

  it("bounds the sibling page without changing counts", async () => {
    const whole = await fetchEventOverview(jobId, seq);
    const limited = await fetchEventOverview(jobId, seq, { recentLimit: 1 });
    expect(limited?.counts).toEqual(whole?.counts);
    expect(limited?.recent_siblings).toHaveLength(1);
  });

  it("mirrors router validation, both 404s and the injected failure", async () => {
    await expect(fetchEventOverview("not-a-uuid", seq)).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchEventOverview(jobId, -1)).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchEventOverview(jobId, seq, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchEventOverview("00000000-0000-4000-8000-000000000000", seq),
    ).resolves.toBeUndefined();
    await expect(fetchEventOverview(jobId, 999)).resolves.toBeUndefined();

    setMockFailure("eventOverview");
    await expect(fetchEventOverview(jobId, seq)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API provider overview (C217 follow-up)", () => {
  const providerId = PROVIDERS.find((provider) => provider.capabilities?.length)?.id ?? "";

  it("derives a populated snapshot with identity, advertised operations and catalog bindings", async () => {
    const overview = await fetchProviderOverview(providerId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.provider_id).toBe(providerId);
    const provider = PROVIDERS.find((candidate) => candidate.id === providerId);
    expect(overview?.name).toBe(provider?.name);
    expect(overview?.location).toBe(provider?.location);
    expect(overview?.status).toBe(provider?.status);
    expect(overview?.counts.capabilities).toBe(provider?.capabilities?.length);
    expect(overview?.operation_ids).toEqual(
      [...new Set((provider?.capabilities ?? []).map((capability) => capability.operation_id))].sort(),
    );
    expect((overview?.catalog_operations ?? []).length).toBeGreaterThan(0);
    expect(overview?.counts.advertised_operations).toBe(overview?.operation_ids?.length);
  });

  it("resolves an unknown provider to undefined and injects a failure", async () => {
    await expect(fetchProviderOverview("missing-provider")).resolves.toBeUndefined();

    setMockFailure("providerOverview");
    await expect(fetchProviderOverview(providerId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API capability overview (C298 follow-up)", () => {
  const operationId = "text-to-image";

  it("derives a catalog-backed snapshot with advertising providers and zero-filled counts", async () => {
    const overview = await fetchCapabilityOverview(operationId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.operation_id).toBe(operationId);
    expect(overview?.in_catalog).toBe(true);
    const spec = OPERATION_CATALOG.operations?.find((operation) => operation.id === operationId);
    expect(overview?.catalog_title).toBe(spec?.title);
    expect(overview?.catalog_version).toBe(spec?.schema_version);

    const expectedProviders = PROVIDERS.filter((provider) =>
      (provider.capabilities ?? []).some((capability) => capability.operation_id === operationId),
    ).sort((a, b) => a.id.localeCompare(b.id));
    expect(overview?.providers?.map((item) => item.provider_id)).toEqual(
      expectedProviders.map((provider) => provider.id),
    );
    expect(overview?.counts.total_providers).toBe(expectedProviders.length);
    expect(overview?.counts.available).toBe(
      expectedProviders.filter((provider) => provider.status === "available").length,
    );
    expect(overview?.counts).toMatchObject({
      degraded: 0,
      unavailable: 0,
    });
  });

  it("resolves an unknown capability to undefined and injects a failure", async () => {
    await expect(fetchCapabilityOverview("missing-capability")).resolves.toBeUndefined();

    setMockFailure("capabilityOverview");
    await expect(fetchCapabilityOverview(operationId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API capability stats (C310 follow-up)", () => {
  it("derives a catalog/provider partition with zero-filled advertisement breakdowns", async () => {
    const stats = await fetchCapabilityStats();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
    expect(stats.in_catalog).toBe(OPERATION_CATALOG.operations?.length ?? 0);
    expect(stats.total).toBe(stats.in_catalog + stats.provider_only);
    expect(stats.total).toBe(stats.advertised + stats.unadvertised);
    const statusTotal = (stats.by_status ?? []).reduce((sum, item) => sum + item.count, 0);
    const locationTotal = (stats.by_location ?? []).reduce((sum, item) => sum + item.count, 0);
    expect(statusTotal).toBe(locationTotal);
    expect(stats.by_status?.map((item) => item.status)).toEqual([
      "available",
      "unavailable",
      "degraded",
    ]);
    expect(stats.by_location?.map((item) => item.location)).toEqual(["local", "studio", "cloud"]);
  });

  it("injects a failure for the capabilityStats domain", async () => {
    setMockFailure("capabilityStats");
    await expect(fetchCapabilityStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchCapabilityStats()).resolves.toBeDefined();
  });
});

describe("mock API capability feed (C315 follow-up)", () => {
  it("derives a deterministic catalog/provider feed with zero-filled catalog-only rows", async () => {
    const feed = await fetchCapabilityFeed();
    expect(feed.generated_at).toBe(REFERENCE_NOW);
    expect((feed.items ?? []).map((item) => item.operation_id)).toEqual(
      [...(feed.items ?? []).map((item) => item.operation_id)].sort(),
    );
    expect(feed.total).toBe((feed.items ?? []).length);
    const catalogIds = new Set((OPERATION_CATALOG.operations ?? []).map((op) => op.id));
    for (const item of feed.items ?? []) {
      expect(item.in_catalog).toBe(catalogIds.has(item.operation_id));
      expect(item.provider_ids).toEqual([...(item.provider_ids ?? [])].sort());
      expect(item.advertised_versions).toEqual([...(item.advertised_versions ?? [])].sort());
      expect(item.provider_count).toBe(item.provider_ids?.length ?? 0);
      expect(item.schema_match).toBe(
        item.catalog_version !== null &&
          (item.advertised_versions ?? []).includes(item.catalog_version ?? ""),
      );
    }
  });

  it("filters by location/status and bounds the page with a whole-scope total", async () => {
    const all = await fetchCapabilityFeed();
    const limited = await fetchCapabilityFeed({ limit: 2 });
    expect(limited.total).toBe(all.total);
    expect(limited.items ?? []).toHaveLength(2);

    const cloud = await fetchCapabilityFeed({ location: "cloud" });
    expect(cloud.total).toBeGreaterThan(0);
    for (const item of cloud.items ?? []) {
      if (item.in_catalog && item.provider_count === 0) continue;
      expect(item.provider_count).toBeGreaterThan(0);
    }
    const degraded = await fetchCapabilityFeed({ status: "degraded" });
    expect(degraded.total).toBeGreaterThan(0);
  });

  it("rejects invalid filters with a 422 and injects a failure", async () => {
    await expect(fetchCapabilityFeed({ status: "busy" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchCapabilityFeed({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("capabilityFeed");
    await expect(fetchCapabilityFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchCapabilityFeed()).resolves.toBeDefined();
  });
});

describe("mock API capability-domain overview (C545 follow-up)", () => {
  it("derives a populated snapshot agreeing with the capability stats/feed", async () => {
    const overview = await fetchCapabilityDomainOverview();
    const stats = await fetchCapabilityStats();
    const feed = await fetchCapabilityFeed({ limit: 5 });

    expect(overview.generated_at).toBe(REFERENCE_NOW);
    expect(overview.counts).toEqual({
      total: stats.total,
      in_catalog: stats.in_catalog,
      provider_only: stats.provider_only,
      advertised: stats.advertised,
      unadvertised: stats.unadvertised,
      schema_aligned: stats.schema_aligned,
      schema_drifted: stats.schema_drifted,
    });
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_location).toEqual(stats.by_location);
    expect(overview.capabilities).toEqual(feed.items);
  });

  it("narrows the whole snapshot by location/status and bounds only the capabilities page", async () => {
    const whole = await fetchCapabilityDomainOverview();
    const scoped = await fetchCapabilityDomainOverview({ location: "cloud", status: "degraded" });
    const scopedFeed = await fetchCapabilityFeed({ location: "cloud", status: "degraded", limit: 5 });
    const limited = await fetchCapabilityDomainOverview({ limit: 2 });

    expect(scoped.counts.in_catalog).toBe(whole.counts.in_catalog);
    // Catalog capabilities stay in the page with provider_count 0 when no
    // provider matches; every row still agrees with the filtered feed.
    expect(scoped.capabilities).toEqual(scopedFeed.items);
    expect(scoped.counts.advertised).toBeLessThanOrEqual(whole.counts.advertised);
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.capabilities).toEqual(whole.capabilities?.slice(0, 2));
  });

  it("mirrors router-style 422 validation and injects a failure", async () => {
    await expect(fetchCapabilityDomainOverview({ status: "busy" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchCapabilityDomainOverview({ limit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("capabilityDomainOverview");
    await expect(fetchCapabilityDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchCapabilityDomainOverview()).resolves.toBeDefined();
  });
});

describe("mock API operation overview (C230 follow-up)", () => {
  const operationId = OPERATION_CATALOG.operations?.[0]?.id ?? "";

  it("derives a populated snapshot with catalog identity, shape and provider bindings", async () => {
    const overview = await fetchOperationOverview(operationId);
    const spec = OPERATION_CATALOG.operations?.find((operation) => operation.id === operationId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.operation_id).toBe(operationId);
    expect(overview?.title).toBe(spec?.title);
    expect(overview?.schema_version).toBe(spec?.schema_version);
    expect(overview?.setting_keys).toEqual(
      (spec?.settings ?? []).map((setting) => setting.key).sort(),
    );
    expect(overview?.counts.settings).toBe(spec?.settings?.length ?? 0);
    expect((overview?.provider_bindings ?? []).length).toBeGreaterThan(0);
    expect(overview?.counts.provider_bindings).toBe(overview?.provider_bindings?.length);
    expect(overview?.counts.matching_providers).toBe(
      (overview?.provider_bindings ?? []).filter((binding) => binding.schema_match).length,
    );
  });

  it("resolves an unknown operation to undefined and injects a failure", async () => {
    await expect(fetchOperationOverview("missing-operation")).resolves.toBeUndefined();

    setMockFailure("operationOverview");
    await expect(fetchOperationOverview(operationId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API operation-domain overview (C537 follow-up)", () => {
  it("derives a populated snapshot agreeing with the catalog stats/feed", async () => {
    const overview = await fetchOperationDomainOverview();
    const stats = await fetchOperationStats();

    expect(overview.generated_at).toBe(REFERENCE_NOW);
    expect((overview.operations ?? []).length).toBeGreaterThan(0);
    expect(overview.counts.total).toBe(stats.total);
    expect(overview.counts.streaming).toBe(stats.streaming);
    expect(overview.counts.with_provider).toBe(stats.with_provider);
    expect(overview.counts.unique_output_types).toBe(stats.unique_output_types);
    expect(overview.by_output_type).toEqual(stats.by_output_type);
    expect(overview.by_input_type).toEqual(stats.by_input_type);
  });

  it("narrows the whole snapshot by streaming and bounds only the operations page", async () => {
    const whole = await fetchOperationDomainOverview();
    const streaming = await fetchOperationDomainOverview({ streaming: true });
    const limited = await fetchOperationDomainOverview({ limit: 1 });

    expect(streaming.counts.total).toBeLessThan(whole.counts.total);
    expect(streaming.counts.streaming).toBe(streaming.counts.total);
    expect(streaming.operations?.every((operation) => operation.streaming)).toBe(true);
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_output_type).toEqual(whole.by_output_type);
    expect(limited.operations).toEqual(whole.operations?.slice(0, 1));
  });

  it("zero-fills an empty provider scope and mirrors router-style 422 validation", async () => {
    const empty = await fetchOperationDomainOverview({ provider_id: "missing-provider" });
    expect(empty.counts.total).toBe(0);
    expect(empty.operations).toEqual([]);

    await expect(
      fetchOperationDomainOverview({ streaming: "yes" as never }),
    ).rejects.toMatchObject({ status: 422, code: "validation_error" });
    await expect(fetchOperationDomainOverview({ limit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
  });

  it("injects a failure for the operation-domain overview domain", async () => {
    setMockFailure("operationDomainOverview");
    await expect(fetchOperationDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API operation execution stats (C345 follow-up)", () => {
  const operationId = OPERATION_CATALOG.operations?.[0]?.id ?? "";
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";

  it("derives a populated snapshot for a catalog operation", async () => {
    const stats = await fetchOperationExecutionStats(operationId);
    expect(stats.operation_id).toBe(operationId);
    expect(stats.generated_at).toBe(REFERENCE_NOW);
    expect(stats.total).toBe(JOBS.filter((job) => job.operation_id === operationId).length);
    expect((stats.by_status ?? []).reduce((sum, entry) => sum + entry.count, 0)).toBe(stats.total);
    expect(stats.success_rate).toBeGreaterThanOrEqual(0);
  });

  it("scopes to a project and rejects an unknown project or malformed id", async () => {
    const scoped = await fetchOperationExecutionStats(operationId, { projectId: filmId });
    expect(scoped.total).toBe(
      JOBS.filter((job) => job.operation_id === operationId && job.project_id === filmId).length,
    );
    await expect(
      fetchOperationExecutionStats(operationId, {
        projectId: "00000000-0000-4000-8000-000000000000",
      }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });
    await expect(
      fetchOperationExecutionStats(operationId, { projectId: "not-a-uuid" }),
    ).rejects.toMatchObject({ status: 422, code: "validation_error" });
  });

  it("404s for an unknown operation and injects a failure", async () => {
    await expect(fetchOperationExecutionStats("missing-operation")).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("operationExecutionStats");
    await expect(fetchOperationExecutionStats(operationId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchOperationExecutionStats(operationId)).resolves.toBeDefined();
  });
});

describe("mock API operation job feed (C349 follow-up)", () => {
  const operationId = "lora-train";
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";

  it("derives a populated, newest-first feed for a catalog operation", async () => {
    const feed = await fetchOperationJobFeed(operationId);
    expect(feed.operation_id).toBe(operationId);
    expect(feed.generated_at).toBe(REFERENCE_NOW);
    expect(feed.total).toBe(JOBS.filter((job) => job.operation_id === operationId).length);
    expect(feed.items?.every((item) => item.operation_id === operationId)).toBe(true);
    expect(feed.items?.every((item) => item.project_id === filmId)).toBe(true);
  });

  it("scopes by project/status, bounds the page and mirrors router validation", async () => {
    const scoped = await fetchOperationJobFeed(operationId, { projectId: filmId });
    expect(scoped.total).toBe(
      JOBS.filter((job) => job.operation_id === operationId && job.project_id === filmId).length,
    );
    const failed = await fetchOperationJobFeed(operationId, { status: "failed" });
    expect(failed.items?.every((item) => item.status === "failed")).toBe(true);
    const limited = await fetchOperationJobFeed(operationId, { limit: 1 });
    expect(limited.items).toHaveLength(1);
    expect(limited.total).toBe(scoped.total);
    await expect(
      fetchOperationJobFeed(operationId, {
        projectId: "00000000-0000-4000-8000-000000000000",
      }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });
    await expect(fetchOperationJobFeed(operationId, { projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchOperationJobFeed(operationId, { status: "bogus" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
  });

  it("404s for an unknown operation and injects a failure", async () => {
    await expect(fetchOperationJobFeed("missing-operation")).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("operationJobFeed");
    await expect(fetchOperationJobFeed(operationId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchOperationJobFeed(operationId)).resolves.toBeDefined();
  });
});

describe("mock API chain overview (C234 follow-up)", () => {
  const chainId = PIPELINE_CHAINS[0]?.id ?? "";
  const chain = PIPELINE_CHAINS.find((candidate) => candidate.id === chainId);

  it("derives a populated snapshot from the chain/job/asset/project seeds", async () => {
    const overview = await fetchChainOverview(chainId, { recentLimit: 2 });
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.chain_id).toBe(chainId);
    expect(overview?.project_id).toBe(chain?.project_id);
    expect(overview?.kind).toBe(chain?.kind);
    expect(overview?.counts.jobs).toBeGreaterThan(0);
    expect(overview?.counts.assets).toBeGreaterThan(0);
    expect((overview?.recent_jobs ?? []).length).toBeLessThanOrEqual(2);
    expect((overview?.recent_assets ?? []).length).toBeLessThanOrEqual(2);
  });

  it("rejects a malformed id / limit and resolves an unknown chain to undefined", async () => {
    await expect(fetchChainOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchChainOverview(chainId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchChainOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
  });

  it("injects a failure for the chainOverview domain", async () => {
    setMockFailure("chainOverview");
    await expect(fetchChainOverview(chainId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API plan overview (C238 follow-up)", () => {
  const planId = ORCHESTRATION_PLANS[0]?.plan_id ?? "";
  const plan = ORCHESTRATION_PLANS.find((candidate) => candidate.plan_id === planId);

  it("derives a populated snapshot from the plan/run/project seeds", async () => {
    const overview = await fetchPlanOverview(planId, { recentLimit: 2 });
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.plan_id).toBe(planId);
    expect(overview?.project_id).toBe(plan?.project_id);
    expect(overview?.goal).toBe(plan?.goal ?? null);
    expect(overview?.counts.steps).toBe((plan?.steps ?? []).length);
    expect(overview?.counts.runs).toBeGreaterThanOrEqual(0);
    expect((overview?.recent_runs ?? []).length).toBeLessThanOrEqual(2);
    expect(overview?.by_stage).toHaveLength(6);
  });

  it("rejects a malformed id / limit and resolves an unknown plan to undefined", async () => {
    await expect(fetchPlanOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchPlanOverview(planId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchPlanOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
  });

  it("injects a failure for the planOverview domain", async () => {
    setMockFailure("planOverview");
    await expect(fetchPlanOverview(planId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API run overview (C242 follow-up)", () => {
  const runId = ORCHESTRATION_RUNS[0]?.run_id ?? "";
  const run = ORCHESTRATION_RUNS.find((candidate) => candidate.run_id === runId);
  const plan = ORCHESTRATION_PLANS.find((candidate) => candidate.plan_id === run?.plan_id);

  it("derives a populated snapshot from the run/plan/job/project seeds", async () => {
    const overview = await fetchRunOverview(runId, { recentLimit: 2 });
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.run_id).toBe(runId);
    expect(overview?.plan_id).toBe(run?.plan_id);
    expect(overview?.project_id).toBe(plan?.project_id ?? null);
    expect(overview?.plan_goal).toBe(plan?.goal ?? null);
    expect(overview?.counts.jobs_linked).toBe((run?.job_ids ?? []).length);
    expect((overview?.recent_jobs ?? []).length).toBeLessThanOrEqual(2);
    expect(overview?.by_status).toHaveLength(5);
  });

  it("rejects a malformed id / limit and resolves an unknown run to undefined", async () => {
    await expect(fetchRunOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchRunOverview(runId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchRunOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
  });

  it("injects a failure for the runOverview domain", async () => {
    setMockFailure("runOverview");
    await expect(fetchRunOverview(runId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API comment overview (C254 follow-up)", () => {
  const comment = COMMENTS[0];
  const commentId = comment?.id ?? "";

  it("derives a populated snapshot from the comment/project seeds", async () => {
    const overview = await fetchCommentOverview(commentId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.comment_id).toBe(commentId);
    expect(overview?.project_name).toBeTruthy();
    expect(overview?.counts.project_comments).toBeGreaterThanOrEqual(1);
    expect(overview?.counts.thread_comments).toBeGreaterThanOrEqual(1);
    expect(overview?.recent_comments?.length).toBeGreaterThanOrEqual(1);
  });

  it("bounds the sibling page by recentLimit without bounding the counts", async () => {
    const full = await fetchCommentOverview(commentId);
    const limited = await fetchCommentOverview(commentId, { recentLimit: 1 });
    expect(limited?.counts).toEqual(full?.counts);
    expect(limited?.recent_comments).toHaveLength(1);
  });

  it("rejects a malformed id/limit and resolves an unknown comment to undefined", async () => {
    await expect(fetchCommentOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchCommentOverview(commentId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchCommentOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
  });

  it("injects a failure for the commentOverview domain", async () => {
    setMockFailure("commentOverview");
    await expect(fetchCommentOverview(commentId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API lineage overview (C258 follow-up)", () => {
  const relationship = ASSET_RELATIONSHIPS[0];
  const relationshipId = relationship?.id ?? "";

  it("derives a populated snapshot from the relationship/asset/project seeds", async () => {
    const overview = await fetchLineageOverview(relationshipId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.id).toBe(relationshipId);
    expect(overview?.from_asset_id).toBe(relationship?.from_asset_id);
    expect(overview?.to_asset_id).toBe(relationship?.to_asset_id);
    expect(overview?.project_name).toBeTruthy();
    expect(overview?.counts.source_downstream).toBeGreaterThanOrEqual(1);
    expect(overview?.counts.project_relationships).toBeGreaterThanOrEqual(1);
    expect(overview?.recent_relationships?.length).toBeGreaterThanOrEqual(1);
  });

  it("bounds the sibling page by recentLimit without bounding the counts", async () => {
    const full = await fetchLineageOverview(relationshipId);
    const limited = await fetchLineageOverview(relationshipId, { recentLimit: 1 });
    expect(limited?.counts).toEqual(full?.counts);
    expect(limited?.recent_relationships).toHaveLength(1);
  });

  it("rejects a malformed id/limit and resolves an unknown relationship to undefined", async () => {
    await expect(fetchLineageOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchLineageOverview(relationshipId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchLineageOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
  });

  it("injects a failure for the lineageOverview domain", async () => {
    setMockFailure("lineageOverview");
    await expect(fetchLineageOverview(relationshipId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API user overview (C262 follow-up)", () => {
  const userId = USERS[0]?.id ?? "";

  it("derives a populated snapshot from the auth/project/conversation/comment seeds", async () => {
    const overview = await fetchUserOverview(userId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.user_id).toBe(userId);
    expect(overview?.display_name).toBe(USERS[0]?.display_name);
    expect(overview?.counts.organizations).toBeGreaterThanOrEqual(1);
    expect(overview?.counts.projects).toBeGreaterThanOrEqual(1);
    expect(overview?.memberships?.length).toBeGreaterThanOrEqual(1);
    expect(overview?.recent_projects?.length).toBeGreaterThanOrEqual(1);
  });

  it("bounds only the recent pages by recentLimit without bounding counts/memberships", async () => {
    const full = await fetchUserOverview(userId);
    const limited = await fetchUserOverview(userId, { recentLimit: 1 });
    expect(limited?.counts).toEqual(full?.counts);
    expect(limited?.memberships).toEqual(full?.memberships);
    expect(limited?.recent_projects).toHaveLength(1);
    expect(limited?.recent_comments?.length).toBeLessThanOrEqual(1);
  });

  it("rejects a malformed id/limit and resolves an unknown user to undefined", async () => {
    await expect(fetchUserOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchUserOverview(userId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchUserOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
  });

  it("injects a failure for the userOverview domain", async () => {
    setMockFailure("userOverview");
    await expect(fetchUserOverview(userId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API membership overview (C266 follow-up)", () => {
  const orgId = ORGANIZATIONS[0]?.id ?? "";
  const userId = USERS[0]?.id ?? "";

  it("derives a populated joined snapshot from the auth/project/conversation seeds", async () => {
    const overview = await fetchMembershipOverview(orgId, userId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.org_id).toBe(orgId);
    expect(overview?.org_name).toBe(ORGANIZATIONS[0]?.name);
    expect(overview?.org_slug).toBe(ORGANIZATIONS[0]?.slug);
    expect(overview?.user_id).toBe(userId);
    expect(overview?.display_name).toBe(USERS[0]?.display_name);
    expect(overview?.role).toBe("owner");
    expect(overview?.counts.projects).toBeGreaterThanOrEqual(1);
    expect(overview?.recent_projects?.length).toBeGreaterThanOrEqual(1);
  });

  it("bounds only the recent pages by recentLimit without bounding counts", async () => {
    const full = await fetchMembershipOverview(orgId, userId);
    const limited = await fetchMembershipOverview(orgId, userId, { recentLimit: 1 });
    expect(limited?.counts).toEqual(full?.counts);
    expect(limited?.recent_projects).toHaveLength(1);
    expect(limited?.recent_comments?.length).toBeLessThanOrEqual(1);
  });

  it("rejects malformed ids/limits and resolves unknown org/user/membership to undefined", async () => {
    await expect(fetchMembershipOverview("not-a-uuid", userId)).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchMembershipOverview(orgId, "not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchMembershipOverview(orgId, userId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    const missingId = "00000000-0000-4000-8000-000000000000";
    await expect(fetchMembershipOverview(missingId, userId)).resolves.toBeUndefined();
    await expect(fetchMembershipOverview(orgId, missingId)).resolves.toBeUndefined();
    const otherOrgId = ORGANIZATIONS.find((candidate) => candidate.id !== orgId)?.id;
    if (otherOrgId) {
      await expect(fetchMembershipOverview(otherOrgId, userId)).resolves.toBeUndefined();
    }
  });

  it("injects a failure for the membershipOverview domain", async () => {
    setMockFailure("membershipOverview");
    await expect(fetchMembershipOverview(orgId, userId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API upload overview (C246 follow-up)", () => {
  const uploadId = UPLOADS[0]?.upload_id ?? "";
  const upload = UPLOADS.find((candidate) => candidate.upload_id === uploadId);

  it("derives a populated snapshot from the upload/project seeds", async () => {
    const overview = await fetchUploadOverview(uploadId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.upload_id).toBe(uploadId);
    expect(overview?.filename).toBe(upload?.filename);
    expect(overview?.counts.project_tickets).toBeGreaterThanOrEqual(1);
    expect(overview?.progress).toBeGreaterThanOrEqual(0);
    expect(overview?.progress).toBeLessThanOrEqual(1);
  });

  it("rejects a malformed id and resolves an unknown ticket to undefined", async () => {
    await expect(fetchUploadOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchUploadOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
  });

  it("injects a failure for the uploadOverview domain", async () => {
    setMockFailure("uploadOverview");
    await expect(fetchUploadOverview(uploadId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API version overview (C250 follow-up)", () => {
  const assetId = ASSETS[0]?.id ?? "";
  const targetVersion = ASSETS[0]?.version ?? 1;

  it("derives a populated snapshot from the version/asset/project seeds", async () => {
    const overview = await fetchVersionOverview(assetId, targetVersion);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.asset_id).toBe(assetId);
    expect(overview?.version).toBe(targetVersion);
    expect(overview?.is_latest).toBe(true);
    expect(overview?.counts.asset_versions).toBeGreaterThanOrEqual(1);
    expect(overview?.storage).toEqual(ASSETS[0]?.storage);
  });

  it("bounds the sibling list without changing whole-asset counts", async () => {
    const overview = await fetchVersionOverview(assetId, targetVersion, { recentLimit: 1 });
    expect(overview?.recent_versions).toHaveLength(1);
    expect(overview?.counts.asset_versions).toBeGreaterThanOrEqual(1);
  });

  it("rejects a malformed id/version/limit and resolves an unknown asset/version to undefined", async () => {
    await expect(fetchVersionOverview("not-a-uuid", 1)).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchVersionOverview(assetId, 0)).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchVersionOverview(assetId, 1, { recentLimit: 51 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchVersionOverview("00000000-0000-4000-8000-000000000000", 1),
    ).resolves.toBeUndefined();
    await expect(fetchVersionOverview(assetId, 9999)).resolves.toBeUndefined();
  });

  it("injects a failure for the versionOverview domain", async () => {
    setMockFailure("versionOverview");
    await expect(fetchVersionOverview(assetId, targetVersion)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API extension overview (C222 follow-up)", () => {
  const firstId = extensionId(EXTENSIONS[0]?.manifest.id ?? "");

  it("derives a populated snapshot with manifest identity, trust and declared scope", async () => {
    const overview = await fetchExtensionOverview(firstId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.extension_id).toBe(firstId);
    const extension = EXTENSIONS.find((candidate) => extensionId(candidate.manifest.id) === firstId);
    expect(overview?.manifest_id).toBe(extension?.manifest.id);
    expect(overview?.name).toBe(extension?.manifest.name);
    expect(overview?.publisher).toBe(extension?.manifest.publisher);
    expect(overview?.type).toBe(extension?.manifest.type);
    expect(overview?.status).toBe(extension?.status);
    expect(overview?.permissions).toEqual(
      [...new Set((extension?.manifest.requirements.permissions ?? []).map((permission) => permission.name))].sort(),
    );
    expect(overview?.counts.permissions).toBe(overview?.permissions?.length);
    expect(overview?.counts.capabilities).toBe(overview?.capabilities?.length);
    expect(overview?.counts.provider_ids).toBe(overview?.provider_ids?.length);
  });

  it("resolves an unknown extension to undefined and injects a failure", async () => {
    await expect(fetchExtensionOverview("00000000-0000-4000-8000-000000000000")).resolves.toBeUndefined();

    setMockFailure("extensionOverview");
    await expect(fetchExtensionOverview(firstId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API project overview (C201 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives a populated snapshot with identity, counts and recent lists", async () => {
    const overview = await fetchProjectOverview(filmId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.project_id).toBe(filmId);
    expect(overview?.project_name).toBeTruthy();
    expect(["active", "archived"]).toContain(overview?.lifecycle);
    expect(overview?.counts.assets).toBeGreaterThan(0);
    expect(overview?.counts.jobs).toBeGreaterThan(0);
    expect(overview?.counts.assets).toBe(
      ASSETS.filter((a) => a.project_id === filmId && a.status !== "deleted").length,
    );
    // Newest-first by (created_at, id).
    for (const list of [overview?.recent_jobs ?? [], overview?.recent_assets ?? []]) {
      const keys = list.map((item) => `${item.created_at}|${item.id}`);
      expect(keys).toEqual([...keys].sort().reverse());
    }
    expect((overview?.recent_jobs ?? []).every((item) => item.project_id === filmId)).toBe(true);
    expect((overview?.recent_assets ?? []).every((item) => item.project_id === filmId)).toBe(true);
  });

  it("zero-fills an unseeded project and bounds the recent lists", async () => {
    const empty = await fetchProjectOverview(emptyId);
    // "Blank Slate" has no assets/jobs but does seed a conversation; assert the
    // counts against the authoritative seeds rather than hard-coding zeros.
    expect(empty?.counts).toEqual({
      assets: 0,
      conversations: CONVERSATIONS.filter((c) => c.project_id === emptyId).length,
      jobs: 0,
      comments: COMMENTS.filter((c) => c.project_id === emptyId).length,
      publishes: 0,
      versions: 0,
      collaborators: new Set(
        PRESENCE.filter((p) => p.project_id === emptyId).map((p) => p.user_id),
      ).size,
    });
    expect(empty?.recent_jobs).toEqual([]);
    expect(empty?.recent_assets).toEqual([]);

    const whole = await fetchProjectOverview(filmId);
    const limited = await fetchProjectOverview(filmId, { recentLimit: 1 });
    expect(limited?.counts).toEqual(whole?.counts);
    expect(limited?.recent_jobs).toHaveLength(1);
    expect(limited?.recent_assets).toHaveLength(1);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchProjectOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchProjectOverview(filmId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchProjectOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();

    setMockFailure("projectOverview");
    await expect(fetchProjectOverview(filmId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API job retry statistics (C105 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives the authoritative snapshot from the retry ledger seeds", async () => {
    const stats = await fetchRetryStats();
    const jobIds = new Set(JOBS.map((job) => job.id));
    const attributed = JOB_RETRIES.filter((entry) => jobIds.has(entry.job_id));

    expect(stats.total_retries).toBe(attributed.length);
    expect(stats.total_jobs).toBe(new Set(attributed.map((entry) => entry.job_id)).size);
    expect(stats.by_status?.map((bucket) => bucket.status)).toEqual([
      "queued",
      "running",
      "succeeded",
      "failed",
      "canceled",
    ]);
    expect(stats.by_status?.reduce((sum, bucket) => sum + bucket.jobs, 0)).toBe(stats.total_jobs);
    expect(stats.by_project?.reduce((sum, entry) => sum + entry.retries, 0)).toBe(
      stats.total_retries,
    );
    expect(stats.newest_retry_at).toBeTruthy();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes retries to one project (skipping orphans) and zero-fills an unseeded project", async () => {
    const jobProjects = new Map(JOBS.map((job) => [job.id, job.project_id]));
    const filmRetries = JOB_RETRIES.filter(
      (entry) => jobProjects.get(entry.job_id) === filmId,
    ).length;

    const scoped = await fetchRetryStats({ projectId: filmId });
    expect(scoped.total_retries).toBe(filmRetries);
    expect(scoped.total_jobs).toBeGreaterThan(0);
    expect(scoped.by_project?.every((entry) => entry.project_id === filmId)).toBe(true);

    const empty = await fetchRetryStats({ projectId: emptyId });
    expect(empty.total_retries).toBe(0);
    expect(empty.total_jobs).toBe(0);
    expect(empty.by_status?.every((bucket) => bucket.jobs === 0)).toBe(true);
    expect(empty.by_project).toEqual([]);
    expect(empty.newest_retry_at).toBeNull();
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchRetryStats({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchRetryStats({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("retryStats");
    await expect(fetchRetryStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API collaboration feed (C197 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives a newest-first feed of presence and comment signals with joined project names", async () => {
    const feed = await fetchCollaborationFeed();
    expect(feed.generated_at).toBe(REFERENCE_NOW);
    expect(feed.total).toBe(PRESENCE.length + COMMENTS.length);
    expect((feed.items ?? []).map((item) => item.signal).sort()).toEqual(
      [...Array(PRESENCE.length).fill("presence"), ...Array(COMMENTS.length).fill("comment")].sort(),
    );
    for (const item of feed.items ?? []) {
      expect(item.project_name).toBeTruthy();
      expect(item.occurred_at).toBeTruthy();
      if (item.signal === "presence") {
        expect(item.state).toBeTruthy();
        expect(item.body).toBeNull();
        expect(item.asset_id).toBeNull();
      } else {
        expect(item.state).toBeNull();
        expect(item.body).toBeTruthy();
      }
    }
    // Newest-first by (occurred_at, signal_id, signal, project_id).
    const keys = (feed.items ?? []).map(
      (item) => `${item.occurred_at}|${item.signal_id}|${item.signal}|${item.project_id}`,
    );
    expect(keys).toEqual([...keys].sort().reverse());
  });

  it("filters to one signal kind", async () => {
    const presence = await fetchCollaborationFeed({ signal: "presence" });
    expect(presence.total).toBe(PRESENCE.length);
    expect(presence.items?.every((item) => item.signal === "presence")).toBe(true);

    const comments = await fetchCollaborationFeed({ signal: "comment" });
    expect(comments.total).toBe(COMMENTS.length);
    expect(comments.items?.every((item) => item.signal === "comment")).toBe(true);
  });

  it("scopes to one project, zero-fills an unseeded project and bounds the page", async () => {
    const scoped = await fetchCollaborationFeed({ projectId: filmId });
    expect(scoped.total).toBeGreaterThan(0);
    expect(scoped.items?.every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchCollaborationFeed({ projectId: emptyId });
    expect(empty).toEqual({ items: [], total: 0, generated_at: REFERENCE_NOW });

    const whole = await fetchCollaborationFeed();
    const limited = await fetchCollaborationFeed({ limit: 1 });
    expect(limited.total).toBe(whole.total);
    expect(limited.items ?? []).toHaveLength(1);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchCollaborationFeed({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchCollaborationFeed({ signal: "bogus" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchCollaborationFeed({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchCollaborationFeed({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("collaborationFeed");
    await expect(fetchCollaborationFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API collaboration calendar (C454 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives newest-first UTC days with zero-filled kind breakdowns from the signal seeds", async () => {
    const calendar = await fetchCollaborationCalendar();
    expect(calendar.total_signals).toBe(PRESENCE.length + COMMENTS.length);
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.by_kind?.map((entry) => entry.kind)).toEqual(["presence", "comment"]);
    expect(calendar.by_kind?.reduce((sum, entry) => sum + entry.count, 0)).toBe(
      calendar.total_signals,
    );
    expect(calendar.total).toBe(calendar.days?.length);
    expect(calendar.days?.every((day) => /^\d{4}-\d{2}-\d{2}$/.test(day.date))).toBe(true);
    expect(calendar.days?.every((day) => day.by_kind?.length === 2)).toBe(true);
    expect(
      calendar.days?.every(
        (day) => day.by_kind?.reduce((sum, entry) => sum + entry.count, 0) === day.count,
      ),
    ).toBe(true);
    expect(calendar.newest_signal_at).toBeTruthy();
  });

  it("filters to one signal and scopes to a project, zero-filling an unseeded project", async () => {
    const presence = await fetchCollaborationCalendar({ signal: "presence" });
    expect(presence.total_signals).toBe(PRESENCE.length);
    expect(presence.by_kind).toEqual([
      { kind: "presence", count: PRESENCE.length },
      { kind: "comment", count: 0 },
    ]);

    const scoped = await fetchCollaborationCalendar({ projectId: filmId });
    expect(scoped.total_signals).toBeGreaterThan(0);
    expect(scoped.days?.every((day) => day.by_kind?.every((entry) => entry.count >= 0))).toBe(true);

    const empty = await fetchCollaborationCalendar({ projectId: emptyId });
    expect(empty).toMatchObject({
      days: [],
      total: 0,
      total_signals: 0,
      newest_signal_at: null,
    });
    expect(empty.by_kind?.every((entry) => entry.count === 0)).toBe(true);
  });

  it("bounds the active-day page without changing whole-scope totals", async () => {
    const whole = await fetchCollaborationCalendar();
    const limited = await fetchCollaborationCalendar({ limit: 1 });
    expect(limited.days?.length).toBe(1);
    expect(limited.total).toBe(whole.total);
    expect(limited.total_signals).toBe(whole.total_signals);
    expect(limited.newest_signal_at).toBe(whole.newest_signal_at);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchCollaborationCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchCollaborationCalendar({ signal: "bogus" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchCollaborationCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchCollaborationCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchCollaborationCalendar({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("collaborationCalendar");
    await expect(fetchCollaborationCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API collaboration overview (C294 follow-up)", () => {
  const film = PROJECTS.find((project) => project.name.startsWith("Moonshot"));
  const filmId = film?.id ?? "";
  const seededPresence = PRESENCE.find((entry) => entry.project_id === filmId);
  const signalKey = buildCollaborationSignalKey(
    "presence",
    filmId,
    seededPresence?.user_id ?? "",
  );

  it("derives a populated single-signal snapshot with joined project and scoped counts", async () => {
    const overview = await fetchCollaborationOverview(signalKey);
    expect(overview).toBeDefined();
    expect(overview).toMatchObject({
      signal: "presence",
      signal_id: seededPresence?.user_id,
      project_id: filmId,
      project_name: film?.name,
      generated_at: REFERENCE_NOW,
    });
    const projectSignals =
      PRESENCE.filter((entry) => entry.project_id === filmId).length +
      COMMENTS.filter((entry) => entry.project_id === filmId).length;
    expect(overview?.counts).toMatchObject({
      project_signals: projectSignals,
      project_presence: PRESENCE.filter((entry) => entry.project_id === filmId).length,
      project_comments: COMMENTS.filter((entry) => entry.project_id === filmId).length,
      workspace_signals: PRESENCE.length + COMMENTS.length,
    });
    expect(overview?.counts?.by_state?.reduce((sum, entry) => sum + entry.count, 0)).toBe(
      PRESENCE.filter((entry) => entry.project_id === filmId).length,
    );
    expect((overview?.recent_signals ?? []).every((item) => item.project_id === filmId)).toBe(true);
  });

  it("bounds the sibling page without bounding the counts and normalizes a missing key", async () => {
    const full = await fetchCollaborationOverview(signalKey);
    const limited = await fetchCollaborationOverview(signalKey, { recentLimit: 1 });
    expect(limited?.recent_signals).toHaveLength(1);
    expect(limited?.counts).toEqual(full?.counts);

    const missingKey = buildCollaborationSignalKey(
      "presence",
      filmId,
      "00000000-0000-4000-8000-000000000000",
    );
    await expect(fetchCollaborationOverview(missingKey)).resolves.toBeUndefined();
  });

  it("mirrors router validation and the injectable failure domain", async () => {
    await expect(fetchCollaborationOverview("not-a-key")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchCollaborationOverview(signalKey, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("collaborationOverview");
    await expect(fetchCollaborationOverview(signalKey)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API job retry feed (C193 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives a newest-first retry feed with joined project names and whole-scope totals", async () => {
    const feed = await fetchRetryFeed();
    const jobById = new Map(JOBS.map((job) => [job.id, job]));
    const attributed = JOB_RETRIES.filter((entry) => jobById.has(entry.job_id));
    const expectedJobs = new Set(attributed.map((entry) => entry.job_id));

    expect(feed.generated_at).toBe(REFERENCE_NOW);
    expect(feed.total).toBe(expectedJobs.size);
    expect((feed.items ?? []).map((item) => item.job_id).length).toBeLessThanOrEqual(feed.total);
    for (const item of feed.items ?? []) {
      const job = jobById.get(item.job_id)!;
      expect(item.project_id).toBe(job.project_id);
      expect(item.operation_id).toBe(job.operation_id);
      expect(item.retries).toBeGreaterThan(0);
      expect(item.project_name).toBeTruthy();
      expect(item.retried_at).toBeTruthy();
    }
    // Newest-first by (retried_at, job_id).
    const keys = (feed.items ?? []).map((item) => `${item.retried_at}|${item.job_id}`);
    expect(keys).toEqual([...keys].sort().reverse());
  });

  it("counts duplicate ledger entries as retries for one job", async () => {
    const feed = await fetchRetryFeed();
    const twice = JOB_RETRIES.filter(
      (entry) => entry.job_id === "0b5c1e2a-3000-4000-8000-000000000016",
    ).length;
    const item = feed.items?.find(
      (row) => row.job_id === "0b5c1e2a-3000-4000-8000-000000000016",
    );
    expect(twice).toBeGreaterThan(1);
    expect(item?.retries).toBe(twice);
  });

  it("scopes to one project, zero-fills an unseeded project and bounds the page", async () => {
    const scoped = await fetchRetryFeed({ projectId: filmId });
    expect(scoped.total).toBeGreaterThan(0);
    expect(scoped.items?.every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchRetryFeed({ projectId: emptyId });
    expect(empty).toEqual({ items: [], total: 0, generated_at: REFERENCE_NOW });

    const whole = await fetchRetryFeed();
    const limited = await fetchRetryFeed({ limit: 1 });
    expect(limited.total).toBe(whole.total);
    expect(limited.items ?? []).toHaveLength(1);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchRetryFeed({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchRetryFeed({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchRetryFeed({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("retryFeed");
    await expect(fetchRetryFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API job retry calendar (C426 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives newest-first UTC days whose totals agree with the retry ledger seeds", async () => {
    const calendar = await fetchRetryCalendar();
    const jobsById = new Map(JOBS.map((job) => [job.id, job]));
    const attributed = JOB_RETRIES.filter((entry) => jobsById.has(entry.job_id));

    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.total_retries).toBe(attributed.length);
    expect(calendar.total_jobs).toBe(new Set(attributed.map((entry) => entry.job_id)).size);
    expect(calendar.total).toBe((calendar.days ?? []).length);
    expect(calendar.by_status?.map((bucket) => bucket.status)).toEqual([
      "queued",
      "running",
      "succeeded",
      "failed",
      "canceled",
    ]);
    expect(calendar.by_status?.reduce((sum, bucket) => sum + bucket.jobs, 0)).toBe(
      calendar.total_jobs,
    );
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_jobs,
    );
    for (const day of calendar.days ?? []) {
      expect(day.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(day.by_status?.reduce((sum, bucket) => sum + bucket.jobs, 0)).toBe(day.count);
    }
    // ISO dates sort chronologically, so newest-first is descending.
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(calendar.newest_retry_at).toBeTruthy();
  });

  it("scopes to one project, zero-fills an unseeded project and bounds the page", async () => {
    const jobProjects = new Map(JOBS.map((job) => [job.id, job.project_id]));
    const filmRetries = JOB_RETRIES.filter(
      (entry) => jobProjects.get(entry.job_id) === filmId,
    ).length;

    const scoped = await fetchRetryCalendar({ projectId: filmId });
    expect(scoped.total_jobs).toBeGreaterThan(0);
    expect(scoped.total_retries).toBe(filmRetries);

    const empty = await fetchRetryCalendar({ projectId: emptyId });
    expect(empty).toEqual({
      days: [],
      total: 0,
      total_jobs: 0,
      total_retries: 0,
      by_status: [
        { status: "queued", jobs: 0 },
        { status: "running", jobs: 0 },
        { status: "succeeded", jobs: 0 },
        { status: "failed", jobs: 0 },
        { status: "canceled", jobs: 0 },
      ],
      newest_retry_at: null,
      generated_at: REFERENCE_NOW,
    });

    const whole = await fetchRetryCalendar();
    const limited = await fetchRetryCalendar({ limit: 1 });
    expect(limited.days ?? []).toHaveLength(1);
    expect(limited.total).toBe(whole.total);
    expect(limited.total_jobs).toBe(whole.total_jobs);
    expect(limited.total_retries).toBe(whole.total_retries);
  });

  it("mirrors router validation, the unknown-project 404 and the injected failure", async () => {
    await expect(fetchRetryCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchRetryCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchRetryCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchRetryCalendar({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("retryCalendar");
    await expect(fetchRetryCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API retry-domain overview (C552 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchRetryDomainOverview();
    const stats = await fetchRetryStats();
    const feed = await fetchRetryFeed({ limit: 5 });

    expect(overview.counts).toEqual({
      total_retries: stats.total_retries,
      total_jobs: stats.total_jobs,
    });
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_retries).toEqual(feed.items);
    expect((overview.recent_retries ?? []).length).toBeGreaterThan(0);
    expect(overview.newest_retry_at).toBe(stats.newest_retry_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the whole snapshot to one project", async () => {
    const scoped = await fetchRetryDomainOverview({ projectId: filmId });
    expect(scoped.counts.total_jobs).toBeGreaterThan(0);
    expect(scoped.recent_retries?.every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchRetryDomainOverview({ projectId: emptyId });
    expect(empty.counts).toEqual({ total_retries: 0, total_jobs: 0 });
    expect(empty.recent_retries).toEqual([]);
    expect(empty.newest_retry_at).toBeNull();
  });

  it("bounds only the recent page and mirrors validation, 404 and injected failure", async () => {
    const whole = await fetchRetryDomainOverview();
    const limited = await fetchRetryDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_retry_at).toBe(whole.newest_retry_at);
    expect(limited.recent_retries).toEqual(whole.recent_retries?.slice(0, 1));

    await expect(fetchRetryDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const recentLimit of [0, 51]) {
      await expect(fetchRetryDomainOverview({ recentLimit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(fetchRetryDomainOverview({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("retryDomainOverview");
    await expect(fetchRetryDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API search-domain overview (C555 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchSearchDomainOverview();
    const stats = await fetchSearchStats();
    const feed = await fetchSearchFeed({ limit: 5 });

    expect(overview.counts).toEqual({ total_documents: stats.total_documents });
    expect(overview.by_kind).toEqual(stats.by_kind);
    expect(overview.recent_documents).toEqual(feed.items);
    expect((overview.recent_documents ?? []).length).toBeGreaterThan(0);
    expect(overview.newest_document_at).toBe(stats.newest_document_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the whole snapshot to one project", async () => {
    const scoped = await fetchSearchDomainOverview({ projectId: filmId });
    expect(scoped.counts.total_documents).toBeGreaterThan(0);
    expect(scoped.recent_documents?.every((item) => item.project_id === filmId)).toBe(true);

    // The scoped document set always includes the project itself (plus any
    // conversations), mirroring the backend's scoped-project selection — so an
    // asset-less project still yields a non-empty overview. A truly empty scope
    // only occurs for an unknown id, which the fetch layer normalizes to a 404.
    const empty = await fetchSearchDomainOverview({ projectId: emptyId });
    expect(empty.by_kind).toEqual([
      { kind: "project", count: 1 },
      { kind: "asset", count: 0 },
      {
        kind: "conversation",
        count: CONVERSATIONS.filter((conversation) => conversation.project_id === emptyId).length,
      },
    ]);
    expect(empty.counts.total_documents).toBe(
      (empty.by_kind ?? []).reduce((sum, bucket) => sum + bucket.count, 0),
    );
    expect(empty.recent_documents?.every((item) => item.project_id === emptyId)).toBe(true);
    expect(empty.newest_document_at).toBeTruthy();
  });

  it("bounds only the recent page and mirrors validation, 404 and injected failure", async () => {
    const whole = await fetchSearchDomainOverview();
    const limited = await fetchSearchDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_kind).toEqual(whole.by_kind);
    expect(limited.newest_document_at).toBe(whole.newest_document_at);
    expect(limited.recent_documents).toEqual(whole.recent_documents?.slice(0, 1));

    await expect(fetchSearchDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const recentLimit of [0, 51]) {
      await expect(fetchSearchDomainOverview({ recentLimit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(fetchSearchDomainOverview({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("searchDomainOverview");
    await expect(fetchSearchDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API message-domain overview (C560 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const conversationId = CONVERSATIONS.find((c) => c.project_id === filmId)?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchMessageDomainOverview();
    const stats = await fetchMessageStats();
    const feed = await fetchMessageFeed({ limit: 5 });

    expect(overview.counts).toEqual({
      total: stats.total,
      total_conversations: stats.total_conversations,
      total_projects: stats.total_projects,
      total_attachments: stats.total_attachments,
    });
    expect(overview.by_role).toEqual(stats.by_role);
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_conversation).toEqual(stats.by_conversation);
    expect(overview.recent_messages).toEqual(feed.items);
    expect((overview.recent_messages ?? []).length).toBeGreaterThan(0);
    expect(overview.newest_message_at).toBe(stats.newest_message_at);
    expect(overview.average_content_length).toBe(stats.average_content_length);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the whole snapshot to one conversation or project", async () => {
    const byConversation = await fetchMessageDomainOverview({ conversationId });
    expect(byConversation.counts.total).toBeGreaterThan(0);
    expect(byConversation.recent_messages?.every((item) => item.conversation_id === conversationId)).toBe(
      true,
    );

    const byProject = await fetchMessageDomainOverview({ projectId: filmId });
    expect(byProject.counts.total).toBeGreaterThan(0);
    expect(byProject.recent_messages?.every((item) => item.project_id === filmId)).toBe(true);
    expect(byProject.newest_message_at).toBe(
      (await fetchMessageStats({ projectId: filmId })).newest_message_at,
    );
  });

  it("bounds only the recent page and mirrors validation, 404 and injected failure", async () => {
    const whole = await fetchMessageDomainOverview();
    const limited = await fetchMessageDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_role).toEqual(whole.by_role);
    expect(limited.newest_message_at).toBe(whole.newest_message_at);
    expect(limited.average_content_length).toBe(whole.average_content_length);
    expect(limited.recent_messages).toEqual(whole.recent_messages?.slice(0, 1));

    for (const bad of [
      { conversationId: "not-a-uuid" },
      { projectId: "not-a-uuid" },
      { role: "author" as never },
      { recentLimit: 0 },
      { recentLimit: 51 },
    ]) {
      await expect(fetchMessageDomainOverview(bad)).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(fetchMessageDomainOverview({ conversationId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "conversation_not_found",
    });
    await expect(fetchMessageDomainOverview({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "project_not_found",
    });

    setMockFailure("messageDomainOverview");
    await expect(fetchMessageDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API membership-domain overview (C564 follow-up)", () => {
  const orgId = ORGANIZATIONS[0]?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchMembershipDomainOverview();
    const stats = await fetchMembershipStats();
    const feed = await fetchMembershipFeed({ limit: 5 });

    expect(overview.counts).toEqual({
      total_memberships: stats.total_memberships,
      total_organizations: stats.total_organizations,
      total_users: stats.total_users,
      average_memberships_per_user: stats.average_memberships_per_user,
    });
    expect(overview.counts.total_memberships).toBeGreaterThan(0);
    expect(overview.by_role).toEqual(stats.by_role);
    expect(overview.by_organization).toEqual(stats.by_organization);
    expect(overview.recent_memberships).toEqual(feed.items);
    expect((overview.recent_memberships ?? []).length).toBeGreaterThan(0);
    expect(overview.newest_membership_at).toBe(stats.newest_membership_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the whole snapshot to one organization or role", async () => {
    const byOrg = await fetchMembershipDomainOverview({ orgId });
    expect(byOrg.counts.total_memberships).toBeGreaterThan(0);
    expect(byOrg.counts.total_organizations).toBe(1);
    expect(byOrg.recent_memberships?.every((item) => item.org_id === orgId)).toBe(true);

    const byRole = await fetchMembershipDomainOverview({ role: "owner" });
    expect(byRole.counts.total_memberships).toBeGreaterThan(0);
    expect(byRole.recent_memberships?.every((item) => item.role === "owner")).toBe(true);
  });

  it("zero-fills an unknown org, bounds only the recent page and mirrors validation/failure", async () => {
    const empty = await fetchMembershipDomainOverview({ orgId: missingId });
    expect(empty.counts.total_memberships).toBe(0);
    expect(empty.counts.total_organizations).toBe(0);
    expect(empty.recent_memberships).toEqual([]);
    expect(empty.newest_membership_at).toBeNull();

    const whole = await fetchMembershipDomainOverview();
    const limited = await fetchMembershipDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_role).toEqual(whole.by_role);
    expect(limited.by_organization).toEqual(whole.by_organization);
    expect(limited.newest_membership_at).toBe(whole.newest_membership_at);
    expect(limited.recent_memberships).toEqual(whole.recent_memberships?.slice(0, 1));

    for (const bad of [
      { orgId: "not-a-uuid" },
      { role: "superuser" as never },
      { recentLimit: 0 },
      { recentLimit: 51 },
    ]) {
      await expect(fetchMembershipDomainOverview(bad)).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }

    setMockFailure("membershipDomainOverview");
    await expect(fetchMembershipDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API publish feed (C125 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";

  it("derives a newest-first feed with joined project names and whole-scope totals", async () => {
    const feed = await fetchPublishFeed();
    expect(feed.generated_at).toBe(REFERENCE_NOW);
    expect(feed.total).toBeGreaterThan(0);
    expect((feed.items ?? []).length).toBeGreaterThan(0);
    expect((feed.items ?? []).length).toBeLessThanOrEqual(feed.total);

    const dates = (feed.items ?? []).map((item) => item.published_at);
    expect([...dates].sort().reverse()).toEqual(dates);
    for (const item of feed.items ?? []) {
      const project = PROJECTS.find((candidate) => candidate.id === item.project_id);
      expect(item.project_name).toBe(project?.name ?? "Unknown project");
    }
  });

  it("scopes to one project and bounds the page without changing the total", async () => {
    const full = await fetchPublishFeed();
    const paged = await fetchPublishFeed({ limit: 2 });
    expect(paged.total).toBe(full.total);
    expect((paged.items ?? []).length).toBeLessThanOrEqual(2);
    expect((paged.items ?? []).map((item) => item.asset_id)).toEqual(
      (full.items ?? []).slice(0, 2).map((item) => item.asset_id),
    );

    const scoped = await fetchPublishFeed({ projectId: filmId });
    expect((scoped.items ?? []).every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchPublishFeed({ projectId: emptyId });
    expect(empty).toMatchObject({ items: [], total: 0 });
  });

  it("mirrors router validation, 404s unknown projects and surfaces the injected failure", async () => {
    await expect(fetchPublishFeed({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const limit of [0, 201]) {
      await expect(fetchPublishFeed({ limit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(
      fetchPublishFeed({ projectId: "00000000-0000-4000-8000-000000000000" }),
    ).rejects.toMatchObject({ status: 404, code: "not_found" });

    setMockFailure("publishFeed");
    await expect(fetchPublishFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API comment-domain overview (C500 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchCommentDomainOverview();
    const stats = await fetchCommentStats();
    const feed = await fetchCommentFeed({ limit: 5 });

    expect(overview.counts).toEqual({
      total_comments: stats.total_comments,
      total_authors: stats.total_authors,
      total_projects: stats.total_projects,
    });
    expect(overview.by_reference).toEqual(stats.by_reference);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.by_author).toEqual(stats.by_author);
    expect(overview.recent_comments).toEqual(feed.items);
    expect((overview.recent_comments ?? []).length).toBeGreaterThan(0);
    expect(overview.newest_comment_at).toBe(stats.newest_comment_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the whole snapshot to one project", async () => {
    const scoped = await fetchCommentDomainOverview({ projectId: filmId });
    expect(scoped.counts.total_comments).toBeGreaterThan(0);
    expect(scoped.recent_comments?.every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchCommentDomainOverview({ projectId: emptyId });
    expect(empty.counts).toEqual({ total_comments: 0, total_authors: 0, total_projects: 0 });
    expect(empty.recent_comments).toEqual([]);
    expect(empty.newest_comment_at).toBeNull();
  });

  it("bounds only the recent page and mirrors validation, 404 and injected failure", async () => {
    const whole = await fetchCommentDomainOverview();
    const limited = await fetchCommentDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_reference).toEqual(whole.by_reference);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.by_author).toEqual(whole.by_author);
    expect(limited.newest_comment_at).toBe(whole.newest_comment_at);
    expect(limited.recent_comments).toEqual(whole.recent_comments?.slice(0, 1));

    await expect(fetchCommentDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const recentLimit of [0, 51]) {
      await expect(fetchCommentDomainOverview({ recentLimit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(fetchCommentDomainOverview({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("commentDomainOverview");
    await expect(fetchCommentDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API version-domain overview (C496 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchVersionDomainOverview();
    const stats = await fetchVersionStats();
    const feed = await fetchVersionFeed({ limit: 5 });

    expect(overview.counts).toEqual({
      total_versions: stats.total_versions,
      total_assets: stats.total_assets,
      revisions: stats.revisions,
    });
    expect(overview.by_version).toEqual(stats.by_version);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_versions).toEqual(feed.items);
    expect((overview.recent_versions ?? []).length).toBeGreaterThan(0);
    expect(overview.newest_version_at).toBe(stats.newest_version_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the whole snapshot to one project", async () => {
    const scoped = await fetchVersionDomainOverview({ projectId: filmId });
    expect(scoped.counts.total_versions).toBeGreaterThan(0);
    expect(scoped.recent_versions?.every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchVersionDomainOverview({ projectId: emptyId });
    expect(empty.counts).toEqual({ total_versions: 0, total_assets: 0, revisions: 0 });
    expect(empty.recent_versions).toEqual([]);
    expect(empty.newest_version_at).toBeNull();
  });

  it("bounds only the recent page and mirrors validation, 404 and injected failure", async () => {
    const whole = await fetchVersionDomainOverview();
    const limited = await fetchVersionDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_version).toEqual(whole.by_version);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_version_at).toBe(whole.newest_version_at);
    expect(limited.recent_versions).toEqual(whole.recent_versions?.slice(0, 1));

    await expect(fetchVersionDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const recentLimit of [0, 51]) {
      await expect(fetchVersionDomainOverview({ recentLimit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(fetchVersionDomainOverview({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("versionDomainOverview");
    await expect(fetchVersionDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API publish-domain overview (C492 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchPublishDomainOverview();
    const stats = await fetchPublishStats();
    const feed = await fetchPublishFeed({ limit: 5 });

    expect(overview.counts).toEqual({
      total_published: stats.total_published,
      total_bytes: stats.total_bytes,
    });
    expect(overview.by_version).toEqual(stats.by_version);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_publishes).toEqual(feed.items);
    expect((overview.recent_publishes ?? []).length).toBeGreaterThan(0);
    expect(overview.newest_published_at).toBe(stats.newest_published_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the whole snapshot to one project", async () => {
    const scoped = await fetchPublishDomainOverview({ projectId: filmId });
    expect(scoped.counts.total_published).toBeGreaterThan(0);
    expect(scoped.recent_publishes?.every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchPublishDomainOverview({ projectId: emptyId });
    expect(empty.counts).toEqual({ total_published: 0, total_bytes: 0 });
    expect(empty.recent_publishes).toEqual([]);
    expect(empty.newest_published_at).toBeNull();
  });

  it("bounds only the recent page and mirrors validation, 404 and injected failure", async () => {
    const whole = await fetchPublishDomainOverview();
    const limited = await fetchPublishDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_version).toEqual(whole.by_version);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_published_at).toBe(whole.newest_published_at);
    expect(limited.recent_publishes).toEqual(whole.recent_publishes?.slice(0, 1));

    await expect(fetchPublishDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const recentLimit of [0, 51]) {
      await expect(fetchPublishDomainOverview({ recentLimit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(fetchPublishDomainOverview({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("publishDomainOverview");
    await expect(fetchPublishDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API retry overview (C286 follow-up)", () => {
  const retriedJobId = JOB_RETRIES.find((entry) => entry.job_id.length > 0)?.job_id ?? "";

  it("derives a populated snapshot from the retry ledger/job/project seeds", async () => {
    const overview = await fetchRetryOverview(retriedJobId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.job_id).toBe(retriedJobId);
    expect(overview?.project_name).toBeTruthy();
    expect(overview?.retries).toBeGreaterThanOrEqual(1);
    expect(overview?.counts.total_retries).toBeGreaterThanOrEqual(overview?.retries ?? 0);
    expect(overview?.counts.project_jobs).toBeGreaterThanOrEqual(1);
    expect(overview?.recent_siblings?.length).toBeGreaterThanOrEqual(1);
  });

  it("bounds the sibling page by recentLimit without bounding the counts", async () => {
    const full = await fetchRetryOverview(retriedJobId);
    const limited = await fetchRetryOverview(retriedJobId, { recentLimit: 1 });
    expect(limited?.counts).toEqual(full?.counts);
    expect(limited?.recent_siblings).toHaveLength(1);
  });

  it("mirrors router validation and resolves both 404s to undefined", async () => {
    await expect(fetchRetryOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchRetryOverview(retriedJobId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchRetryOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
    const neverRetried = JOBS.find(
      (job) => !JOB_RETRIES.some((entry) => entry.job_id === job.id),
    );
    if (neverRetried) {
      await expect(fetchRetryOverview(neverRetried.id)).resolves.toBeUndefined();
    }
  });

  it("injects a failure for the retryOverview domain", async () => {
    setMockFailure("retryOverview");
    await expect(fetchRetryOverview(retriedJobId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API publish overview (C278 follow-up)", () => {
  const published =
    ASSETS.find((asset) => asset.metadata?.["publish_receipt"] !== undefined) ?? ASSETS[0];
  const assetId = published?.id ?? "";

  it("derives a populated snapshot from the asset/project seeds", async () => {
    const overview = await fetchPublishOverview(assetId);
    expect(overview).toBeDefined();
    expect(overview?.generated_at).toBe(REFERENCE_NOW);
    expect(overview?.asset_id).toBe(assetId);
    expect(overview?.project_name).toBeTruthy();
    expect(overview?.counts.project_published).toBeGreaterThanOrEqual(1);
    expect(overview?.counts.total_published).toBeGreaterThanOrEqual(
      overview?.counts.project_published ?? 0,
    );
    expect(overview?.recent_siblings?.length).toBeGreaterThanOrEqual(1);
  });

  it("bounds the sibling page by recentLimit without bounding the counts", async () => {
    const full = await fetchPublishOverview(assetId);
    const limited = await fetchPublishOverview(assetId, { recentLimit: 1 });
    expect(limited?.counts).toEqual(full?.counts);
    expect(limited?.recent_siblings).toHaveLength(1);
  });

  it("mirrors router validation and resolves unknown/unpublished assets to undefined", async () => {
    await expect(fetchPublishOverview("not-a-uuid")).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchPublishOverview(assetId, { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchPublishOverview("00000000-0000-4000-8000-000000000000"),
    ).resolves.toBeUndefined();
    const unpublished = ASSETS.find((asset) => asset.metadata?.["publish_receipt"] === undefined);
    if (unpublished) {
      await expect(fetchPublishOverview(unpublished.id)).resolves.toBeUndefined();
    }
  });

  it("injects a failure for the publishOverview domain", async () => {
    setMockFailure("publishOverview");
    await expect(fetchPublishOverview(assetId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("fetchTagOverview (C282)", () => {
  it("derives a seed-backed snapshot with whole-scope counts and a bounded page", async () => {
    const full = await fetchTagOverview("lora");
    expect(full).toMatchObject({
      tag: "lora",
      project_id: null,
      project_name: null,
      counts: { tagged_assets: 4, tagged_projects: 2, scope_assets: expect.any(Number) },
    });
    const limited = await fetchTagOverview("lora", { recentLimit: 1 });
    expect(limited?.recent_assets).toHaveLength(1);
    expect(limited?.counts).toEqual(full?.counts);
  });

  it("scopes by project, joining its name", async () => {
    const projectId = PROJECTS.find((p) => p.name.startsWith("Moonshot"))?.id ?? "";
    const overview = await fetchTagOverview("lora", { projectId });
    expect(overview?.project_id).toBe(projectId);
    expect(overview?.project_name).toBe(PROJECTS.find((p) => p.id === projectId)?.name);
    expect(overview?.counts.tagged_assets).toBe(3);
  });

  it("mirrors router validation and resolves both 404s to undefined", async () => {
    await expect(fetchTagOverview("lora", { projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchTagOverview("lora", { recentLimit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchTagOverview("no-such-tag-seed")).resolves.toBeUndefined();
    await expect(
      fetchTagOverview("lora", { projectId: "00000000-0000-4000-8000-000000000000" }),
    ).resolves.toBeUndefined();
  });

  it("injects a failure for the tagOverview domain", async () => {
    setMockFailure("tagOverview");
    await expect(fetchTagOverview("lora")).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("fetchProviderDomainOverview (C517 follow-up)", () => {
  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchProviderDomainOverview();
    const stats = await fetchProviderStats();
    const feed = await fetchProviderFeed();

    expect(overview.counts).toEqual({
      total_providers: stats.total,
      available: stats.available,
      degraded: stats.degraded,
      unavailable: stats.unavailable,
      total_capabilities: stats.total_capabilities,
      unique_operations: stats.unique_operations,
    });
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_location).toEqual(stats.by_location);
    expect(overview.by_operation).toEqual(stats.by_operation);
    expect(overview.providers).toEqual(feed.items);
    expect(overview.counts.total_providers).toBeGreaterThan(0);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("narrows the whole snapshot by both filters and bounds only the provider page", async () => {
    const scoped = await fetchProviderDomainOverview({ location: "cloud", status: "degraded" });
    expect(scoped.counts.total_providers).toBe(1);
    expect(scoped.counts.degraded).toBe(1);
    expect(scoped.counts.available).toBe(0);
    expect(scoped.providers).toHaveLength(1);

    const whole = await fetchProviderDomainOverview();
    const limited = await fetchProviderDomainOverview({ limit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.by_location).toEqual(whole.by_location);
    expect(limited.by_operation).toEqual(whole.by_operation);
    expect(limited.providers).toEqual(whole.providers?.slice(0, 1));

    const empty = await fetchProviderDomainOverview({ location: "local", status: "degraded" });
    expect(empty.counts.total_providers).toBe(0);
    expect(empty.providers).toEqual([]);
  });

  it("mirrors router validation and the injectable failure domain", async () => {
    await expect(fetchProviderDomainOverview({ location: "moon" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchProviderDomainOverview({ status: "busy" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const limit of [0, 51]) {
      await expect(fetchProviderDomainOverview({ limit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }

    setMockFailure("providerDomainOverview");
    await expect(fetchProviderDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("fetchExtensionDomainOverview (C521 follow-up)", () => {
  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchExtensionDomainOverview();
    const stats = await fetchExtensionStats();
    const feed = await fetchExtensionFeed();

    expect(overview.counts).toEqual({
      total_registered: stats.total_registered,
      total_installed: stats.total_installed,
      enabled: stats.enabled,
      signed: stats.signed,
      verified: stats.verified,
      total_permissions: stats.total_permissions,
      unique_permissions: stats.unique_permissions,
      total_capabilities: stats.total_capabilities,
    });
    expect(overview.by_type).toEqual(stats.by_type);
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_permission).toEqual(stats.by_permission);
    expect(overview.extensions).toEqual(feed.items);
    expect(overview.counts.total_registered).toBeGreaterThan(0);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("narrows the whole snapshot by both filters and bounds only the extension page", async () => {
    const scoped = await fetchExtensionDomainOverview({ type: "ui", status: "enabled" });
    const scopedStats = await fetchExtensionStats({ type: "ui", status: "enabled" });
    expect(scoped.counts.total_registered).toBe(scopedStats.total_registered);
    expect(scoped.counts.total_installed).toBe(scopedStats.total_installed);
    expect(scoped.extensions).toEqual(
      (await fetchExtensionFeed({ type: "ui", status: "enabled" })).items,
    );

    const whole = await fetchExtensionDomainOverview();
    const limited = await fetchExtensionDomainOverview({ limit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_type).toEqual(whole.by_type);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.by_permission).toEqual(whole.by_permission);
    expect(limited.extensions).toEqual(whole.extensions?.slice(0, 1));

    const empty = await fetchExtensionDomainOverview({
      type: "runtime",
      status: "update_available",
    });
    expect(empty.counts.total_registered).toBe(0);
    expect(empty.counts.total_installed).toBe(0);
    expect(empty.extensions).toEqual([]);
  });

  it("mirrors router validation and the injectable failure domain", async () => {
    await expect(fetchExtensionDomainOverview({ type: "mystery" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchExtensionDomainOverview({ status: "bogus" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const limit of [0, 201]) {
      await expect(fetchExtensionDomainOverview({ limit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }

    setMockFailure("extensionDomainOverview");
    await expect(fetchExtensionDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("fetchActivityDomainOverview (C513 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchActivityDomainOverview();
    expect(overview.counts.total_events).toBeGreaterThan(0);
    expect(overview.recent_events?.length).toBeGreaterThan(0);
    expect(overview.newest_event_at).not.toBeNull();
    expect(overview.generated_at).toBe(REFERENCE_NOW);
    expect(overview.by_kind?.length).toBeGreaterThan(0);
    expect(overview.by_project?.length).toBeGreaterThan(0);
  });

  it("scopes the whole snapshot to one project and bounds only the recent page", async () => {
    const scoped = await fetchActivityDomainOverview({ projectId: filmId });
    expect(scoped.counts.total_events).toBeGreaterThan(0);
    expect(scoped.by_project?.every((row) => row.project_id === filmId)).toBe(true);
    expect(scoped.recent_events?.every((event) => event.project_id === filmId)).toBe(true);

    const whole = await fetchActivityDomainOverview();
    const limited = await fetchActivityDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_kind).toEqual(whole.by_kind);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_event_at).toBe(whole.newest_event_at);
    expect(limited.recent_events).toEqual(whole.recent_events?.slice(0, 1));

    const empty = await fetchActivityDomainOverview({ projectId: emptyId });
    expect(empty.counts).toEqual({ total_events: 0, total_participants: 0 });
    expect(empty.recent_events).toEqual([]);
    expect(empty.newest_event_at).toBeNull();
  });

  it("mirrors validation, unknown-project 404 and injected failure", async () => {
    await expect(fetchActivityDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const recentLimit of [0, 51]) {
      await expect(fetchActivityDomainOverview({ recentLimit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(fetchActivityDomainOverview({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("activityDomainOverview");
    await expect(fetchActivityDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("fetchTagDomainOverview (C509 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchTagDomainOverview();
    expect(overview.counts.total_tags).toBeGreaterThan(0);
    expect(overview.recent_tags?.length).toBeGreaterThan(0);
    expect(overview.most_used_tag).not.toBeNull();
    expect(overview.newest_tag_at).not.toBeNull();
    expect(overview.generated_at).toBe(REFERENCE_NOW);
    expect(overview.by_project?.length).toBeGreaterThan(0);
  });

  it("scopes the whole snapshot to one project and bounds only the recent page", async () => {
    const scoped = await fetchTagDomainOverview({ projectId: filmId });
    expect(scoped.counts.total_tags).toBeGreaterThan(0);
    expect(scoped.by_project?.every((row) => row.project_id === filmId)).toBe(true);

    const whole = await fetchTagDomainOverview();
    const limited = await fetchTagDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.most_used_tag).toBe(whole.most_used_tag);
    expect(limited.newest_tag_at).toBe(whole.newest_tag_at);
    expect(limited.recent_tags).toEqual(whole.recent_tags?.slice(0, 1));

    const empty = await fetchTagDomainOverview({ projectId: emptyId });
    expect(empty.counts).toEqual({
      total_tags: 0,
      tagged_assets: 0,
      total_assignments: 0,
      most_used_count: 0,
    });
    expect(empty.recent_tags).toEqual([]);
    expect(empty.newest_tag_at).toBeNull();
  });

  it("mirrors validation, unknown-project 404 and injected failure", async () => {
    await expect(fetchTagDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const recentLimit of [0, 51]) {
      await expect(fetchTagDomainOverview({ recentLimit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(fetchTagDomainOverview({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("tagDomainOverview");
    await expect(fetchTagDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API user stats (C337 follow-up)", () => {
  const orgId = ORGANIZATIONS.find((org) => org.name.startsWith("Studio Northlight"))?.id ?? "";

  it("derives seed-backed zero-filled metrics with a generated-at stamp", async () => {
    const stats = await fetchUserStats();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
    expect(stats.total_users).toBe(USERS.length);
    expect(stats.with_avatar).toBeGreaterThan(0);
    expect(stats.total_memberships).toBe(ORGANIZATION_MEMBERS.length);
    expect(stats.by_role?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(
      stats.total_memberships,
    );
    expect(stats.by_organization?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(
      stats.total_memberships,
    );
    expect(stats.average_memberships_per_user).toBeGreaterThan(0);
    expect(stats.newest_user_at).toBeTruthy();
  });

  it("narrows only memberships by org and zero-fills an unknown-but-valid org", async () => {
    const scoped = await fetchUserStats({ orgId });
    expect(scoped.total_users).toBe(USERS.length);
    expect(scoped.total_memberships).toBe(
      ORGANIZATION_MEMBERS.filter((member) => member.org_id === orgId).length,
    );
    const unknown = await fetchUserStats({ orgId: "00000000-0000-4000-8000-000000000000" });
    expect(unknown).toMatchObject({
      total_users: USERS.length,
      total_memberships: 0,
      by_organization: [],
      average_memberships_per_user: 0,
    });
    expect(unknown.by_role?.every((bucket) => bucket.members === 0)).toBe(true);
  });

  it("mirrors router validation and surfaces the injected failure", async () => {
    await expect(fetchUserStats({ orgId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("userStats");
    await expect(fetchUserStats()).rejects.toMatchObject({ status: 503, code: "mock_failure" });
    clearMockFailures();
    await expect(fetchUserStats()).resolves.toBeDefined();
  });
});

describe("mock API user calendar (C462 follow-up)", () => {
  const orgId = ORGANIZATIONS.find((org) => org.name.startsWith("Studio Northlight"))?.id ?? "";

  it("derives seed-backed newest-first days with zero-filled avatar buckets", async () => {
    const calendar = await fetchUserCalendar();
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.total_users).toBe(USERS.length);
    expect(calendar.total_memberships).toBe(ORGANIZATION_MEMBERS.length);
    expect(calendar.with_avatar).toBeGreaterThan(0);
    expect(calendar.by_avatar?.reduce((sum, bucket) => sum + bucket.users, 0)).toBe(
      calendar.total_users,
    );
    expect(calendar.days?.every((day) => day.by_avatar?.length === 2)).toBe(true);
    expect(
      calendar.days?.every(
        (day) => (day.by_avatar?.reduce((sum, bucket) => sum + bucket.users, 0) ?? 0) === day.count,
      ),
    ).toBe(true);
    expect(calendar.days?.map((day) => day.date)).toEqual(
      [...(calendar.days ?? [])].map((day) => day.date).sort().reverse(),
    );
    expect(calendar.newest_user_at).toBeTruthy();
  });

  it("narrows only memberships by org and bounds the page", async () => {
    const scoped = await fetchUserCalendar({ orgId });
    expect(scoped.total_users).toBe(USERS.length);
    expect(scoped.total_memberships).toBe(
      ORGANIZATION_MEMBERS.filter((member) => member.org_id === orgId).length,
    );
    const limited = await fetchUserCalendar({ limit: 1 });
    expect(limited.days).toHaveLength(1);
    expect(limited.total).toBe((await fetchUserCalendar()).total);
  });

  it("mirrors router validation and surfaces the injected failure", async () => {
    await expect(fetchUserCalendar({ orgId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchUserCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("userCalendar");
    await expect(fetchUserCalendar()).rejects.toMatchObject({ status: 503, code: "mock_failure" });
    clearMockFailures();
    await expect(fetchUserCalendar()).resolves.toBeDefined();
  });
});

describe("mock API membership stats (C361 follow-up)", () => {
  const orgId = ORGANIZATIONS.find((org) => org.name.startsWith("Studio Northlight"))?.id ?? "";

  it("derives seed-backed zero-filled metrics with a generated-at stamp", async () => {
    const stats = await fetchMembershipStats();
    expect(stats.generated_at).toBe(REFERENCE_NOW);
    expect(stats.total_memberships).toBe(ORGANIZATION_MEMBERS.length);
    expect(stats.total_organizations).toBe(ORGANIZATIONS.length);
    expect(stats.by_role?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(
      stats.total_memberships,
    );
    expect(stats.by_organization?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(
      stats.total_memberships,
    );
    expect(stats.average_memberships_per_user).toBeGreaterThan(0);
    expect(stats.newest_membership_at).toBeTruthy();
  });

  it("narrows both breakdowns by org/role and zero-fills an unknown-but-valid org", async () => {
    const scoped = await fetchMembershipStats({ orgId });
    expect(scoped.total_organizations).toBe(1);
    expect(scoped.total_memberships).toBe(
      ORGANIZATION_MEMBERS.filter((member) => member.org_id === orgId).length,
    );
    const filtered = await fetchMembershipStats({ role: "owner" });
    expect(filtered.total_memberships).toBe(
      ORGANIZATION_MEMBERS.filter((member) => member.role === "owner").length,
    );
    const unknown = await fetchMembershipStats({ orgId: "00000000-0000-4000-8000-000000000000" });
    expect(unknown).toMatchObject({
      total_memberships: 0,
      total_organizations: 0,
      total_users: 0,
      by_organization: [],
      average_memberships_per_user: 0,
      newest_membership_at: null,
    });
    expect(unknown.by_role?.every((bucket) => bucket.members === 0)).toBe(true);
  });

  it("mirrors router validation and surfaces the injected failure", async () => {
    await expect(fetchMembershipStats({ orgId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(
      fetchMembershipStats({ role: "root" as never }),
    ).rejects.toMatchObject({ status: 422, code: "validation_error" });

    setMockFailure("membershipStats");
    await expect(fetchMembershipStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchMembershipStats()).resolves.toBeDefined();
  });
});

describe("mock API membership calendar (C439 follow-up)", () => {
  const orgId = ORGANIZATIONS.find((org) => org.name.startsWith("Studio Northlight"))?.id ?? "";

  it("derives a newest-first day page with zero-filled role buckets from the membership feed", async () => {
    const calendar = await fetchMembershipCalendar({ limit: 365 });
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.total_memberships).toBe(ORGANIZATION_MEMBERS.length);
    expect(calendar.total).toBe((calendar.days ?? []).length);
    expect(calendar.by_role?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(
      calendar.total_memberships,
    );
    for (const day of calendar.days ?? []) {
      expect(day.by_role ?? []).toHaveLength(4);
      expect((day.by_role ?? []).reduce((sum, bucket) => sum + bucket.members, 0)).toBe(day.count);
    }
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it("narrows by org/role/limit and zero-fills an unknown-but-valid org", async () => {
    const scoped = await fetchMembershipCalendar({ orgId, limit: 365 });
    expect(scoped.total_memberships).toBe(
      ORGANIZATION_MEMBERS.filter((member) => member.org_id === orgId).length,
    );
    const filtered = await fetchMembershipCalendar({ role: "owner", limit: 365 });
    expect(filtered.total_memberships).toBe(
      ORGANIZATION_MEMBERS.filter((member) => member.role === "owner").length,
    );
    const limited = await fetchMembershipCalendar({ limit: 1 });
    expect(limited.days).toHaveLength(1);
    expect(limited.total).toBeGreaterThanOrEqual(1);

    const unknown = await fetchMembershipCalendar({
      orgId: "00000000-0000-4000-8000-000000000000",
    });
    expect(unknown).toMatchObject({
      days: [],
      total: 0,
      total_memberships: 0,
      newest_membership_at: null,
      generated_at: REFERENCE_NOW,
    });
    expect(unknown.by_role?.every((bucket) => bucket.members === 0)).toBe(true);
  });

  it("mirrors router validation and surfaces the injected failure", async () => {
    await expect(fetchMembershipCalendar({ orgId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchMembershipCalendar({ role: "root" as never })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchMembershipCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("membershipCalendar");
    await expect(fetchMembershipCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchMembershipCalendar()).resolves.toBeDefined();
  });
});

describe("mock API comment calendar (C402 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a newest-first day page with zero-filled per-reference buckets", async () => {
    const calendar = await fetchCommentCalendar({ limit: 365 });
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.by_reference?.map((bucket) => bucket.reference)).toEqual(COMMENT_REFERENCES);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_comments,
    );
    expect((calendar.by_reference ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_comments,
    );
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const day of calendar.days ?? []) {
      expect(day.by_reference?.map((bucket) => bucket.reference)).toEqual(COMMENT_REFERENCES);
      expect((day.by_reference ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
        day.count,
      );
    }
    expect(calendar.newest_comment_at).not.toBeNull();
  });

  it("bounds only the page, scopes by project and zero-fills a quiet project", async () => {
    const scoped = await fetchCommentCalendar({ projectId: filmId });
    expect((scoped.days ?? []).length).toBeLessThanOrEqual(scoped.total);
    expect(scoped.total_comments).toBeGreaterThan(0);

    const quiet = await fetchCommentCalendar({ projectId: emptyId });
    expect(quiet.days).toEqual([]);
    expect(quiet.total).toBe(0);
    expect(quiet.total_comments).toBe(0);
    expect(quiet.by_reference?.map((bucket) => bucket.count)).toEqual(
      COMMENT_REFERENCES.map(() => 0),
    );
    expect(quiet.newest_comment_at).toBeNull();

    const full = await fetchCommentCalendar();
    const limited = await fetchCommentCalendar({ limit: 1 });
    expect(limited.days).toEqual(full.days?.slice(0, 1));
    expect(limited.total).toBe(full.total);
    expect(limited.total_comments).toBe(full.total_comments);
    expect(limited.by_reference).toEqual(full.by_reference);
  });

  it("mirrors router validation, unknown-project 404 and the injected failure", async () => {
    await expect(fetchCommentCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(fetchCommentCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchCommentCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchCommentCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("commentCalendar");
    await expect(fetchCommentCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchCommentCalendar()).resolves.toBeDefined();
  });
});

describe("mock API upload-domain overview (C504 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a populated snapshot that agrees with the stats and feed views", async () => {
    const overview = await fetchUploadDomainOverview();
    const stats = await fetchUploadStats();
    const feed = await fetchUploadFeed({ limit: 5 });

    expect(overview.counts).toEqual({
      total_tickets: stats.total_tickets,
      pending: stats.pending,
      completed: stats.completed,
      bytes_uploaded: stats.bytes_uploaded,
    });
    expect(overview.by_status).toEqual(stats.by_status);
    expect(overview.by_project).toEqual(stats.by_project);
    expect(overview.recent_uploads).toEqual(feed.items);
    expect((overview.recent_uploads ?? []).length).toBeGreaterThan(0);
    expect(overview.newest_upload_at).toBe(stats.newest_upload_at);
    expect(overview.generated_at).toBe(REFERENCE_NOW);
  });

  it("scopes the whole snapshot to one project", async () => {
    const scoped = await fetchUploadDomainOverview({ projectId: filmId });
    expect(scoped.counts.total_tickets).toBeGreaterThan(0);
    expect(scoped.recent_uploads?.every((item) => item.project_id === filmId)).toBe(true);

    const empty = await fetchUploadDomainOverview({ projectId: emptyId });
    expect(empty.counts).toEqual({ total_tickets: 0, pending: 0, completed: 0, bytes_uploaded: 0 });
    expect(empty.recent_uploads).toEqual([]);
    expect(empty.newest_upload_at).toBeNull();
  });

  it("bounds only the recent page and mirrors validation, 404 and injected failure", async () => {
    const whole = await fetchUploadDomainOverview();
    const limited = await fetchUploadDomainOverview({ recentLimit: 1 });
    expect(limited.counts).toEqual(whole.counts);
    expect(limited.by_status).toEqual(whole.by_status);
    expect(limited.by_project).toEqual(whole.by_project);
    expect(limited.newest_upload_at).toBe(whole.newest_upload_at);
    expect(limited.recent_uploads).toEqual(whole.recent_uploads?.slice(0, 1));

    await expect(fetchUploadDomainOverview({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    for (const recentLimit of [0, 51]) {
      await expect(fetchUploadDomainOverview({ recentLimit })).rejects.toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }
    await expect(fetchUploadDomainOverview({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });

    setMockFailure("uploadDomainOverview");
    await expect(fetchUploadDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
  });
});

describe("mock API upload calendar (C406 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const emptyId = PROJECTS.find((project) => project.name.startsWith("Blank Slate"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a newest-first day page with zero-filled per-status buckets", async () => {
    const calendar = await fetchUploadCalendar({ limit: 365 });
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.by_status?.map((bucket) => bucket.status)).toEqual(UPLOAD_STATUSES);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_uploads,
    );
    expect((calendar.by_status ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_uploads,
    );
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const day of calendar.days ?? []) {
      expect(day.by_status?.map((bucket) => bucket.status)).toEqual(UPLOAD_STATUSES);
      expect((day.by_status ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
        day.count,
      );
    }
    expect(calendar.newest_upload_at).not.toBeNull();
  });

  it("bounds only the page, scopes by project and zero-fills a quiet project", async () => {
    const scoped = await fetchUploadCalendar({ projectId: filmId });
    expect((scoped.days ?? []).length).toBeLessThanOrEqual(scoped.total);
    expect(scoped.total_uploads).toBeGreaterThan(0);

    const quiet = await fetchUploadCalendar({ projectId: emptyId });
    expect(quiet.days).toEqual([]);
    expect(quiet.total).toBe(0);
    expect(quiet.total_uploads).toBe(0);
    expect(quiet.by_status?.map((bucket) => bucket.count)).toEqual(
      UPLOAD_STATUSES.map(() => 0),
    );
    expect(quiet.newest_upload_at).toBeNull();

    const full = await fetchUploadCalendar();
    const limited = await fetchUploadCalendar({ limit: 1 });
    expect(limited.days).toEqual(full.days?.slice(0, 1));
    expect(limited.total).toBe(full.total);
    expect(limited.total_uploads).toBe(full.total_uploads);
    expect(limited.by_status).toEqual(full.by_status);
  });

  it("mirrors router validation, unknown-project 404 and the injected failure", async () => {
    await expect(fetchUploadCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(fetchUploadCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchUploadCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchUploadCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("uploadCalendar");
    await expect(fetchUploadCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchUploadCalendar()).resolves.toBeDefined();
  });
});

describe("mock API conversation calendar (C410 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const quietId = PROJECTS.find((project) => project.name.startsWith("Northlight"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";

  it("derives a newest-first day page with zero-filled per-role buckets", async () => {
    const calendar = await fetchConversationCalendar({ limit: 365 });
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.by_role?.map((bucket) => bucket.role)).toEqual(MESSAGE_ROLES);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_conversations,
    );
    expect(
      (calendar.by_role ?? []).reduce((sum, bucket) => sum + bucket.count, 0),
    ).toBeLessThanOrEqual(calendar.total_conversations);
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const day of calendar.days ?? []) {
      expect(day.by_role?.map((bucket) => bucket.role)).toEqual(MESSAGE_ROLES);
      expect((day.by_role ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBeLessThanOrEqual(
        day.count,
      );
    }
    expect(calendar.newest_conversation_at).not.toBeNull();
  });

  it("bounds only the page, scopes by project and zero-fills a quiet project", async () => {
    const scoped = await fetchConversationCalendar({ projectId: filmId });
    expect((scoped.days ?? []).length).toBeLessThanOrEqual(scoped.total);
    expect(scoped.total_conversations).toBeGreaterThan(0);

    const quiet = await fetchConversationCalendar({ projectId: quietId });
    expect(quiet.days).toEqual([]);
    expect(quiet.total).toBe(0);
    expect(quiet.total_conversations).toBe(0);
    expect(quiet.by_role?.map((bucket) => bucket.count)).toEqual(MESSAGE_ROLES.map(() => 0));
    expect(quiet.newest_conversation_at).toBeNull();

    const full = await fetchConversationCalendar();
    const limited = await fetchConversationCalendar({ limit: 1 });
    expect(limited.days).toEqual(full.days?.slice(0, 1));
    expect(limited.total).toBe(full.total);
    expect(limited.total_conversations).toBe(full.total_conversations);
    expect(limited.by_role).toEqual(full.by_role);
  });

  it("mirrors router validation, unknown-project 404 and the injected failure", async () => {
    await expect(fetchConversationCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(fetchConversationCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchConversationCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchConversationCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("conversationCalendar");
    await expect(fetchConversationCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchConversationCalendar()).resolves.toBeDefined();
  });
});

describe("mock API message calendar (C414 follow-up)", () => {
  const filmId = PROJECTS.find((project) => project.name.startsWith("Moonshot"))?.id ?? "";
  const quietId = PROJECTS.find((project) => project.name.startsWith("Northlight"))?.id ?? "";
  const missingId = "00000000-0000-4000-8000-000000000000";
  const convoId = CONVERSATIONS[0]?.id ?? "";

  it("derives a newest-first day page with zero-filled per-role buckets", async () => {
    const calendar = await fetchMessageCalendar({ limit: 365 });
    expect(calendar.generated_at).toBe(REFERENCE_NOW);
    expect(calendar.by_role?.map((bucket) => bucket.role)).toEqual(MESSAGE_ROLES);
    expect((calendar.days ?? []).reduce((sum, day) => sum + day.count, 0)).toBe(
      calendar.total_messages,
    );
    expect((calendar.by_role ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      calendar.total_messages,
    );
    const dates = (calendar.days ?? []).map((day) => day.date);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const day of calendar.days ?? []) {
      expect(day.by_role?.map((bucket) => bucket.role)).toEqual(MESSAGE_ROLES);
      expect((day.by_role ?? []).reduce((sum, bucket) => sum + bucket.count, 0)).toBe(day.count);
    }
    expect(calendar.newest_message_at).not.toBeNull();
  });

  it("bounds only the page, scopes by project/conversation/role and zero-fills a quiet project", async () => {
    const scoped = await fetchMessageCalendar({ projectId: filmId });
    expect((scoped.days ?? []).length).toBeLessThanOrEqual(scoped.total);
    expect(scoped.total_messages).toBeGreaterThan(0);

    const byConversation = await fetchMessageCalendar({ conversationId: convoId });
    expect(byConversation.total_messages).toBeLessThanOrEqual(scoped.total_messages + 1);

    const byRole = await fetchMessageCalendar({ role: "user" });
    expect((byRole.by_role ?? []).find((b) => b.role === "user")?.count).toBe(
      byRole.total_messages,
    );

    const quiet = await fetchMessageCalendar({ projectId: quietId });
    expect(quiet.days).toEqual([]);
    expect(quiet.total).toBe(0);
    expect(quiet.total_messages).toBe(0);
    expect(quiet.by_role?.map((bucket) => bucket.count)).toEqual(MESSAGE_ROLES.map(() => 0));
    expect(quiet.newest_message_at).toBeNull();

    const full = await fetchMessageCalendar();
    const limited = await fetchMessageCalendar({ limit: 1 });
    expect(limited.days).toEqual(full.days?.slice(0, 1));
    expect(limited.total).toBe(full.total);
    expect(limited.total_messages).toBe(full.total_messages);
    expect(limited.by_role).toEqual(full.by_role);
  });

  it("mirrors router validation, unknown-scope 404 and the injected failure", async () => {
    await expect(fetchMessageCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "project_not_found",
    });
    await expect(fetchMessageCalendar({ conversationId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "conversation_not_found",
    });
    await expect(fetchMessageCalendar({ conversationId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchMessageCalendar({ projectId: "not-a-uuid" })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchMessageCalendar({ limit: 0 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });
    await expect(fetchMessageCalendar({ limit: 366 })).rejects.toMatchObject({
      status: 422,
      code: "validation_error",
    });

    setMockFailure("messageCalendar");
    await expect(fetchMessageCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    clearMockFailures();
    await expect(fetchMessageCalendar()).resolves.toBeDefined();
  });
});
