import { afterEach, describe, expect, it } from "vitest";

import { ApiError } from "../../api/client";
import { buildCollaborationSignalKey } from "../collaborationOverview";
import { extensionId as computeExtensionId } from "../extensionFeed";
import {
  ASSETS,
  CONVERSATIONS,
  EXTENSIONS,
  JOBS,
  JOB_EVENTS,
  JOB_RETRIES,
  MESSAGES,
  ORGANIZATIONS,
  ORCHESTRATION_PLANS,
  ORCHESTRATION_RUNS,
  PIPELINE_CHAINS,
  PRESENCE,
  PROJECTS,
  PROVIDERS,
  USERS,
} from "./data";
import {
  clearMockFailures,
  fetchActivityCalendar,
  fetchActivityDomainOverview,
  fetchActivityOverview,
  fetchActivityStats,
  fetchAsset,
  fetchAssetCalendar,
  fetchAssetDomainOverview,
  fetchAssetFeed,
  fetchAssetImpact,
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
  fetchCommentCalendar,
  fetchUploadCalendar,
  fetchUploadDomainOverview,
  fetchCommentFeed,
  fetchCommentStats,
  fetchCommentOverview,
  fetchComments,
  fetchConversation,
  fetchConversations,
  fetchConversationStats,
  fetchConversationDomainOverview,
  fetchConversationFeed,
  fetchConversationCalendar,
  fetchConversationOverview,
  fetchMessageOverview,
  fetchMessageFeed,
  fetchMessageCalendar,
  fetchMessageStats,
  fetchMessageDomainOverview,
  fetchMembershipDomainOverview,
  fetchCurrentUser,
  fetchEventCalendar,
  fetchEventDomainOverview,
  fetchEventFeed,
  fetchEventOverview,
  fetchEventStats,
  fetchExtension,
  fetchExtensionCalendar,
  fetchExtensionDomainOverview,
  fetchExtensionFeed,
  fetchExtensionOverview,
  fetchExtensions,
  fetchExtensionStats,
  fetchAssetExports,
  fetchProjectExports,
  fetchHealth,
  fetchVersion,
  fetchHomeSummary,
  fetchJob,
  fetchJobDomainOverview,
  fetchJobFeed,
  fetchJobCalendar,
  fetchJobEventFrame,
  fetchJobLogs,
  fetchJobOverview,
  fetchJobQueue,
  fetchJobs,
  fetchJobStats,
  fetchLineageCalendar,
  fetchLineageDomainOverview,
  fetchLineageFeed,
  fetchLineageOverview,
  fetchLineageStats,
  fetchOperations,
  fetchOperationDomainOverview,
  fetchOperationExecutionStats,
  fetchOperationJobFeed,
  fetchOperationFeed,
  fetchOperationOverview,
  fetchOperationStats,
  fetchOrganizationFeed,
  fetchOrganizationCalendar,
  fetchOrganizationOverview,
  fetchOrganizationDomainOverview,
  fetchOrganizationStats,
  fetchUserCalendar,
  fetchUserDomainOverview,
  fetchUserFeed,
  fetchUserStats,
  fetchPipelineCalendar,
  fetchPipelineOverview,
  fetchPipelineFeed,
  fetchPipelineStats,
  fetchProjectOverview,
  fetchOrchestrationFeed,
  fetchOrchestrationOverview,
  fetchOrchestrationCalendar,
  fetchOrchestrationRun,
  fetchOrchestrationStats,
  fetchPlanOverview,
  fetchRunOverview,
  fetchOrganizations,
  fetchPresence,
  fetchProject,
  fetchProjectCalendar,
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
  fetchSearchFeed,
  fetchSearchCalendar,
  fetchSearchDomainOverview,
  fetchSearchOverview,
  fetchSearchStats,
  fetchSearchSuggest,
  fetchStorageStats,
  fetchTagCalendar,
  fetchTagDomainOverview,
  fetchTagFeed,
  fetchTags,
  fetchTagOverview,
  fetchTagStats,
  fetchTimeline,
  fetchTimelineCalendar,
  fetchTimelineDomainOverview,
  fetchTimelineOverview,
  fetchTimelineStats,
  fetchUploadFeed,
  fetchUploadOverview,
  fetchUploadStats,
  fetchMembershipOverview,
  fetchMembershipFeed,
  fetchMembershipStats,
  fetchMembershipCalendar,
  fetchUserOverview,
  fetchCommentDomainOverview,
  fetchVersionCalendar,
  fetchVersionDomainOverview,
  fetchVersionFeed,
  fetchVersionOverview,
  fetchVersionStats,
  fetchWorkspaceHealth,
  fetchWorkspaceOverview,
  fetchWorkspaceProjectBoard,
  fetchWorkspaceAssetBoard,
  fetchWorkspaceConversationBoard,
  fetchWorkspaceCommentBoard,
  fetchWorkspaceUploadBoard,
  fetchWorkspacePublishBoard,
  fetchWorkspaceEvents,
  fetchWorkspaceVersions,
  fetchWorkspaceLineage,
  fetchWorkspaceActivity,
  fetchWorkspaceMessages,
  fetchWorkspaceRetries,
  fetchWorkspaceExtensions,
  fetchWorkspaceProviders,
  fetchWorkspaceCapabilities,
  fetchWorkspaceTags,
  fetchWorkspaceUsers,
  fetchWorkspaceOrganizations,
  fetchWorkspaceOperations,
  fetchWorkspacePipelines,
  fetchWorkspaceMemberships,
  fetchWorkspaceSearch,
  fetchWorkspaceCollaboration,
  fetchWorkspaceTimeline,
  fetchWorkspaceOrchestration,
  fetchWorkspaceCalendar,
  fetchWorkspaceStats,
  fetchWorkspaceDomains,
  fetchWorkspaceFeeds,
  fetchWorkspacePeaks,
  fetchWorkspaceTrends,
  fetchWorkspaceStreaks,
  fetchWorkspaceWeekdays,
  fetchWorkspaceJobBoard,
  fetchWorkflowTemplates,
  setMockFailure,
} from "./mockApi";

afterEach(() => {
  clearMockFailures();
});

describe("mock error-state fakes", () => {
  it("fails only the switched domain and restores normal responses on reset", async () => {
    setMockFailure("projects");

    await expect(fetchProjects()).rejects.toMatchObject({
      name: "ApiError",
      status: 503,
      code: "mock_failure",
    });
    await expect(fetchAssets()).resolves.toBeDefined();

    clearMockFailures();
    expect(await fetchProjects()).toEqual(PROJECTS);
  });

  it("supports the wildcard switch for every guarded query", async () => {
    setMockFailure("*");
    const projectId = PROJECTS[0]?.id ?? "";

    await expect(fetchHomeSummary()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchActivityDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchActivityStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchActivityOverview(`asset-${ASSETS[0]?.id ?? ""}`)).rejects.toBeInstanceOf(ApiError);
    await expect(fetchSearchFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchSearchCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchSearchOverview("project", PROJECTS[0]?.id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchSearchDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchMessageDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchMembershipDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchSearchStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchSearchSuggest("moon")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchUploadStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchUploadFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchUploadOverview("0b5c1e2a-7000-4000-8000-000000000001")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchEventStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchRetryStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchRetryFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchRetryCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchRetryDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchVersionStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchVersionFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchVersionCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchVersionDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchPublishStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchPublishDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchPublishFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchPublishCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchPublishOverview(ASSETS[0]?.id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchTagOverview("lora")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchTagCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchTagDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchTagFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchTagStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchTimeline()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchTimelineCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchTimelineStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchTimelineDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchTimelineOverview(`project:${projectId}`)).rejects.toBeInstanceOf(ApiError);
    await expect(fetchConversationFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchConversationCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchMessageCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchCommentFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchCommentCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchUploadCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchCommentStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchCommentOverview("0b5c1e2a-6200-4000-8000-000000000001")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchJobs()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchJobFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchJobCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchJobLogs(JOBS[0]?.id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchJobQueue()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchJobStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchAssetStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchAssetFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchAssetCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchConversationStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchConversationDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchProjectStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchProjectCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchProjectFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchProviderStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchProviderDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchExtensionStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchExtensionDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOperationStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOperationExecutionStats("text-to-image")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOperationJobFeed("lora-train")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchCapabilityStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOperationFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOrganizationStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchUserStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchUserCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOrganizationFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOrganizationCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOrganizationOverview(ORGANIZATIONS[0]?.id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchPipelineStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchPipelineCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchPipelineFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchChainOverview(PIPELINE_CHAINS[0]?.id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchProjectOverview(projectId)).rejects.toBeInstanceOf(ApiError);
    await expect(fetchAssetOverview(ASSETS[0]?.id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchConversationOverview(CONVERSATIONS[0]?.id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchJobOverview(JOBS[0]?.id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchProviderOverview(PROVIDERS[0]?.id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchCapabilityOverview("text-to-image")).rejects.toBeInstanceOf(ApiError);
    await expect(
      fetchExtensionOverview(computeExtensionId(EXTENSIONS[0]?.manifest.id ?? "")),
    ).rejects.toBeInstanceOf(ApiError);
    await expect(fetchLineageStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchLineageFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchLineageDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchLineageCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchCollaborationStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchCollaborationFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchCollaborationDomainOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchCollaborationCalendar()).rejects.toBeInstanceOf(ApiError);
    const collabPresence = PRESENCE.find((entry) => entry.project_id === projectId);
    await expect(
      fetchCollaborationOverview(
        buildCollaborationSignalKey("presence", projectId, collabPresence?.user_id ?? ""),
      ),
    ).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOrchestrationStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOrchestrationFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOrchestrationOverview()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOrchestrationCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchPlanOverview(ORCHESTRATION_PLANS[0]?.plan_id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchRunOverview(ORCHESTRATION_RUNS[0]?.run_id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchProviders()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchConversations(projectId)).rejects.toBeInstanceOf(ApiError);
    await expect(fetchOrchestrationRun("missing")).rejects.toBeInstanceOf(ApiError);
    // Newly guarded domains must honour the wildcard too.
    await expect(fetchWorkspaceCapabilities()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceTags()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchJobEventFrame(JOBS[0]?.id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceCommentBoard()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceUploadBoard()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspacePublishBoard()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceEvents()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchCapabilities()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchExtensions()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchEventFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchExtensionFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchMembershipOverview(ORGANIZATIONS[0]?.id ?? "", USERS[0]?.id ?? "")).rejects.toBeInstanceOf(ApiError);
    await expect(fetchMembershipFeed()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchMembershipStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceSearch()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceCollaboration()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceTimeline()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceOrchestration()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceCalendar()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceStats()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceDomains()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceFeeds()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspacePeaks()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceTrends()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceStreaks()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchWorkspaceWeekdays()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchHealth()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchVersion()).rejects.toBeInstanceOf(ApiError);
    await expect(fetchEventOverview(JOB_EVENTS[0]?.job_id ?? "", JOB_EVENTS[0]?.seq ?? 0)).rejects.toBeInstanceOf(ApiError);
    await expect(fetchProjectExports(projectId)).rejects.toBeInstanceOf(ApiError);
    await expect(fetchAssetExports(ASSETS[0]?.id ?? "")).rejects.toBeInstanceOf(ApiError);
  });

  it("exposes an injectable failure for the health probe domain", async () => {
    setMockFailure("health");

    await expect(fetchHealth()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    await expect(fetchVersion()).resolves.toBeDefined();

    clearMockFailures();
    await expect(fetchHealth()).resolves.toEqual({ status: "ok", version: "0.2.0" });
  });

  it("exposes an injectable failure for the version probe domain", async () => {
    setMockFailure("version");

    await expect(fetchVersion()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    await expect(fetchHealth()).resolves.toBeDefined();

    clearMockFailures();
    await expect(fetchVersion()).resolves.toEqual({ api_version: "v1", build: "0.2.0" });
  });

  it("exposes an injectable failure for the capability overview domain", async () => {
    setMockFailure("capabilityOverview");

    await expect(fetchCapabilityOverview("text-to-image")).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCapabilityOverview("text-to-image")).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the capability stats domain", async () => {
    setMockFailure("capabilityStats");

    await expect(fetchCapabilityStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCapabilityStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the capability feed domain", async () => {
    setMockFailure("capabilityFeed");

    await expect(fetchCapabilityFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCapabilityFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the workspace capability board domain", async () => {
    setMockFailure("workspaceCapabilities");

    await expect(fetchWorkspaceCapabilities()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchWorkspaceCapabilities()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the workspace tag board domain", async () => {
    setMockFailure("workspaceTags");

    await expect(fetchWorkspaceTags()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchWorkspaceTags()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the workspace stats rollup domain", async () => {
    setMockFailure("workspaceStats");

    await expect(fetchWorkspaceStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchWorkspaceStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the workspace domain directory domain", async () => {
    setMockFailure("workspaceDomains");

    await expect(fetchWorkspaceDomains()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchWorkspaceDomains()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the workspace feed directory domain", async () => {
    setMockFailure("workspaceFeeds");

    await expect(fetchWorkspaceFeeds()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchWorkspaceFeeds()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the workspace peak directory domain", async () => {
    setMockFailure("workspacePeaks");

    await expect(fetchWorkspacePeaks()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchWorkspacePeaks()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the workspace trend directory domain", async () => {
    setMockFailure("workspaceTrends");

    await expect(fetchWorkspaceTrends()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchWorkspaceTrends()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the workspace streak directory domain", async () => {
    setMockFailure("workspaceStreaks");

    await expect(fetchWorkspaceStreaks()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchWorkspaceStreaks()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the workspace weekday directory domain", async () => {
    setMockFailure("workspaceWeekdays");

    await expect(fetchWorkspaceWeekdays()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchWorkspaceWeekdays()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the capability-domain overview domain", async () => {
    setMockFailure("capabilityDomainOverview");

    await expect(fetchCapabilityDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCapabilityDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the tag calendar domain", async () => {
    setMockFailure("tagCalendar");

    await expect(fetchTagCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchTagCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the tag feed domain", async () => {
    setMockFailure("tagFeed");

    await expect(fetchTagFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchTagFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the message feed domain", async () => {
    setMockFailure("messageFeed");

    await expect(fetchMessageFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchMessageFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the message stats domain", async () => {
    setMockFailure("messageStats");

    await expect(fetchMessageStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchMessageStats()).resolves.toBeDefined();
  });

  it("can be switched off per domain without clearing the rest", async () => {
    setMockFailure("assets");
    setMockFailure("jobs");
    setMockFailure("assets", false);

    await expect(fetchAssets()).resolves.toBeDefined();
    await expect(fetchJobs()).rejects.toMatchObject({ code: "mock_failure" });
  });

  it("exposes an injectable failure for the job stats domain", async () => {
    setMockFailure("jobStats");

    await expect(fetchJobStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchJobStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the job queue domain", async () => {
    setMockFailure("jobQueue");

    await expect(fetchJobQueue()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchJobQueue()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the job log domain", async () => {
    const jobId = JOBS[0]?.id ?? "";
    setMockFailure("jobLogs");

    await expect(fetchJobLogs(jobId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchJobLogs(jobId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the job event-frame domain", async () => {
    const jobId = JOBS[0]?.id ?? "";
    setMockFailure("jobEventFrame");

    await expect(fetchJobEventFrame(jobId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchJobEventFrame(jobId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the job overview domain", async () => {
    const jobId = JOBS[0]?.id ?? "";
    setMockFailure("jobOverview");

    await expect(fetchJobOverview(jobId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchJobOverview(jobId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the provider overview domain", async () => {
    const providerId = PROVIDERS[0]?.id ?? "";
    setMockFailure("providerOverview");

    await expect(fetchProviderOverview(providerId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchProviderOverview(providerId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the extension overview domain", async () => {
    const id = computeExtensionId(EXTENSIONS[0]?.manifest.id ?? "");
    setMockFailure("extensionOverview");

    await expect(fetchExtensionOverview(id)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchExtensionOverview(id)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the asset stats domain", async () => {
    setMockFailure("assetStats");

    await expect(fetchAssetStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchAssetStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the conversation stats domain", async () => {
    setMockFailure("conversationStats");

    await expect(fetchConversationStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchConversationStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the project stats domain", async () => {
    setMockFailure("projectStats");

    await expect(fetchProjectStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchProjectStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the project calendar domain", async () => {
    setMockFailure("projectCalendar");

    await expect(fetchProjectCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchProjectCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the provider stats domain", async () => {
    setMockFailure("providerStats");

    await expect(fetchProviderStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchProviderStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the provider feed domain", async () => {
    setMockFailure("providerFeed");

    await expect(fetchProviderFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchProviderFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the extension stats domain", async () => {
    setMockFailure("extensionStats");

    await expect(fetchExtensionStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchExtensionStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the extension feed domain", async () => {
    setMockFailure("extensionFeed");

    await expect(fetchExtensionFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchExtensionFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the extension calendar domain", async () => {
    setMockFailure("extensionCalendar");

    await expect(fetchExtensionCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchExtensionCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the operation feed domain", async () => {
    setMockFailure("operationFeed");

    await expect(fetchOperationFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOperationFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the operation-domain overview domain", async () => {
    setMockFailure("operationDomainOverview");

    await expect(fetchOperationDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOperationDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the operation stats domain", async () => {
    setMockFailure("operationStats");

    await expect(fetchOperationStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOperationStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the operation execution stats domain", async () => {
    setMockFailure("operationExecutionStats");

    await expect(fetchOperationExecutionStats("text-to-image")).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOperationExecutionStats("text-to-image")).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the operation job feed domain", async () => {
    setMockFailure("operationJobFeed");

    await expect(fetchOperationJobFeed("lora-train")).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOperationJobFeed("lora-train")).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the operation overview domain", async () => {
    const operationId = "text-to-image";
    setMockFailure("operationOverview");

    await expect(fetchOperationOverview(operationId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOperationOverview(operationId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the organization feed domain", async () => {
    setMockFailure("organizationFeed");

    await expect(fetchOrganizationFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOrganizationFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the organization calendar domain", async () => {
    setMockFailure("organizationCalendar");

    await expect(fetchOrganizationCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOrganizationCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the user calendar domain", async () => {
    setMockFailure("userCalendar");

    await expect(fetchUserCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchUserCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the organization stats domain", async () => {
    setMockFailure("organizationStats");

    await expect(fetchOrganizationStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOrganizationStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the organization-domain overview domain", async () => {
    setMockFailure("organizationDomainOverview");

    await expect(fetchOrganizationDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOrganizationDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the user-domain overview domain", async () => {
    setMockFailure("userDomainOverview");

    await expect(fetchUserDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchUserDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the user stats domain", async () => {
    setMockFailure("userStats");

    await expect(fetchUserStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchUserStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the membership stats domain", async () => {
    setMockFailure("membershipStats");

    await expect(fetchMembershipStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchMembershipStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the organization overview domain", async () => {
    const orgId = ORGANIZATIONS[0]?.id ?? "";
    setMockFailure("organizationOverview");

    await expect(fetchOrganizationOverview(orgId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOrganizationOverview(orgId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the pipeline stats domain", async () => {
    setMockFailure("pipelineStats");

    await expect(fetchPipelineStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchPipelineStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the pipeline feed domain", async () => {
    setMockFailure("pipelineFeed");

    await expect(fetchPipelineFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchPipelineFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the chain overview domain", async () => {
    const chainId = PIPELINE_CHAINS[0]?.id ?? "";
    setMockFailure("chainOverview");

    await expect(fetchChainOverview(chainId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchChainOverview(chainId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the plan overview domain", async () => {
    const planId = ORCHESTRATION_PLANS[0]?.plan_id ?? "";
    setMockFailure("planOverview");

    await expect(fetchPlanOverview(planId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchPlanOverview(planId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the run overview domain", async () => {
    const runId = ORCHESTRATION_RUNS[0]?.run_id ?? "";
    setMockFailure("runOverview");

    await expect(fetchRunOverview(runId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchRunOverview(runId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the lineage stats domain", async () => {
    setMockFailure("lineageStats");

    await expect(fetchLineageStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchLineageStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the lineage domain overview domain", async () => {
    setMockFailure("lineageDomainOverview");

    await expect(fetchLineageDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchLineageDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the collaboration stats domain", async () => {
    setMockFailure("collaborationStats");

    await expect(fetchCollaborationStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCollaborationStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the collaboration domain overview domain", async () => {
    setMockFailure("collaborationDomainOverview");

    await expect(fetchCollaborationDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCollaborationDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the event domain overview domain", async () => {
    setMockFailure("eventDomainOverview");

    await expect(fetchEventDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchEventDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the collaboration feed domain", async () => {
    setMockFailure("collaborationFeed");

    await expect(fetchCollaborationFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCollaborationFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the collaboration calendar domain", async () => {
    setMockFailure("collaborationCalendar");

    await expect(fetchCollaborationCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCollaborationCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the asset overview domain", async () => {
    const overviewAssetId = ASSETS[0]?.id ?? "";
    setMockFailure("assetOverview");

    await expect(fetchAssetOverview(overviewAssetId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchAssetOverview(overviewAssetId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the conversation overview domain", async () => {
    const overviewConversationId = CONVERSATIONS[0]?.id ?? "";
    setMockFailure("conversationOverview");

    await expect(fetchConversationOverview(overviewConversationId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchConversationOverview(overviewConversationId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the message overview domain", async () => {
    const overviewConversationId = CONVERSATIONS[0]?.id ?? "";
    const overviewMessageId = MESSAGES.find((m) => m.conversation_id === overviewConversationId)?.id ?? "";
    setMockFailure("messageOverview");

    await expect(fetchMessageOverview(overviewConversationId, overviewMessageId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchMessageOverview(overviewConversationId, overviewMessageId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the event overview domain", async () => {
    const overviewJobId = JOB_EVENTS[0]?.job_id ?? "";
    const overviewSeq = JOB_EVENTS[0]?.seq ?? 0;
    setMockFailure("eventOverview");

    await expect(fetchEventOverview(overviewJobId, overviewSeq)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchEventOverview(overviewJobId, overviewSeq)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the project overview domain", async () => {
    const overviewProjectId = PROJECTS[0]?.id ?? "";
    setMockFailure("projectOverview");

    await expect(fetchProjectOverview(overviewProjectId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchProjectOverview(overviewProjectId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the timeline calendar domain", async () => {
    setMockFailure("timelineCalendar");

    await expect(fetchTimelineCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchTimelineCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the timeline stats domain", async () => {
    setMockFailure("timelineStats");

    await expect(fetchTimelineStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchTimelineStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the timeline domain overview domain", async () => {
    setMockFailure("timelineDomainOverview");

    await expect(fetchTimelineDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchTimelineDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the timeline overview domain", async () => {
    setMockFailure("timelineOverview");
    const entryKey = `project:${PROJECTS[0]?.id ?? ""}`;

    await expect(fetchTimelineOverview(entryKey)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchTimelineOverview(entryKey)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the job calendar domain", async () => {
    setMockFailure("jobCalendar");

    await expect(fetchJobCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchJobCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the asset calendar domain", async () => {
    setMockFailure("assetCalendar");

    await expect(fetchAssetCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchAssetCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the activity calendar domain", async () => {
    setMockFailure("activityCalendar");

    await expect(fetchActivityCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchActivityCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the activity stats domain", async () => {
    setMockFailure("activityStats");

    await expect(fetchActivityStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchActivityStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the activity domain overview domain", async () => {
    setMockFailure("activityDomainOverview");

    await expect(fetchActivityDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchActivityDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the provider domain overview domain", async () => {
    setMockFailure("providerDomainOverview");

    await expect(fetchProviderDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchProviderDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the extension domain overview domain", async () => {
    setMockFailure("extensionDomainOverview");

    await expect(fetchExtensionDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchExtensionDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the activity overview domain", async () => {
    const eventId = `asset-${ASSETS[0]?.id ?? ""}`;
    setMockFailure("activityOverview");

    await expect(fetchActivityOverview(eventId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchActivityOverview(eventId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the collaboration overview domain", async () => {
    const presence = PRESENCE[0];
    const signalKey = buildCollaborationSignalKey(
      "presence",
      presence?.project_id ?? "",
      presence?.user_id ?? "",
    );
    setMockFailure("collaborationOverview");

    await expect(fetchCollaborationOverview(signalKey)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCollaborationOverview(signalKey)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the search feed domain", async () => {
    setMockFailure("searchFeed");

    await expect(fetchSearchFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchSearchFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the search calendar domain", async () => {
    setMockFailure("searchCalendar");

    await expect(fetchSearchCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchSearchCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the search overview domain", async () => {
    setMockFailure("searchOverview");

    await expect(
      fetchSearchOverview("project", PROJECTS[0]?.id ?? ""),
    ).rejects.toMatchObject({ status: 503, code: "mock_failure" });

    clearMockFailures();
    await expect(fetchSearchOverview("project", PROJECTS[0]?.id ?? "")).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the search stats domain", async () => {
    setMockFailure("searchStats");

    await expect(fetchSearchStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchSearchStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the search-domain overview domain", async () => {
    setMockFailure("searchDomainOverview");

    await expect(fetchSearchDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchSearchDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the message-domain overview domain", async () => {
    setMockFailure("messageDomainOverview");

    await expect(fetchMessageDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchMessageDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the membership-domain overview domain", async () => {
    setMockFailure("membershipDomainOverview");

    await expect(fetchMembershipDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchMembershipDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the search suggest domain", async () => {
    setMockFailure("searchSuggest");

    await expect(fetchSearchSuggest("moon")).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchSearchSuggest("moon")).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the upload stats domain", async () => {
    setMockFailure("uploadStats");

    await expect(fetchUploadStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchUploadStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the upload feed domain", async () => {
    setMockFailure("uploadFeed");

    await expect(fetchUploadFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchUploadFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the upload overview domain", async () => {
    const uploadId = "0b5c1e2a-7000-4000-8000-000000000001";
    setMockFailure("uploadOverview");

    await expect(fetchUploadOverview(uploadId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchUploadOverview(uploadId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the version overview domain", async () => {
    const assetId = ASSETS[0]?.id ?? "";
    setMockFailure("versionOverview");

    await expect(fetchVersionOverview(assetId, ASSETS[0]?.version ?? 1)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchVersionOverview(assetId, ASSETS[0]?.version ?? 1)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the asset feed domain", async () => {
    setMockFailure("assetFeed");

    await expect(fetchAssetFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchAssetFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the job feed domain", async () => {
    setMockFailure("jobFeed");

    await expect(fetchJobFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchJobFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the project feed domain", async () => {
    setMockFailure("projectFeed");

    await expect(fetchProjectFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchProjectFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the conversation feed domain", async () => {
    setMockFailure("conversationFeed");

    await expect(fetchConversationFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchConversationFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the conversation calendar domain", async () => {
    setMockFailure("conversationCalendar");

    await expect(fetchConversationCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchConversationCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the message calendar domain", async () => {
    setMockFailure("messageCalendar");

    await expect(fetchMessageCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchMessageCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the comment feed domain", async () => {
    setMockFailure("commentFeed");

    await expect(fetchCommentFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCommentFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the comment stats domain", async () => {
    setMockFailure("commentStats");

    await expect(fetchCommentStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCommentStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the comment overview domain", async () => {
    const commentId = "0b5c1e2a-6200-4000-8000-000000000001";
    setMockFailure("commentOverview");

    await expect(fetchCommentOverview(commentId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCommentOverview(commentId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the event stats domain", async () => {
    setMockFailure("eventStats");

    await expect(fetchEventStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchEventStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the retry stats domain", async () => {
    setMockFailure("retryStats");

    await expect(fetchRetryStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchRetryStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the retry feed domain", async () => {
    setMockFailure("retryFeed");

    await expect(fetchRetryFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchRetryFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the retry calendar domain", async () => {
    setMockFailure("retryCalendar");

    await expect(fetchRetryCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchRetryCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the retry-domain overview domain", async () => {
    setMockFailure("retryDomainOverview");

    await expect(fetchRetryDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchRetryDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the version stats domain", async () => {
    setMockFailure("versionStats");

    await expect(fetchVersionStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchVersionStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the version feed domain", async () => {
    setMockFailure("versionFeed");

    await expect(fetchVersionFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchVersionFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the version calendar domain", async () => {
    setMockFailure("versionCalendar");

    await expect(fetchVersionCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchVersionCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the version-domain overview domain", async () => {
    setMockFailure("versionDomainOverview");

    await expect(fetchVersionDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchVersionDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the comment-domain overview domain", async () => {
    setMockFailure("commentDomainOverview");

    await expect(fetchCommentDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCommentDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the comment calendar domain", async () => {
    setMockFailure("commentCalendar");

    await expect(fetchCommentCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchCommentCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the upload calendar domain", async () => {
    setMockFailure("uploadCalendar");

    await expect(fetchUploadCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchUploadCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the upload-domain overview domain", async () => {
    setMockFailure("uploadDomainOverview");

    await expect(fetchUploadDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchUploadDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the publish calendar domain", async () => {
    setMockFailure("publishCalendar");

    await expect(fetchPublishCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchPublishCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the lineage feed domain", async () => {
    setMockFailure("lineageFeed");

    await expect(fetchLineageFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchLineageFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the lineage calendar domain", async () => {
    setMockFailure("lineageCalendar");

    await expect(fetchLineageCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchLineageCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the event feed domain", async () => {
    setMockFailure("eventFeed");

    await expect(fetchEventFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchEventFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the event calendar domain", async () => {
    setMockFailure("eventCalendar");

    await expect(fetchEventCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchEventCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the publish stats domain", async () => {
    setMockFailure("publishStats");

    await expect(fetchPublishStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchPublishStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the publish-domain overview domain", async () => {
    setMockFailure("publishDomainOverview");

    await expect(fetchPublishDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchPublishDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the publish feed domain", async () => {
    setMockFailure("publishFeed");

    await expect(fetchPublishFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchPublishFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the retry overview domain", async () => {
    const jobId = JOBS.find((job) => JOB_RETRIES.some((entry) => entry.job_id === job.id))?.id ?? "";
    setMockFailure("retryOverview");

    await expect(fetchRetryOverview(jobId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchRetryOverview(jobId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the publish overview domain", async () => {
    const assetId = ASSETS.find((asset) => asset.metadata?.["publish_receipt"] !== undefined)?.id ?? "";
    setMockFailure("publishOverview");

    await expect(fetchPublishOverview(assetId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchPublishOverview(assetId)).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the orchestration stats domain", async () => {
    setMockFailure("orchestrationStats");

    await expect(fetchOrchestrationStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOrchestrationStats()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the orchestration feed domain", async () => {
    setMockFailure("orchestrationFeed");

    await expect(fetchOrchestrationFeed()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOrchestrationFeed()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the orchestration overview domain", async () => {
    setMockFailure("orchestrationOverview");

    await expect(fetchOrchestrationOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOrchestrationOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the orchestration calendar domain", async () => {
    setMockFailure("orchestrationCalendar");

    await expect(fetchOrchestrationCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchOrchestrationCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the pipeline calendar domain", async () => {
    setMockFailure("pipelineCalendar");

    await expect(fetchPipelineCalendar()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchPipelineCalendar()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the pipeline overview domain", async () => {
    setMockFailure("pipelineOverview");

    await expect(fetchPipelineOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchPipelineOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the asset-domain overview domain", async () => {
    setMockFailure("assetDomainOverview");

    await expect(fetchAssetDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchAssetDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the job-domain overview domain", async () => {
    setMockFailure("jobDomainOverview");

    await expect(fetchJobDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchJobDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the project-domain overview domain", async () => {
    setMockFailure("projectDomainOverview");

    await expect(fetchProjectDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchProjectDomainOverview()).resolves.toBeDefined();
  });

  it("exposes an injectable failure for the conversation-domain overview domain", async () => {
    setMockFailure("conversationDomainOverview");

    await expect(fetchConversationDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchConversationDomainOverview()).resolves.toBeDefined();
  });

  it("exposes injectable failures for the tags, tag-domain-overview, tag-overview, tag-stats and impact domains", async () => {
    const assetId = "0b5c1e2a-2000-4000-8000-000000000011";
    setMockFailure("tags");
    setMockFailure("tagDomainOverview");
    setMockFailure("tagOverview");
    setMockFailure("tagStats");
    setMockFailure("impact");

    await expect(fetchTags()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    await expect(fetchTagOverview("lora")).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    await expect(fetchTagDomainOverview()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    await expect(fetchTagStats()).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });
    await expect(fetchAssetImpact(assetId)).rejects.toMatchObject({
      status: 503,
      code: "mock_failure",
    });

    clearMockFailures();
    await expect(fetchTags()).resolves.toBeDefined();
    await expect(fetchTagOverview("lora")).resolves.toBeDefined();
    await expect(fetchTagDomainOverview()).resolves.toBeDefined();
    await expect(fetchTagStats()).resolves.toBeDefined();
    await expect(fetchAssetImpact(assetId)).resolves.toBeDefined();
  });

  it(
    "exposes injectable failures for every remaining query domain",
    async () => {
      const projectId = PROJECTS[0]?.id ?? "";
      const assetId = ASSETS[0]?.id ?? "";
      const jobId = JOBS[0]?.id ?? "";
      const retriedJobId =
        JOB_RETRIES.find((entry) => JOBS.some((job) => job.id === entry.job_id))?.job_id ?? "";
      const providerId = PROVIDERS[0]?.id ?? "";
      const conversationId = CONVERSATIONS[0]?.id ?? "";
      const extensionId = EXTENSIONS[0]?.manifest.id ?? "";

      const guarded: Array<[string, () => Promise<unknown>]> = [
        ["projects", () => fetchProject(projectId)],
        ["projects", () => fetchProjectDetail(projectId)],
        ["assets", () => fetchAsset(assetId)],
        ["assets", () => fetchRecentAssets()],
        ["assets", () => fetchAssetsByProject(projectId)],
        ["assets", () => fetchWorkflowTemplates()],
        ["jobs", () => fetchJob(jobId)],
        ["providers", () => fetchProvider(providerId)],
        ["providerStats", () => fetchProviderStats()],
        ["providerFeed", () => fetchProviderFeed()],
        ["providerDomainOverview", () => fetchProviderDomainOverview()],
        ["providerOverview", () => fetchProviderOverview(providerId)],
        ["capabilityOverview", () => fetchCapabilityOverview("text-to-image")],
        ["capabilityStats", () => fetchCapabilityStats()],
        ["capabilityFeed", () => fetchCapabilityFeed()],
        ["capabilityDomainOverview", () => fetchCapabilityDomainOverview()],
        ["operationOverview", () => fetchOperationOverview("text-to-image")],
        ["operationExecutionStats", () => fetchOperationExecutionStats("text-to-image")],
        ["operationJobFeed", () => fetchOperationJobFeed("lora-train")],
        ["chainOverview", () => fetchChainOverview(PIPELINE_CHAINS[0]?.id ?? "")],
        ["planOverview", () => fetchPlanOverview(ORCHESTRATION_PLANS[0]?.plan_id ?? "")],
        ["runOverview", () => fetchRunOverview(ORCHESTRATION_RUNS[0]?.run_id ?? "")],
        ["uploadOverview", () => fetchUploadOverview("0b5c1e2a-7000-4000-8000-000000000001")],
        ["commentOverview", () => fetchCommentOverview("0b5c1e2a-6200-4000-8000-000000000001")],
        ["messageOverview", () => fetchMessageOverview(CONVERSATIONS[0]?.id ?? "", MESSAGES[0]?.id ?? "")],
        ["eventOverview", () => fetchEventOverview(JOB_EVENTS[0]?.job_id ?? "", JOB_EVENTS[0]?.seq ?? 0)],
        ["lineageOverview", () => fetchLineageOverview("0b5c1e2a-5000-4000-8000-000000000001")],
        ["versionOverview", () => fetchVersionOverview(ASSETS[0]?.id ?? "", ASSETS[0]?.version ?? 1)],
        ["publishOverview", () => fetchPublishOverview(assetId)],
        ["retryOverview", () => fetchRetryOverview(retriedJobId)],
        ["retryDomainOverview", () => fetchRetryDomainOverview()],
        ["activityOverview", () => fetchActivityOverview(`asset-${assetId}`)],
        [
          "collaborationOverview",
          () =>
            fetchCollaborationOverview(
              buildCollaborationSignalKey(
                "presence",
                PRESENCE[0]?.project_id ?? "",
                PRESENCE[0]?.user_id ?? "",
              ),
            ),
        ],
        ["tagOverview", () => fetchTagOverview("lora")],
        ["tagCalendar", () => fetchTagCalendar()],
        ["workspaceHealth", () => fetchWorkspaceHealth()],
        ["workspaceOverview", () => fetchWorkspaceOverview()],
        ["workspaceProjects", () => fetchWorkspaceProjectBoard()],
        ["workspaceAssets", () => fetchWorkspaceAssetBoard()],
        ["workspaceJobs", () => fetchWorkspaceJobBoard()],
        ["workspaceConversations", () => fetchWorkspaceConversationBoard()],
        ["workspaceComments", () => fetchWorkspaceCommentBoard()],
        ["workspaceUploads", () => fetchWorkspaceUploadBoard()],
        ["workspacePublishes", () => fetchWorkspacePublishBoard()],
        ["workspaceEvents", () => fetchWorkspaceEvents()],
        ["workspaceVersions", () => fetchWorkspaceVersions()],
        ["workspaceLineage", () => fetchWorkspaceLineage()],
        ["workspaceActivity", () => fetchWorkspaceActivity()],
        ["workspaceMessages", () => fetchWorkspaceMessages()],
        ["workspaceRetries", () => fetchWorkspaceRetries()],
        ["workspaceExtensions", () => fetchWorkspaceExtensions()],
        ["workspaceProviders", () => fetchWorkspaceProviders()],
        ["workspaceCapabilities", () => fetchWorkspaceCapabilities()],
        ["workspaceTags", () => fetchWorkspaceTags()],
        ["workspaceUsers", () => fetchWorkspaceUsers()],
        ["workspaceOrganizations", () => fetchWorkspaceOrganizations()],
        ["workspaceOperations", () => fetchWorkspaceOperations()],
        ["workspacePipelines", () => fetchWorkspacePipelines()],
        ["workspaceMemberships", () => fetchWorkspaceMemberships()],
        ["workspaceSearch", () => fetchWorkspaceSearch()],
        ["workspaceCollaboration", () => fetchWorkspaceCollaboration()],
        ["workspaceTimeline", () => fetchWorkspaceTimeline()],
        ["workspaceOrchestration", () => fetchWorkspaceOrchestration()],
        ["workspaceCalendar", () => fetchWorkspaceCalendar()],
        ["workspaceStats", () => fetchWorkspaceStats()],
        ["workspaceDomains", () => fetchWorkspaceDomains()],
        ["workspaceFeeds", () => fetchWorkspaceFeeds()],
        ["workspacePeaks", () => fetchWorkspacePeaks()],
        ["workspaceTrends", () => fetchWorkspaceTrends()],
        ["workspaceStreaks", () => fetchWorkspaceStreaks()],
        ["workspaceWeekdays", () => fetchWorkspaceWeekdays()],
        ["tagDomainOverview", () => fetchTagDomainOverview()],
        ["tagFeed", () => fetchTagFeed()],
        ["tagStats", () => fetchTagStats()],
        ["activityCalendar", () => fetchActivityCalendar()],
        ["activityDomainOverview", () => fetchActivityDomainOverview()],
        ["jobCalendar", () => fetchJobCalendar()],
        ["assetCalendar", () => fetchAssetCalendar()],
        ["versionCalendar", () => fetchVersionCalendar()],
        ["versionDomainOverview", () => fetchVersionDomainOverview()],
        ["commentDomainOverview", () => fetchCommentDomainOverview()],
        ["commentCalendar", () => fetchCommentCalendar()],
        ["conversationCalendar", () => fetchConversationCalendar()],
        ["messageCalendar", () => fetchMessageCalendar()],
        ["eventCalendar", () => fetchEventCalendar()],
        ["uploadCalendar", () => fetchUploadCalendar()],
        ["uploadDomainOverview", () => fetchUploadDomainOverview()],
        ["publishCalendar", () => fetchPublishCalendar()],
        ["publishDomainOverview", () => fetchPublishDomainOverview()],
        ["timeline", () => fetchTimeline()],
        ["timelineCalendar", () => fetchTimelineCalendar()],
        ["timelineStats", () => fetchTimelineStats()],
        ["timelineDomainOverview", () => fetchTimelineDomainOverview()],
        ["timelineOverview", () => fetchTimelineOverview(`project:${projectId}`)],
        ["messageFeed", () => fetchMessageFeed()],
        ["messageStats", () => fetchMessageStats()],
        ["messageDomainOverview", () => fetchMessageDomainOverview()],
        ["membershipDomainOverview", () => fetchMembershipDomainOverview()],
        ["userStats", () => fetchUserStats()],
        ["userFeed", () => fetchUserFeed()],
        ["userDomainOverview", () => fetchUserDomainOverview()],
        ["userCalendar", () => fetchUserCalendar()],
        ["projectExports", () => fetchProjectExports(projectId)],
        ["assetExports", () => fetchAssetExports(assetId)],
        ["extensionOverview", () => fetchExtensionOverview(computeExtensionId(EXTENSIONS[0]?.manifest.id ?? ""))],
        ["organizationOverview", () => fetchOrganizationOverview(ORGANIZATIONS[0]?.id ?? "")],
        ["organizationDomainOverview", () => fetchOrganizationDomainOverview()],
        ["organizationCalendar", () => fetchOrganizationCalendar()],
        ["userOverview", () => fetchUserOverview(USERS[0]?.id ?? "")],
        ["membershipOverview", () => fetchMembershipOverview(ORGANIZATIONS[0]?.id ?? "", USERS[0]?.id ?? "")],
        ["membershipFeed", () => fetchMembershipFeed()],
        ["membershipStats", () => fetchMembershipStats()],
        ["membershipCalendar", () => fetchMembershipCalendar()],
        ["extensionStats", () => fetchExtensionStats()],
        ["extensionDomainOverview", () => fetchExtensionDomainOverview()],
        ["extensionCalendar", () => fetchExtensionCalendar()],
        ["lineageDomainOverview", () => fetchLineageDomainOverview()],
        ["collaborationDomainOverview", () => fetchCollaborationDomainOverview()],
        ["eventDomainOverview", () => fetchEventDomainOverview()],
        ["operations", () => fetchOperations()],
        ["operationDomainOverview", () => fetchOperationDomainOverview()],
        ["capabilities", () => fetchCapabilities()],
        ["searchSuggest", () => fetchSearchSuggest("moon")],
        ["conversations", () => fetchConversation(conversationId)],
        ["conversationDomainOverview", () => fetchConversationDomainOverview()],
        ["auth", () => fetchCurrentUser()],
        ["auth", () => fetchOrganizations()],
        ["presence", () => fetchPresence(projectId)],
        ["comments", () => fetchComments(projectId)],
        ["storage", () => fetchStorageStats(projectId)],
        ["extensions", () => fetchExtensions()],
        ["extensions", () => fetchExtension(extensionId)],
        ["health", () => fetchHealth()],
        ["version", () => fetchVersion()],
      ];

      for (const [domain, run] of guarded) {
        setMockFailure(domain);
        await expect(run(), `${domain} query should fail`).rejects.toMatchObject({
          name: "ApiError",
          status: 503,
          code: "mock_failure",
        });
        clearMockFailures();
        await expect(run(), `${domain} query should recover`).resolves.not.toBeInstanceOf(ApiError);
      }
    },
    60_000,
  );
});
