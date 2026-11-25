import { describe, expect, it } from "vitest";

import { queryKeys } from "./queryKeys";

describe("queryKeys", () => {
  it("builds stable health and version probe keys", () => {
    expect(queryKeys.health.probe()).toEqual(["health", "probe"]);
    expect(queryKeys.version.current()).toEqual(["version", "current"]);
  });

  it("builds stable home keys", () => {
    expect(queryKeys.home.summary()).toEqual(["home", "summary"]);
  });

  it("builds stable auth session and invalidation keys", () => {
    expect(queryKeys.auth.all()).toEqual(["auth"]);
    expect(queryKeys.auth.session()).toEqual(["auth", "session"]);
    expect(queryKeys.auth.me()).toEqual(["auth", "me"]);
    expect(queryKeys.auth.organizations()).toEqual(["auth", "organizations"]);
  });

  it("scopes the workspace activity key by project, kind and limit", () => {
    expect(queryKeys.activity.feed()).toEqual([
      "activity",
      "feed",
      "all",
      "all",
      "all",
    ]);
    expect(queryKeys.activity.feed({ projectId: "p1", kind: "job", limit: 10 })).toEqual([
      "activity",
      "feed",
      "p1",
      "job",
      10,
    ]);
  });

  it("scopes the unified timeline key by project, kind and limit", () => {
    expect(queryKeys.timeline.feed()).toEqual(["timeline", "feed", "all", "all", "all"]);
    expect(queryKeys.timeline.feed({ projectId: "p1", kind: "job", limit: 10 })).toEqual([
      "timeline",
      "feed",
      "p1",
      "job",
      10,
    ]);
  });

  it("scopes the timeline calendar key by project and limit", () => {
    expect(queryKeys.timelineCalendar.calendar()).toEqual([
      "timeline-calendar",
      "calendar",
      "all",
      "all",
    ]);
    expect(queryKeys.timelineCalendar.calendar({ projectId: "p1", limit: 7 })).toEqual([
      "timeline-calendar",
      "calendar",
      "p1",
      7,
    ]);
  });

  it("scopes the timeline stats key by project", () => {
    expect(queryKeys.timelineStats.summary()).toEqual(["timeline-stats", "summary", "all"]);
    expect(queryKeys.timelineStats.summary({ projectId: "p1" })).toEqual([
      "timeline-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the timeline domain overview key by project, kind and recent_limit", () => {
    expect(queryKeys.timelineDomainOverview.overview()).toEqual([
      "timeline-domain-overview",
      "overview",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.timelineDomainOverview.overview({
        projectId: "p1",
        kind: "asset",
        recentLimit: 3,
      }),
    ).toEqual(["timeline-domain-overview", "overview", "p1", "asset", 3]);
  });

  it("scopes the timeline overview key by composite entry key and recent_limit", () => {
    expect(queryKeys.timelineOverview.detail("project:11111111-1111-4111-8111-111111111111")).toEqual([
      "timeline-overview",
      "detail",
      "project:11111111-1111-4111-8111-111111111111",
      "all",
    ]);
    expect(
      queryKeys.timelineOverview.detail("job:22222222-2222-4222-8222-222222222222", {
        recentLimit: 3,
      }),
    ).toEqual([
      "timeline-overview",
      "detail",
      "job:22222222-2222-4222-8222-222222222222",
      3,
    ]);
  });

  it("scopes the dashboard snapshot key by recent_limit", () => {
    expect(queryKeys.dashboard.summary()).toEqual(["dashboard", "summary", "all"]);
    expect(queryKeys.dashboard.summary({ recentLimit: 10 })).toEqual([
      "dashboard",
      "summary",
      10,
    ]);
  });

  it("scopes the workspace-health key by project", () => {
    expect(queryKeys.workspaceHealth.summary()).toEqual(["workspace-health", "summary", "all"]);
    expect(queryKeys.workspaceHealth.summary({ projectId: "p1" })).toEqual([
      "workspace-health",
      "summary",
      "p1",
    ]);
  });

  it("scopes the workspace-overview key by project and recent limit", () => {
    expect(queryKeys.workspaceOverview.summary()).toEqual([
      "workspace-overview",
      "summary",
      "all",
      "all",
    ]);
    expect(queryKeys.workspaceOverview.summary({ projectId: "p1", recentLimit: 3 })).toEqual([
      "workspace-overview",
      "summary",
      "p1",
      3,
    ]);
  });

  it("scopes the workspace-project board key by status and limit", () => {
    expect(queryKeys.workspaceProjects.board()).toEqual([
      "workspace-projects",
      "board",
      "all",
      "all",
    ]);
    expect(queryKeys.workspaceProjects.board({ status: "archived", limit: 5 })).toEqual([
      "workspace-projects",
      "board",
      "archived",
      5,
    ]);
  });

  it("scopes the workspace-job board key by status, project and limit", () => {
    expect(queryKeys.workspaceJobs.board()).toEqual([
      "workspace-jobs",
      "board",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.workspaceJobs.board({ status: "running", projectId: "p1", limit: 5 }),
    ).toEqual(["workspace-jobs", "board", "running", "p1", 5]);
  });

  it("scopes the job stats key by project", () => {
    expect(queryKeys.jobStats.summary()).toEqual(["job-stats", "summary", "all"]);
    expect(queryKeys.jobStats.summary({ projectId: "p1" })).toEqual([
      "job-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the job log key by job, severity, cursor and page size", () => {
    expect(queryKeys.jobLogs.frame("j1")).toEqual([
      "job-logs",
      "frame",
      "j1",
      "all",
      0,
      50,
    ]);
    expect(queryKeys.jobLogs.frame("j1", { level: "error", sinceSeq: 3, limit: 10 })).toEqual([
      "job-logs",
      "frame",
      "j1",
      "error",
      3,
      10,
    ]);
  });

  it("scopes the job event-frame key by job and resume cursor", () => {
    expect(queryKeys.jobEventFrame.stream("j1")).toEqual([
      "job-event-frame",
      "stream",
      "j1",
      0,
    ]);
    expect(queryKeys.jobEventFrame.stream("j1", { since: 3 })).toEqual([
      "job-event-frame",
      "stream",
      "j1",
      3,
    ]);
  });

  it("scopes the job queue key by project and page size", () => {
    expect(queryKeys.jobQueue.view()).toEqual(["job-queue", "view", "all", "all"]);
    expect(queryKeys.jobQueue.view({ projectId: "p1", limit: 10 })).toEqual([
      "job-queue",
      "view",
      "p1",
      10,
    ]);
  });

  it("scopes the asset stats key by project", () => {
    expect(queryKeys.assetStats.summary()).toEqual(["asset-stats", "summary", "all"]);
    expect(queryKeys.assetStats.summary({ projectId: "p1" })).toEqual([
      "asset-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the conversation stats key by project", () => {
    expect(queryKeys.conversationStats.summary()).toEqual([
      "conversation-stats",
      "summary",
      "all",
    ]);
    expect(queryKeys.conversationStats.summary({ projectId: "p1" })).toEqual([
      "conversation-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the conversation-domain overview key by project and recent limit", () => {
    expect(queryKeys.conversationDomainOverview.overview()).toEqual([
      "conversation-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.conversationDomainOverview.overview({ projectId: "p1", recentLimit: 2 }),
    ).toEqual(["conversation-domain-overview", "overview", "p1", 2]);
  });

  it("scopes the asset feed key by project and limit", () => {
    expect(queryKeys.assetFeed.feed()).toEqual(["asset-feed", "feed", "all", "all"]);
    expect(queryKeys.assetFeed.feed({ projectId: "p1", limit: 5 })).toEqual([
      "asset-feed",
      "feed",
      "p1",
      5,
    ]);
  });

  it("scopes the asset calendar key by project, type and limit", () => {
    expect(queryKeys.assetCalendar.calendar()).toEqual([
      "asset-calendar",
      "calendar",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.assetCalendar.calendar({ projectId: "p1", type: "image", limit: 5 }),
    ).toEqual(["asset-calendar", "calendar", "p1", "image", 5]);
  });

  it("scopes the job feed key by project, status and limit", () => {
    expect(queryKeys.jobFeed.feed()).toEqual(["job-feed", "feed", "all", "all", "all"]);
    expect(queryKeys.jobFeed.feed({ projectId: "p1", status: "failed", limit: 5 })).toEqual([
      "job-feed",
      "feed",
      "p1",
      "failed",
      5,
    ]);
  });

  it("scopes the job calendar key by project, status and limit", () => {
    expect(queryKeys.jobCalendar.calendar()).toEqual([
      "job-calendar",
      "calendar",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.jobCalendar.calendar({ projectId: "p1", status: "failed", limit: 7 }),
    ).toEqual(["job-calendar", "calendar", "p1", "failed", 7]);
  });

  it("scopes the conversation feed key by project and limit", () => {
    expect(queryKeys.conversationFeed.feed()).toEqual(["conversation-feed", "feed", "all", "all"]);
    expect(queryKeys.conversationFeed.feed({ projectId: "p1", limit: 5 })).toEqual([
      "conversation-feed",
      "feed",
      "p1",
      5,
    ]);
  });

  it("scopes the conversation calendar key by project and limit", () => {
    expect(queryKeys.conversationCalendar.calendar()).toEqual([
      "conversation-calendar",
      "calendar",
      "all",
      "all",
    ]);
    expect(queryKeys.conversationCalendar.calendar({ projectId: "p1", limit: 5 })).toEqual([
      "conversation-calendar",
      "calendar",
      "p1",
      5,
    ]);
  });

  it("scopes the comment stats key by project", () => {
    expect(queryKeys.commentStats.summary()).toEqual(["comment-stats", "summary", "all"]);
    expect(queryKeys.commentStats.summary({ projectId: "p1" })).toEqual([
      "comment-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the comment overview key by comment id and recent limit", () => {
    expect(queryKeys.commentOverview.detail("c1")).toEqual([
      "comment-overview",
      "detail",
      "c1",
      "all",
    ]);
    expect(queryKeys.commentOverview.detail("c1", { recentLimit: 3 })).toEqual([
      "comment-overview",
      "detail",
      "c1",
      3,
    ]);
  });

  it("scopes the lineage overview key by relationship id and recent limit", () => {
    expect(queryKeys.lineageOverview.detail("r1")).toEqual([
      "lineage-overview",
      "detail",
      "r1",
      "all",
    ]);
    expect(queryKeys.lineageOverview.detail("r1", { recentLimit: 3 })).toEqual([
      "lineage-overview",
      "detail",
      "r1",
      3,
    ]);
  });

  it("scopes the project stats key by organization", () => {
    expect(queryKeys.projectStats.summary()).toEqual(["project-stats", "summary", "all"]);
    expect(queryKeys.projectStats.summary({ orgId: "o1" })).toEqual([
      "project-stats",
      "summary",
      "o1",
    ]);
  });

  it("scopes the project calendar key by organization, lifecycle and limit", () => {
    expect(queryKeys.projectCalendar.calendar()).toEqual([
      "project-calendar",
      "calendar",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.projectCalendar.calendar({ orgId: "o1", lifecycle: "archived", limit: 5 }),
    ).toEqual(["project-calendar", "calendar", "o1", "archived", 5]);
  });

  it("scopes the project feed key by organization, lifecycle and limit", () => {
    expect(queryKeys.projectFeed.feed()).toEqual(["project-feed", "feed", "all", "all", "all"]);
    expect(queryKeys.projectFeed.feed({ orgId: "o1", lifecycle: "archived", limit: 5 })).toEqual([
      "project-feed",
      "feed",
      "o1",
      "archived",
      5,
    ]);
  });

  it("scopes the asset overview key by asset and recent limit", () => {
    expect(queryKeys.assetOverview.detail("a1")).toEqual([
      "asset-overview",
      "detail",
      "a1",
      "all",
    ]);
    expect(queryKeys.assetOverview.detail("a1", { recentLimit: 3 })).toEqual([
      "asset-overview",
      "detail",
      "a1",
      3,
    ]);
  });

  it("scopes the version overview key by asset, version and recent limit", () => {
    expect(queryKeys.versionOverview.detail("a1", 2)).toEqual([
      "version-overview",
      "detail",
      "a1",
      2,
      "all",
    ]);
    expect(queryKeys.versionOverview.detail("a1", 2, { recentLimit: 3 })).toEqual([
      "version-overview",
      "detail",
      "a1",
      2,
      3,
    ]);
  });

  it("scopes the conversation overview key by conversation and recent limit", () => {
    expect(queryKeys.conversationOverview.detail("c1")).toEqual([
      "conversation-overview",
      "detail",
      "c1",
      "all",
    ]);
    expect(queryKeys.conversationOverview.detail("c1", { recentLimit: 3 })).toEqual([
      "conversation-overview",
      "detail",
      "c1",
      3,
    ]);
  });

  it("scopes the message overview key by conversation, message and recent limit", () => {
    expect(queryKeys.messageOverview.detail("c1", "m1")).toEqual([
      "message-overview",
      "detail",
      "c1",
      "m1",
      "all",
    ]);
    expect(queryKeys.messageOverview.detail("c1", "m1", { recentLimit: 3 })).toEqual([
      "message-overview",
      "detail",
      "c1",
      "m1",
      3,
    ]);
  });

  it("scopes the job overview key by job and recent limit", () => {
    expect(queryKeys.jobOverview.detail("j1")).toEqual([
      "job-overview",
      "detail",
      "j1",
      "all",
    ]);
    expect(queryKeys.jobOverview.detail("j1", { recentLimit: 3 })).toEqual([
      "job-overview",
      "detail",
      "j1",
      3,
    ]);
  });

  it("scopes the event overview key by job, sequence and recent limit", () => {
    expect(queryKeys.eventOverview.detail("j1", 2)).toEqual([
      "event-overview",
      "detail",
      "j1",
      2,
      "all",
    ]);
    expect(queryKeys.eventOverview.detail("j1", 2, { recentLimit: 3 })).toEqual([
      "event-overview",
      "detail",
      "j1",
      2,
      3,
    ]);
  });

  it("scopes the provider overview key by provider", () => {
    expect(queryKeys.providerOverview.detail("prov_local")).toEqual([
      "provider-overview",
      "detail",
      "prov_local",
    ]);
  });

  it("scopes the capability overview key by operation", () => {
    expect(queryKeys.capabilityOverview.detail("text-to-image")).toEqual([
      "capability-overview",
      "detail",
      "text-to-image",
    ]);
  });

  it("scopes the extension overview key by extension", () => {
    expect(queryKeys.extensionOverview.detail("ext-1")).toEqual([
      "extension-overview",
      "detail",
      "ext-1",
    ]);
  });

  it("scopes the organization overview key by organization and recent limit", () => {
    expect(queryKeys.organizationOverview.detail("org-1")).toEqual([
      "organization-overview",
      "detail",
      "org-1",
      "all",
    ]);
    expect(queryKeys.organizationOverview.detail("org-1", { recentLimit: 3 })).toEqual([
      "organization-overview",
      "detail",
      "org-1",
      3,
    ]);
  });

  it("scopes the user overview key by user and recent limit", () => {
    expect(queryKeys.userOverview.detail("user-1")).toEqual([
      "user-overview",
      "detail",
      "user-1",
      "all",
    ]);
    expect(queryKeys.userOverview.detail("user-1", { recentLimit: 3 })).toEqual([
      "user-overview",
      "detail",
      "user-1",
      3,
    ]);
  });

  it("scopes the membership overview key by org, user and recent limit", () => {
    expect(queryKeys.membershipOverview.detail("org-1", "user-1")).toEqual([
      "membership-overview",
      "detail",
      "org-1",
      "user-1",
      "all",
    ]);
    expect(queryKeys.membershipOverview.detail("org-1", "user-1", { recentLimit: 3 })).toEqual([
      "membership-overview",
      "detail",
      "org-1",
      "user-1",
      3,
    ]);
  });

  it("scopes the project overview key by project and recent limit", () => {
    expect(queryKeys.projectOverview.detail("p1")).toEqual([
      "project-overview",
      "detail",
      "p1",
      "all",
    ]);
    expect(queryKeys.projectOverview.detail("p1", { recentLimit: 3 })).toEqual([
      "project-overview",
      "detail",
      "p1",
      3,
    ]);
  });

  it("scopes the organization stats key by organization", () => {
    expect(queryKeys.organizationStats.summary()).toEqual(["organization-stats", "summary", "all"]);
    expect(queryKeys.organizationStats.summary({ orgId: "o1" })).toEqual([
      "organization-stats",
      "summary",
      "o1",
    ]);
  });

  it("scopes the organization calendar key by limit", () => {
    expect(queryKeys.organizationCalendar.days()).toEqual([
      "organization-calendar",
      "days",
      "all",
    ]);
    expect(queryKeys.organizationCalendar.days({ limit: 5 })).toEqual([
      "organization-calendar",
      "days",
      5,
    ]);
  });

  it("scopes the user calendar key by organization and limit", () => {
    expect(queryKeys.userCalendar.days()).toEqual([
      "user-calendar",
      "days",
      "all",
      "all",
    ]);
    expect(queryKeys.userCalendar.days({ orgId: "o1", limit: 5 })).toEqual([
      "user-calendar",
      "days",
      "o1",
      5,
    ]);
  });

  it("scopes the user stats key by organization", () => {
    expect(queryKeys.userStats.summary()).toEqual(["user-stats", "summary", "all"]);
    expect(queryKeys.userStats.summary({ orgId: "o1" })).toEqual([
      "user-stats",
      "summary",
      "o1",
    ]);
  });

  it("scopes the membership stats key by organization and role", () => {
    expect(queryKeys.membershipStats.summary()).toEqual([
      "membership-stats",
      "summary",
      "all",
      "all",
    ]);
    expect(queryKeys.membershipStats.summary({ orgId: "o1", role: "owner" })).toEqual([
      "membership-stats",
      "summary",
      "o1",
      "owner",
    ]);
  });

  it("scopes the membership calendar key by organization, role and limit", () => {
    expect(queryKeys.membershipCalendar.calendar()).toEqual([
      "membership-calendar",
      "calendar",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.membershipCalendar.calendar({ orgId: "o1", role: "owner", limit: 7 }),
    ).toEqual(["membership-calendar", "calendar", "o1", "owner", 7]);
  });

  it("scopes the user feed key by organization and page bound", () => {
    expect(queryKeys.userFeed.feed()).toEqual(["user-feed", "feed", "all", "all"]);
    expect(queryKeys.userFeed.feed({ orgId: "o1", limit: 5 })).toEqual([
      "user-feed",
      "feed",
      "o1",
      5,
    ]);
  });

  it("scopes the user-domain overview key by organization and recent page bound", () => {
    expect(queryKeys.userDomainOverview.overview()).toEqual([
      "user-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.userDomainOverview.overview({ orgId: "o1", recentLimit: 5 }),
    ).toEqual(["user-domain-overview", "overview", "o1", 5]);
  });

  it("scopes the pipeline stats key by project", () => {
    expect(queryKeys.pipelineStats.summary()).toEqual(["pipeline-stats", "summary", "all"]);
    expect(queryKeys.pipelineStats.summary({ projectId: "p1" })).toEqual([
      "pipeline-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the pipeline feed key by project, kind and limit", () => {
    expect(queryKeys.pipelineFeed.feed()).toEqual([
      "pipeline-feed",
      "feed",
      "all",
      "all",
      "all",
    ]);
    expect(queryKeys.pipelineFeed.feed({ projectId: "p1", kind: "shot", limit: 5 })).toEqual([
      "pipeline-feed",
      "feed",
      "p1",
      "shot",
      5,
    ]);
  });

  it("scopes the pipeline calendar key by project, kind and limit", () => {
    expect(queryKeys.pipelineCalendar.calendar()).toEqual([
      "pipeline-calendar",
      "calendar",
      "all",
      "all",
      "all",
    ]);
    expect(queryKeys.pipelineCalendar.calendar({ projectId: "p1", kind: "shot", limit: 5 })).toEqual([
      "pipeline-calendar",
      "calendar",
      "p1",
      "shot",
      5,
    ]);
  });

  it("scopes the pipeline overview key by project and recent limit", () => {
    expect(queryKeys.pipelineOverview.overview()).toEqual([
      "pipeline-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(queryKeys.pipelineOverview.overview({ projectId: "p1", recentLimit: 2 })).toEqual([
      "pipeline-overview",
      "overview",
      "p1",
      2,
    ]);
  });

  it("scopes the asset-domain overview key by project and recent limit", () => {
    expect(queryKeys.assetDomainOverview.overview()).toEqual([
      "asset-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.assetDomainOverview.overview({ projectId: "p1", recentLimit: 2 }),
    ).toEqual(["asset-domain-overview", "overview", "p1", 2]);
  });

  it("scopes the job-domain overview key by project and recent limit", () => {
    expect(queryKeys.jobDomainOverview.overview()).toEqual([
      "job-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.jobDomainOverview.overview({ projectId: "p1", recentLimit: 2 }),
    ).toEqual(["job-domain-overview", "overview", "p1", 2]);
  });

  it("scopes the project-domain overview key by org and recent limit", () => {
    expect(queryKeys.projectDomainOverview.overview()).toEqual([
      "project-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.projectDomainOverview.overview({ orgId: "o1", recentLimit: 2 }),
    ).toEqual(["project-domain-overview", "overview", "o1", 2]);
  });

  it("scopes the chain overview key by chain id and recent limit", () => {
    expect(queryKeys.chainOverview.detail("chain-1")).toEqual([
      "chain-overview",
      "detail",
      "chain-1",
      "all",
    ]);
    expect(queryKeys.chainOverview.detail("chain-1", { recentLimit: 2 })).toEqual([
      "chain-overview",
      "detail",
      "chain-1",
      2,
    ]);
  });

  it("scopes the plan overview key by plan id and recent limit", () => {
    expect(queryKeys.planOverview.detail("plan-1")).toEqual([
      "plan-overview",
      "detail",
      "plan-1",
      "all",
    ]);
    expect(queryKeys.planOverview.detail("plan-1", { recentLimit: 3 })).toEqual([
      "plan-overview",
      "detail",
      "plan-1",
      3,
    ]);
  });

  it("scopes the run overview key by run id and recent limit", () => {
    expect(queryKeys.runOverview.detail("run-1")).toEqual([
      "run-overview",
      "detail",
      "run-1",
      "all",
    ]);
    expect(queryKeys.runOverview.detail("run-1", { recentLimit: 3 })).toEqual([
      "run-overview",
      "detail",
      "run-1",
      3,
    ]);
  });

  it("scopes the lineage stats key by project", () => {
    expect(queryKeys.lineageStats.summary()).toEqual(["lineage-stats", "summary", "all"]);
    expect(queryKeys.lineageStats.summary({ projectId: "p1" })).toEqual([
      "lineage-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the lineage calendar key by project and limit", () => {
    expect(queryKeys.lineageCalendar.calendar()).toEqual([
      "lineage-calendar",
      "calendar",
      "all",
      "all",
    ]);
    expect(queryKeys.lineageCalendar.calendar({ projectId: "p1", limit: 5 })).toEqual([
      "lineage-calendar",
      "calendar",
      "p1",
      5,
    ]);
  });

  it("scopes the orchestration calendar key by project, kind and limit", () => {
    expect(queryKeys.orchestrationCalendar.calendar()).toEqual([
      "orchestration-calendar",
      "calendar",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.orchestrationCalendar.calendar({ projectId: "p1", kind: "run", limit: 5 }),
    ).toEqual(["orchestration-calendar", "calendar", "p1", "run", 5]);
  });

  it("scopes the collaboration feed key by project, signal and limit", () => {
    expect(queryKeys.collaborationFeed.feed()).toEqual([
      "collaboration-feed",
      "feed",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.collaborationFeed.feed({ projectId: "p1", signal: "comment", limit: 5 }),
    ).toEqual(["collaboration-feed", "feed", "p1", "comment", 5]);
  });

  it("scopes the collaboration calendar key by project, signal and limit", () => {
    expect(queryKeys.collaborationCalendar.days()).toEqual([
      "collaboration-calendar",
      "days",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.collaborationCalendar.days({ projectId: "p1", signal: "presence", limit: 5 }),
    ).toEqual(["collaboration-calendar", "days", "p1", "presence", 5]);
  });

  it("scopes the collaboration stats key by project", () => {
    expect(queryKeys.collaborationStats.summary()).toEqual([
      "collaboration-stats",
      "summary",
      "all",
    ]);
    expect(queryKeys.collaborationStats.summary({ projectId: "p1" })).toEqual([
      "collaboration-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the collaboration domain overview key by project and recent limit", () => {
    expect(queryKeys.collaborationDomainOverview.overview()).toEqual([
      "collaboration-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.collaborationDomainOverview.overview({
        projectId: "22222222-2222-4222-8222-222222222222",
        recentLimit: 3,
      }),
    ).toEqual([
      "collaboration-domain-overview",
      "overview",
      "22222222-2222-4222-8222-222222222222",
      3,
    ]);
  });

  it("scopes the activity calendar key by project and limit", () => {
    expect(queryKeys.activityCalendar.calendar()).toEqual([
      "activity-calendar",
      "calendar",
      "all",
      "all",
    ]);
    expect(queryKeys.activityCalendar.calendar({ projectId: "p1", limit: 7 })).toEqual([
      "activity-calendar",
      "calendar",
      "p1",
      7,
    ]);
  });

  it("scopes the activity stats key by project", () => {
    expect(queryKeys.activityStats.summary()).toEqual([
      "activity-stats",
      "summary",
      "all",
    ]);
    expect(queryKeys.activityStats.summary({ projectId: "p1" })).toEqual([
      "activity-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the activity overview key by event and recent limit", () => {
    expect(queryKeys.activityOverview.detail("e1")).toEqual([
      "activity-overview",
      "detail",
      "e1",
      "all",
    ]);
    expect(queryKeys.activityOverview.detail("e1", { recentLimit: 3 })).toEqual([
      "activity-overview",
      "detail",
      "e1",
      3,
    ]);
  });

  it("scopes the collaboration overview key by signal and recent limit", () => {
    const key = "presence:0b5c1e2a-1000-4000-8000-000000000001:0b5c1e2a-0000-4000-8000-0000000000aa";
    expect(queryKeys.collaborationOverview.detail(key)).toEqual([
      "collaboration-overview",
      "detail",
      key,
      "all",
    ]);
    expect(queryKeys.collaborationOverview.detail(key, { recentLimit: 3 })).toEqual([
      "collaboration-overview",
      "detail",
      key,
      3,
    ]);
  });

  it("scopes the orchestration stats key by project", () => {
    expect(queryKeys.orchestrationStats.summary()).toEqual([
      "orchestration-stats",
      "summary",
      "all",
    ]);
    expect(queryKeys.orchestrationStats.summary({ projectId: "p1" })).toEqual([
      "orchestration-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the orchestration feed key by project, kind and limit", () => {
    expect(queryKeys.orchestrationFeed.feed()).toEqual([
      "orchestration-feed",
      "feed",
      "all",
      "all",
      "all",
    ]);
    expect(queryKeys.orchestrationFeed.feed({ projectId: "p1", kind: "run", limit: 5 })).toEqual([
      "orchestration-feed",
      "feed",
      "p1",
      "run",
      5,
    ]);
  });

  it("scopes the orchestration overview key by project, kind and recent limit", () => {
    expect(queryKeys.orchestrationOverview.overview()).toEqual([
      "orchestration-overview",
      "overview",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.orchestrationOverview.overview({ projectId: "p1", kind: "plan", recentLimit: 2 }),
    ).toEqual(["orchestration-overview", "overview", "p1", "plan", 2]);
  });

  it("scopes the provider stats key by location and status", () => {
    expect(queryKeys.providerStats.summary()).toEqual([
      "provider-stats",
      "summary",
      "all",
      "all",
    ]);
    expect(queryKeys.providerStats.summary({ location: "cloud" })).toEqual([
      "provider-stats",
      "summary",
      "cloud",
      "all",
    ]);
    expect(queryKeys.providerStats.summary({ location: "cloud", status: "degraded" })).toEqual([
      "provider-stats",
      "summary",
      "cloud",
      "degraded",
    ]);
  });

  it("scopes the provider feed key by location, status and limit", () => {
    expect(queryKeys.providerFeed.feed()).toEqual([
      "provider-feed",
      "feed",
      "all",
      "all",
      "all",
    ]);
    expect(queryKeys.providerFeed.feed({ location: "cloud", status: "degraded", limit: 5 })).toEqual([
      "provider-feed",
      "feed",
      "cloud",
      "degraded",
      5,
    ]);
  });

  it("scopes the provider domain overview key by location, status and limit", () => {
    expect(queryKeys.providerDomainOverview.overview()).toEqual([
      "provider-domain-overview",
      "overview",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.providerDomainOverview.overview({
        location: "cloud",
        status: "degraded",
        limit: 5,
      }),
    ).toEqual(["provider-domain-overview", "overview", "cloud", "degraded", 5]);
  });

  it("scopes the extension domain overview key by type, status and limit", () => {
    expect(queryKeys.extensionDomainOverview.overview()).toEqual([
      "extension-domain-overview",
      "overview",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.extensionDomainOverview.overview({ type: "ui", status: "enabled", limit: 5 }),
    ).toEqual(["extension-domain-overview", "overview", "ui", "enabled", 5]);
  });

  it("scopes the lineage domain overview key by project and recent limit", () => {
    expect(queryKeys.lineageDomainOverview.overview()).toEqual([
      "lineage-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.lineageDomainOverview.overview({
        projectId: "22222222-2222-4222-8222-222222222222",
        recentLimit: 3,
      }),
    ).toEqual([
      "lineage-domain-overview",
      "overview",
      "22222222-2222-4222-8222-222222222222",
      3,
    ]);
  });

  it("scopes the extension stats key by type and status", () => {
    expect(queryKeys.extensionStats.summary()).toEqual([
      "extension-stats",
      "summary",
      "all",
      "all",
    ]);
    expect(queryKeys.extensionStats.summary({ type: "ui" })).toEqual([
      "extension-stats",
      "summary",
      "ui",
      "all",
    ]);
    expect(queryKeys.extensionStats.summary({ type: "ui", status: "enabled" })).toEqual([
      "extension-stats",
      "summary",
      "ui",
      "enabled",
    ]);
  });

  it("scopes the extension feed key by type, status and limit", () => {
    expect(queryKeys.extensionFeed.feed()).toEqual(["extension-feed", "feed", "all", "all", "all"]);
    expect(queryKeys.extensionFeed.feed({ type: "ui", status: "enabled", limit: 5 })).toEqual([
      "extension-feed",
      "feed",
      "ui",
      "enabled",
      5,
    ]);
  });

  it("scopes the extension calendar key by type, status and limit", () => {
    expect(queryKeys.extensionCalendar.calendar()).toEqual([
      "extension-calendar",
      "calendar",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.extensionCalendar.calendar({ type: "ui", status: "enabled", limit: 7 }),
    ).toEqual(["extension-calendar", "calendar", "ui", "enabled", 7]);
  });

  it("scopes the search stats key by project", () => {
    expect(queryKeys.searchStats.summary()).toEqual(["search-stats", "summary", "all"]);
    expect(queryKeys.searchStats.summary({ projectId: "p1" })).toEqual([
      "search-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the search-domain overview key by project and recent limit", () => {
    expect(queryKeys.searchDomainOverview.overview()).toEqual([
      "search-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.searchDomainOverview.overview({ projectId: "p1", recentLimit: 2 }),
    ).toEqual(["search-domain-overview", "overview", "p1", 2]);
  });

  it("scopes the message-domain overview key by conversation, project, role and recent limit", () => {
    expect(queryKeys.messageDomainOverview.overview()).toEqual([
      "message-domain-overview",
      "overview",
      "all",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.messageDomainOverview.overview({
        conversationId: "c1",
        projectId: "p1",
        role: "assistant",
        recentLimit: 2,
      }),
    ).toEqual(["message-domain-overview", "overview", "c1", "p1", "assistant", 2]);
  });

  it("scopes the membership-domain overview key by org, role and recent limit", () => {
    expect(queryKeys.membershipDomainOverview.overview()).toEqual([
      "membership-domain-overview",
      "overview",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.membershipDomainOverview.overview({ orgId: "o1", role: "admin", recentLimit: 2 }),
    ).toEqual(["membership-domain-overview", "overview", "o1", "admin", 2]);
  });

  it("scopes the upload stats key by project", () => {
    expect(queryKeys.uploadStats.summary()).toEqual(["upload-stats", "summary", "all"]);
    expect(queryKeys.uploadStats.summary({ projectId: "p1" })).toEqual([
      "upload-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the upload-domain overview key by project and recent limit", () => {
    expect(queryKeys.uploadDomainOverview.overview()).toEqual([
      "upload-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.uploadDomainOverview.overview({ projectId: "p1", recentLimit: 2 }),
    ).toEqual(["upload-domain-overview", "overview", "p1", 2]);
  });

  it("scopes the activity-domain overview key by project and recent limit", () => {
    expect(queryKeys.activityDomainOverview.overview()).toEqual([
      "activity-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.activityDomainOverview.overview({ projectId: "p1", recentLimit: 2 }),
    ).toEqual(["activity-domain-overview", "overview", "p1", 2]);
  });

  it("scopes the tag-domain overview key by project and recent limit", () => {
    expect(queryKeys.tagDomainOverview.overview()).toEqual([
      "tag-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.tagDomainOverview.overview({ projectId: "p1", recentLimit: 2 }),
    ).toEqual(["tag-domain-overview", "overview", "p1", 2]);
  });

  it("scopes the upload overview key by upload id", () => {
    expect(queryKeys.uploadOverview.detail("u1")).toEqual(["upload-overview", "detail", "u1"]);
  });

  it("scopes the event domain overview key by project and recent limit", () => {
    expect(queryKeys.eventDomainOverview.overview()).toEqual([
      "event-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.eventDomainOverview.overview({
        projectId: "22222222-2222-4222-8222-222222222222",
        recentLimit: 3,
      }),
    ).toEqual([
      "event-domain-overview",
      "overview",
      "22222222-2222-4222-8222-222222222222",
      3,
    ]);
  });

  it("scopes the event stats key by project", () => {
    expect(queryKeys.eventStats.summary()).toEqual(["event-stats", "summary", "all"]);
    expect(queryKeys.eventStats.summary({ projectId: "p1" })).toEqual([
      "event-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the event feed key by project, type and limit", () => {
    expect(queryKeys.eventFeed.feed()).toEqual(["event-feed", "feed", "all", "all", "all"]);
    expect(queryKeys.eventFeed.feed({ projectId: "p1", type: "error", limit: 5 })).toEqual([
      "event-feed",
      "feed",
      "p1",
      "error",
      5,
    ]);
  });

  it("scopes the event calendar key by project, type and limit", () => {
    expect(queryKeys.eventCalendar.calendar()).toEqual([
      "event-calendar",
      "calendar",
      "all",
      "all",
      "all",
    ]);
    expect(queryKeys.eventCalendar.calendar({ projectId: "p1", type: "error", limit: 5 })).toEqual([
      "event-calendar",
      "calendar",
      "p1",
      "error",
      5,
    ]);
  });

  it("scopes the retry calendar key by project and limit", () => {
    expect(queryKeys.retryCalendar.calendar()).toEqual([
      "retry-calendar",
      "calendar",
      "all",
      "all",
    ]);
    expect(queryKeys.retryCalendar.calendar({ projectId: "p1", limit: 5 })).toEqual([
      "retry-calendar",
      "calendar",
      "p1",
      5,
    ]);
  });

  it("scopes the retry stats key by project", () => {
    expect(queryKeys.retryStats.summary()).toEqual(["retry-stats", "summary", "all"]);
    expect(queryKeys.retryStats.summary({ projectId: "p1" })).toEqual([
      "retry-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the retry feed key by project and limit", () => {
    expect(queryKeys.retryFeed.feed()).toEqual(["retry-feed", "feed", "all", "all"]);
    expect(queryKeys.retryFeed.feed({ projectId: "p1", limit: 5 })).toEqual([
      "retry-feed",
      "feed",
      "p1",
      5,
    ]);
  });

  it("scopes the retry-domain overview key by project and recent limit", () => {
    expect(queryKeys.retryDomainOverview.overview()).toEqual([
      "retry-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.retryDomainOverview.overview({ projectId: "p1", recentLimit: 2 }),
    ).toEqual(["retry-domain-overview", "overview", "p1", 2]);
  });

  it("scopes the retry overview key by job and recent limit", () => {
    expect(queryKeys.retryOverview.detail("j1")).toEqual([
      "retry-overview",
      "detail",
      "j1",
      "all",
    ]);
    expect(queryKeys.retryOverview.detail("j1", { recentLimit: 3 })).toEqual([
      "retry-overview",
      "detail",
      "j1",
      3,
    ]);
  });

  it("scopes the version stats key by project", () => {
    expect(queryKeys.versionStats.summary()).toEqual(["version-stats", "summary", "all"]);
    expect(queryKeys.versionStats.summary({ projectId: "p1" })).toEqual([
      "version-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the version calendar key by project and limit", () => {
    expect(queryKeys.versionCalendar.calendar()).toEqual([
      "version-calendar",
      "calendar",
      "all",
      "all",
    ]);
    expect(queryKeys.versionCalendar.calendar({ projectId: "p1", limit: 5 })).toEqual([
      "version-calendar",
      "calendar",
      "p1",
      5,
    ]);
  });

  it("scopes the comment-domain overview key by project and recent limit", () => {
    expect(queryKeys.commentDomainOverview.overview()).toEqual([
      "comment-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.commentDomainOverview.overview({ projectId: "p1", recentLimit: 2 }),
    ).toEqual(["comment-domain-overview", "overview", "p1", 2]);
  });

  it("scopes the version-domain overview key by project and recent limit", () => {
    expect(queryKeys.versionDomainOverview.overview()).toEqual([
      "version-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.versionDomainOverview.overview({ projectId: "p1", recentLimit: 2 }),
    ).toEqual(["version-domain-overview", "overview", "p1", 2]);
  });

  it("scopes the publish stats key by project", () => {
    expect(queryKeys.publishStats.summary()).toEqual(["publish-stats", "summary", "all"]);
    expect(queryKeys.publishStats.summary({ projectId: "p1" })).toEqual([
      "publish-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the publish-domain overview key by project and recent limit", () => {
    expect(queryKeys.publishDomainOverview.overview()).toEqual([
      "publish-domain-overview",
      "overview",
      "all",
      "all",
    ]);
    expect(
      queryKeys.publishDomainOverview.overview({ projectId: "p1", recentLimit: 2 }),
    ).toEqual(["publish-domain-overview", "overview", "p1", 2]);
  });

  it("scopes the publish feed key by project and limit", () => {
    expect(queryKeys.publishFeed.feed()).toEqual(["publish-feed", "feed", "all", "all"]);
    expect(queryKeys.publishFeed.feed({ projectId: "p1", limit: 5 })).toEqual([
      "publish-feed",
      "feed",
      "p1",
      5,
    ]);
  });

  it("scopes the comment calendar key by project and limit", () => {
    expect(queryKeys.commentCalendar.calendar()).toEqual([
      "comment-calendar",
      "calendar",
      "all",
      "all",
    ]);
    expect(queryKeys.commentCalendar.calendar({ projectId: "p1", limit: 5 })).toEqual([
      "comment-calendar",
      "calendar",
      "p1",
      5,
    ]);
  });

  it("scopes the upload calendar key by project and limit", () => {
    expect(queryKeys.uploadCalendar.calendar()).toEqual([
      "upload-calendar",
      "calendar",
      "all",
      "all",
    ]);
    expect(queryKeys.uploadCalendar.calendar({ projectId: "p1", limit: 5 })).toEqual([
      "upload-calendar",
      "calendar",
      "p1",
      5,
    ]);
  });

  it("scopes the publish calendar key by project and limit", () => {
    expect(queryKeys.publishCalendar.calendar()).toEqual([
      "publish-calendar",
      "calendar",
      "all",
      "all",
    ]);
    expect(queryKeys.publishCalendar.calendar({ projectId: "p1", limit: 5 })).toEqual([
      "publish-calendar",
      "calendar",
      "p1",
      5,
    ]);
  });

  it("scopes the publish overview key by asset id and recent limit", () => {
    expect(queryKeys.publishOverview.detail("a1")).toEqual([
      "publish-overview",
      "detail",
      "a1",
      "all",
    ]);
    expect(queryKeys.publishOverview.detail("a1", { recentLimit: 3 })).toEqual([
      "publish-overview",
      "detail",
      "a1",
      3,
    ]);
  });

  it("scopes the tag overview key by tag, project and recent limit", () => {
    expect(queryKeys.tagOverview.detail("lora")).toEqual([
      "tag-overview",
      "detail",
      "lora",
      "all",
      "all",
    ]);
    expect(queryKeys.tagOverview.detail("lora", { projectId: "p1", recentLimit: 2 })).toEqual([
      "tag-overview",
      "detail",
      "lora",
      "p1",
      2,
    ]);
  });

  it("scopes the tag-calendar key by project and limit", () => {
    expect(queryKeys.tagCalendar.calendar()).toEqual(["tag-calendar", "calendar", "all", "all"]);
    expect(queryKeys.tagCalendar.calendar({ projectId: "p1", limit: 5 })).toEqual([
      "tag-calendar",
      "calendar",
      "p1",
      5,
    ]);
  });

  it("scopes the tag-feed key by project and limit", () => {
    expect(queryKeys.tagFeed.feed()).toEqual(["tag-feed", "feed", "all", "all"]);
    expect(queryKeys.tagFeed.feed({ projectId: "p1", limit: 5 })).toEqual([
      "tag-feed",
      "feed",
      "p1",
      5,
    ]);
  });

  it("scopes the message-calendar key by conversation, project, role and limit", () => {
    expect(queryKeys.messageCalendar.calendar()).toEqual([
      "message-calendar",
      "calendar",
      "all",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.messageCalendar.calendar({
        conversationId: "c1",
        projectId: "p1",
        role: "user",
        limit: 5,
      }),
    ).toEqual(["message-calendar", "calendar", "c1", "p1", "user", 5]);
  });

  it("scopes the message-feed key by conversation, project, role and limit", () => {
    expect(queryKeys.messageFeed.feed()).toEqual([
      "message-feed",
      "feed",
      "all",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.messageFeed.feed({ conversationId: "c1", projectId: "p1", role: "user", limit: 5 }),
    ).toEqual(["message-feed", "feed", "c1", "p1", "user", 5]);
  });

  it("scopes the message-stats summary key by conversation, project, role and status", () => {
    expect(queryKeys.messageStats.summary()).toEqual([
      "message-stats",
      "summary",
      "all",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.messageStats.summary({
        conversationId: "c1",
        projectId: "p1",
        role: "user",
        status: "complete",
      }),
    ).toEqual(["message-stats", "summary", "c1", "p1", "user", "complete"]);
  });

  it("scopes the tag-stats summary key by project", () => {
    expect(queryKeys.tagStats.summary()).toEqual(["tag-stats", "summary", "all"]);
    expect(queryKeys.tagStats.summary({ projectId: "p1" })).toEqual([
      "tag-stats",
      "summary",
      "p1",
    ]);
  });

  it("scopes the upload feed key by project and limit", () => {
    expect(queryKeys.uploadFeed.feed()).toEqual(["upload-feed", "feed", "all", "all"]);
    expect(queryKeys.uploadFeed.feed({ projectId: "p1", limit: 5 })).toEqual([
      "upload-feed",
      "feed",
      "p1",
      5,
    ]);
  });

  it("scopes project keys by id", () => {
    expect(queryKeys.projects.all()).toEqual(["projects"]);
    expect(queryKeys.projects.byId("p1")).toEqual(["projects", "by-id", "p1"]);
    expect(queryKeys.projects.detail("p1")).toEqual(["projects", "detail", "p1"]);
  });

  it("scopes asset keys by limit, id, project, and workflow templates", () => {
    expect(queryKeys.assets.all()).toEqual(["assets"]);
    expect(queryKeys.assets.byId("a1")).toEqual(["assets", "by-id", "a1"]);
    expect(queryKeys.assets.recent(10)).toEqual(["assets", "recent", 10]);
    expect(queryKeys.assets.byProject("p1")).toEqual(["assets", "by-project", "p1"]);
    expect(queryKeys.assets.workflowTemplates()).toEqual([
      "assets",
      "workflow-templates",
      "all",
    ]);
    expect(queryKeys.assets.workflowTemplates("p1")).toEqual([
      "assets",
      "workflow-templates",
      "p1",
    ]);
  });

  it("exposes the cache roots invalidated after an asset write", () => {
    expect(queryKeys.assetWriteRoots()).toEqual([["assets"], ["home"], ["projects"]]);
  });

  it("scopes job list and detail keys", () => {
    expect(queryKeys.jobs.all()).toEqual(["jobs"]);
    expect(queryKeys.jobs.byId("j1")).toEqual(["jobs", "by-id", "j1"]);
    expect(queryKeys.jobs.byProject("p1")).toEqual(["jobs", "by-project", "p1"]);
    expect(queryKeys.jobs.list({ projectId: "p1", status: "failed" })).toEqual([
      "jobs",
      "list",
      { projectId: "p1", status: "failed" },
    ]);
  });

  it("scopes provider keys", () => {
    expect(queryKeys.providers.all()).toEqual(["providers"]);
    expect(queryKeys.providers.byId("prov_local")).toEqual([
      "providers",
      "by-id",
      "prov_local",
    ]);
  });

  it("scopes the capability feed key by location, status and limit", () => {
    expect(queryKeys.capabilityFeed.feed()).toEqual([
      "capability-feed",
      "feed",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.capabilityFeed.feed({ location: "cloud", status: "degraded", limit: 5 }),
    ).toEqual(["capability-feed", "feed", "cloud", "degraded", 5]);
  });

  it("scopes the capability-domain overview key by location, status and limit", () => {
    expect(queryKeys.capabilityDomainOverview.overview()).toEqual([
      "capability-domain-overview",
      "overview",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.capabilityDomainOverview.overview({ location: "cloud", status: "degraded", limit: 5 }),
    ).toEqual(["capability-domain-overview", "overview", "cloud", "degraded", 5]);
  });

  it("scopes the new catalog, conversation and message keys", () => {
    expect(queryKeys.operations.catalog()).toEqual(["operations", "catalog"]);
    expect(queryKeys.operationStats.summary()).toEqual(["operation-stats", "summary"]);
    expect(queryKeys.operationExecutionStats.detail("lora-train")).toEqual([
      "operation-execution-stats",
      "detail",
      "lora-train",
      "all",
    ]);
    expect(queryKeys.operationExecutionStats.detail("lora-train", { projectId: "p1" })).toEqual([
      "operation-execution-stats",
      "detail",
      "lora-train",
      "p1",
    ]);
    expect(queryKeys.operationJobFeed.feed("lora-train")).toEqual([
      "operation-job-feed",
      "feed",
      "lora-train",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.operationJobFeed.feed("lora-train", {
        projectId: "p1",
        status: "running",
        limit: 5,
      }),
    ).toEqual(["operation-job-feed", "feed", "lora-train", "p1", "running", 5]);
    expect(queryKeys.capabilityStats.summary()).toEqual(["capability-stats", "summary"]);
    expect(queryKeys.operationOverview.detail("text-to-image")).toEqual([
      "operation-overview",
      "detail",
      "text-to-image",
    ]);
    expect(queryKeys.operationFeed.feed()).toEqual([
      "operation-feed",
      "feed",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.operationFeed.feed({ streaming: true, provider_id: "prov-a", limit: 5 }),
    ).toEqual(["operation-feed", "feed", true, "prov-a", 5]);
    expect(queryKeys.workspaceOperations.board()).toEqual([
      "workspace-operations",
      "board",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.workspaceOperations.board({ streaming: true, providerId: "prov-a", limit: 5 }),
    ).toEqual(["workspace-operations", "board", true, "prov-a", 5]);
    expect(queryKeys.workspacePipelines.board()).toEqual([
      "workspace-pipelines",
      "board",
      "all",
      "all",
    ]);
    expect(
      queryKeys.workspacePipelines.board({
        projectId: "0b5c1e2a-1000-4000-8000-000000000001",
        limit: 5,
      }),
    ).toEqual([
      "workspace-pipelines",
      "board",
      "0b5c1e2a-1000-4000-8000-000000000001",
      5,
    ]);
    expect(queryKeys.workspaceMemberships.board()).toEqual([
      "workspace-memberships",
      "board",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.workspaceMemberships.board({ orgId: "0b5c1e2a-0000-4000-8000-00000000000a", role: "owner", limit: 5 }),
    ).toEqual([
      "workspace-memberships",
      "board",
      "0b5c1e2a-0000-4000-8000-00000000000a",
      "owner",
      5,
    ]);
    expect(queryKeys.workspaceSearch.board()).toEqual([
      "workspace-search",
      "board",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.workspaceSearch.board({
        projectId: "0b5c1e2a-1000-4000-8000-000000000001",
        kind: "asset",
        limit: 5,
      }),
    ).toEqual([
      "workspace-search",
      "board",
      "0b5c1e2a-1000-4000-8000-000000000001",
      "asset",
      5,
    ]);
    expect(queryKeys.workspaceCollaboration.board()).toEqual([
      "workspace-collaboration",
      "board",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.workspaceCollaboration.board({
        projectId: "0b5c1e2a-1000-4000-8000-000000000001",
        signal: "presence",
        limit: 5,
      }),
    ).toEqual([
      "workspace-collaboration",
      "board",
      "0b5c1e2a-1000-4000-8000-000000000001",
      "presence",
      5,
    ]);
    expect(queryKeys.workspaceTimeline.board()).toEqual([
      "workspace-timeline",
      "board",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.workspaceTimeline.board({
        projectId: "0b5c1e2a-1000-4000-8000-000000000001",
        kind: "asset",
        limit: 5,
      }),
    ).toEqual([
      "workspace-timeline",
      "board",
      "0b5c1e2a-1000-4000-8000-000000000001",
      "asset",
      5,
    ]);
    expect(queryKeys.workspaceOrchestration.board()).toEqual([
      "workspace-orchestration",
      "board",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.workspaceOrchestration.board({
        projectId: "0b5c1e2a-1000-4000-8000-000000000001",
        kind: "run",
        limit: 5,
      }),
    ).toEqual([
      "workspace-orchestration",
      "board",
      "0b5c1e2a-1000-4000-8000-000000000001",
      "run",
      5,
    ]);
    expect(queryKeys.operationDomainOverview.overview()).toEqual([
      "operation-domain-overview",
      "overview",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.operationDomainOverview.overview({ streaming: true, provider_id: "prov-a", limit: 5 }),
    ).toEqual(["operation-domain-overview", "overview", true, "prov-a", 5]);
    expect(queryKeys.capabilities.list()).toEqual(["capabilities", "list", "all"]);
    expect(queryKeys.capabilities.list("lora-train")).toEqual([
      "capabilities",
      "list",
      "lora-train",
    ]);
    expect(queryKeys.conversations.byProject("p1")).toEqual([
      "conversations",
      "by-project",
      "p1",
    ]);
    expect(queryKeys.conversations.byId("c1")).toEqual(["conversations", "by-id", "c1"]);
    expect(queryKeys.messages.all()).toEqual(["messages"]);
    expect(queryKeys.messages.byConversation("c1")).toEqual([
      "messages",
      "by-conversation",
      "c1",
      "all",
    ]);
    expect(queryKeys.messages.byConversation("c1", 10)).toEqual([
      "messages",
      "by-conversation",
      "c1",
      10,
    ]);
  });

  it("scopes auth, orchestration, collaboration, storage and extension keys", () => {
    expect(queryKeys.auth.me()).toEqual(["auth", "me"]);
    expect(queryKeys.auth.organizations()).toEqual(["auth", "organizations"]);
    expect(queryKeys.orchestration.run("r1")).toEqual(["orchestration", "run", "r1"]);
    expect(queryKeys.collaboration.presence("p1")).toEqual([
      "collaboration",
      "presence",
      "p1",
    ]);
    expect(queryKeys.collaboration.comments("p1")).toEqual([
      "collaboration",
      "comments",
      "p1",
      "all",
    ]);
    expect(queryKeys.collaboration.comments("p1", "a1")).toEqual([
      "collaboration",
      "comments",
      "p1",
      "a1",
    ]);
    expect(queryKeys.storage.stats("p1")).toEqual(["storage", "stats", "p1"]);
    expect(queryKeys.extensions.all()).toEqual(["extensions"]);
    expect(queryKeys.extensions.byId("e1")).toEqual(["extensions", "by-id", "e1"]);
  });

  it("scopes the audit trail key by project and every filter", () => {
    expect(queryKeys.audit.trail("p1")).toEqual([
      "audit",
      "trail",
      "p1",
      "all",
      "all",
      "all",
      "all",
    ]);
    expect(queryKeys.audit.trail("p1", { kind: "job", limit: 10 })).toEqual([
      "audit",
      "trail",
      "p1",
      "job",
      "all",
      "all",
      10,
    ]);
  });

  it("scopes the cross-domain search key by query and filters", () => {
    expect(queryKeys.search.results("mara")).toEqual([
      "search",
      "results",
      "mara",
      "all",
      "all",
    ]);
    expect(queryKeys.search.results("mara", { kind: "asset", limit: 5 })).toEqual([
      "search",
      "results",
      "mara",
      "asset",
      5,
    ]);
  });

  it("scopes the search feed key by project, kind and limit", () => {
    expect(queryKeys.searchFeed.feed()).toEqual([
      "search-feed",
      "feed",
      "all",
      "all",
      "all",
    ]);
    expect(queryKeys.searchFeed.feed({ projectId: "p1", kind: "asset", limit: 5 })).toEqual([
      "search-feed",
      "feed",
      "p1",
      "asset",
      5,
    ]);
  });

  it("scopes the search calendar key by project, kind and limit", () => {
    expect(queryKeys.searchCalendar.days()).toEqual([
      "search-calendar",
      "days",
      "all",
      "all",
      "all",
    ]);
    expect(queryKeys.searchCalendar.days({ projectId: "p1", kind: "asset", limit: 5 })).toEqual([
      "search-calendar",
      "days",
      "p1",
      "asset",
      5,
    ]);
  });

  it("scopes the search overview key by kind, document id and page bound", () => {
    expect(queryKeys.searchOverview.detail("asset", "doc-1")).toEqual([
      "search-overview",
      "asset",
      "doc-1",
      "all",
    ]);
    expect(queryKeys.searchOverview.detail("project", "doc-2", { recentLimit: 3 })).toEqual([
      "search-overview",
      "project",
      "doc-2",
      3,
    ]);
  });

  it("scopes the tag index key by project, prefix and limit", () => {
    expect(queryKeys.tags.index()).toEqual(["tags", "index", "all", "all", "all"]);
    expect(queryKeys.tags.index({ projectId: "p1", prefix: "lora", limit: 5 })).toEqual([
      "tags",
      "index",
      "p1",
      "lora",
      5,
    ]);
  });

  it("scopes the asset impact key by id and max depth", () => {
    expect(queryKeys.impact.asset("a1")).toEqual(["impact", "asset", "a1", "all"]);
    expect(queryKeys.impact.asset("a1", { maxDepth: 2 })).toEqual([
      "impact",
      "asset",
      "a1",
      2,
    ]);
  });

  it("scopes the workspace stats key by domain and project", () => {
    expect(queryKeys.workspaceStats.snapshot()).toEqual([
      "workspace-stats",
      "snapshot",
      "all",
      "all",
    ]);
    expect(queryKeys.workspaceStats.snapshot({ domain: "job", projectId: "p1" })).toEqual([
      "workspace-stats",
      "snapshot",
      "job",
      "p1",
    ]);
  });

  it("scopes the workspace domains key by domain and project", () => {
    expect(queryKeys.workspaceDomains.snapshot()).toEqual([
      "workspace-domains",
      "snapshot",
      "all",
      "all",
    ]);
    expect(queryKeys.workspaceDomains.snapshot({ domain: "asset", projectId: "p1" })).toEqual([
      "workspace-domains",
      "snapshot",
      "asset",
      "p1",
    ]);
  });

  it("scopes the workspace feeds key by domain and project", () => {
    expect(queryKeys.workspaceFeeds.snapshot()).toEqual([
      "workspace-feeds",
      "snapshot",
      "all",
      "all",
    ]);
    expect(queryKeys.workspaceFeeds.snapshot({ domain: "asset", projectId: "p1" })).toEqual([
      "workspace-feeds",
      "snapshot",
      "asset",
      "p1",
    ]);
  });

  it("scopes the workspace peaks key by domain and project", () => {
    expect(queryKeys.workspacePeaks.snapshot()).toEqual([
      "workspace-peaks",
      "snapshot",
      "all",
      "all",
    ]);
    expect(queryKeys.workspacePeaks.snapshot({ domain: "asset", projectId: "p1" })).toEqual([
      "workspace-peaks",
      "snapshot",
      "asset",
      "p1",
    ]);
  });

  it("scopes the workspace trends key by domain, project and window", () => {
    expect(queryKeys.workspaceTrends.snapshot()).toEqual([
      "workspace-trends",
      "snapshot",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.workspaceTrends.snapshot({ domain: "asset", projectId: "p1", window: 7 }),
    ).toEqual(["workspace-trends", "snapshot", "asset", "p1", 7]);
  });

  it("scopes the workspace streaks key by domain, project and window", () => {
    expect(queryKeys.workspaceStreaks.snapshot()).toEqual([
      "workspace-streaks",
      "snapshot",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.workspaceStreaks.snapshot({ domain: "asset", projectId: "p1", window: 30 }),
    ).toEqual(["workspace-streaks", "snapshot", "asset", "p1", 30]);
  });

  it("scopes the workspace weekdays key by domain, project and window", () => {
    expect(queryKeys.workspaceWeekdays.snapshot()).toEqual([
      "workspace-weekdays",
      "snapshot",
      "all",
      "all",
      "all",
    ]);
    expect(
      queryKeys.workspaceWeekdays.snapshot({ domain: "asset", projectId: "p1", window: 30 }),
    ).toEqual(["workspace-weekdays", "snapshot", "asset", "p1", 30]);
  });

  it("returns a new array per call so cache keys compare by value", () => {
    expect(queryKeys.providers.all()).toEqual(queryKeys.providers.all());
    expect(queryKeys.providers.all()).not.toBe(queryKeys.providers.all());
  });
});
