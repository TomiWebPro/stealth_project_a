import { describe, expect, it } from "vitest";

import { ApiError } from "../api/client";
import type { SearchResultKind } from "../types";
import { API_PREFIX } from "../types/common";
import { deriveHealth, deriveVersion } from "./health";
import { deriveEventCalendar, validateEventCalendarArgs } from "./eventCalendar";
import type { EventCalendarOptions } from "./eventCalendar";
import { deriveEventFeed, validateEventFeedArgs } from "./eventFeed";
import type { EventFeedOptions } from "./eventFeed";
import { deriveEventOverview, validateEventOverviewArgs } from "./eventOverview";
import type { EventOverviewOptions } from "./eventOverview";
import { deriveActivityFeed, validateActivityArgs } from "./activity";
import type { ActivityOptions } from "./activity";
import { deriveActivityCalendar, validateActivityCalendarArgs } from "./activityCalendar";
import { deriveTimeline, validateTimelineArgs } from "./timeline";
import type { TimelineOptions } from "./timeline";
import { deriveTimelineCalendar, validateTimelineCalendarArgs } from "./timelineCalendar";
import { deriveTimelineStats, validateTimelineStatsArgs } from "./timelineStats";
import {
  deriveTimelineDomainOverview,
  validateTimelineDomainOverviewArgs,
} from "./timelineDomainOverview";
import type { TimelineDomainOverviewOptions } from "./timelineDomainOverview";
import { deriveTimelineOverview, validateTimelineOverviewArgs } from "./timelineOverview";
import {
  deriveActivityOverview,
  validateActivityOverviewArgs,
} from "./activityOverview";
import type { ActivityOverviewOptions } from "./activityOverview";
import { deriveActivityStats, validateActivityStatsArgs } from "./activityStats";
import {
  deriveActivityDomainOverview,
  validateActivityDomainOverviewArgs,
} from "./activityDomainOverview";
import type { ActivityDomainOverviewOptions } from "./activityDomainOverview";
import { filterAuditTrail } from "./audit";
import type { AuditQuery } from "./audit";
import { mockApiClient } from "./apiClient";
import { deriveChainOverview, validateChainOverviewArgs } from "./chainOverview";
import type { ChainOverviewOptions } from "./chainOverview";
import { derivePlanOverview, validatePlanOverviewArgs } from "./planOverview";
import type { PlanOverviewOptions } from "./planOverview";
import { deriveRunOverview, validateRunOverviewArgs } from "./runOverview";
import type { RunOverviewOptions } from "./runOverview";
import {
  deriveCollaborationCalendar,
  validateCollaborationCalendarArgs,
} from "./collaborationCalendar";
import type { CollaborationCalendarOptions } from "./collaborationCalendar";
import {
  deriveCollaborationFeed,
  validateCollaborationFeedArgs,
} from "./collaborationFeed";
import type { CollaborationFeedOptions } from "./collaborationFeed";
import {
  buildCollaborationSignalKey,
  deriveCollaborationOverview,
  validateCollaborationOverviewArgs,
} from "./collaborationOverview";
import type { CollaborationOverviewOptions } from "./collaborationOverview";
import {
  deriveCollaborationStats,
  validateCollaborationStatsArgs,
} from "./collaborationStats";
import { deriveAssetCalendar, validateAssetCalendarArgs } from "./assetCalendar";
import type { AssetCalendarOptions } from "./assetCalendar";
import {
  deriveAssetDomainOverview,
  validateAssetDomainOverviewArgs,
} from "./assetDomainOverview";
import type { AssetDomainOverviewOptions } from "./assetDomainOverview";
import { deriveAssetFeed, validateAssetFeedArgs } from "./assetFeed";
import type { AssetFeedOptions } from "./assetFeed";
import { deriveAssetOverview, validateAssetOverviewArgs } from "./assetOverview";
import type { AssetOverviewOptions } from "./assetOverview";
import { deriveAssetStats, validateAssetStatsArgs } from "./assetStats";
import {
  deriveConversationCalendar,
  validateConversationCalendarArgs,
} from "./conversationCalendar";
import type { ConversationCalendarOptions } from "./conversationCalendar";
import {
  deriveConversationDomainOverview,
  validateConversationDomainOverviewArgs,
} from "./conversationDomainOverview";
import type { ConversationDomainOverviewOptions } from "./conversationDomainOverview";
import { deriveConversationFeed, validateConversationFeedArgs } from "./conversationFeed";
import type { ConversationFeedOptions } from "./conversationFeed";
import {
  deriveConversationOverview,
  validateConversationOverviewArgs,
} from "./conversationOverview";
import type { ConversationOverviewOptions } from "./conversationOverview";
import {
  deriveMessageOverview,
  validateMessageOverviewArgs,
} from "./messageOverview";
import type { MessageOverviewOptions } from "./messageOverview";
import { deriveConversationStats, validateConversationStatsArgs } from "./conversationStats";
import { deriveCommentCalendar, validateCommentCalendarArgs } from "./commentCalendar";
import type { CommentCalendarOptions } from "./commentCalendar";
import {
  deriveCommentDomainOverview,
  validateCommentDomainOverviewArgs,
} from "./commentDomainOverview";
import type { CommentDomainOverviewOptions } from "./commentDomainOverview";
import { deriveCommentFeed, validateCommentFeedArgs } from "./commentFeed";
import type { CommentFeedOptions } from "./commentFeed";
import { deriveCommentStats, validateCommentStatsArgs } from "./commentStats";
import { deriveCommentOverview, validateCommentOverviewArgs } from "./commentOverview";
import type { ApiClient } from "./apiClient";
import { deriveDashboardSummary, validateDashboardArgs } from "./dashboard";
import { deriveWorkspaceHealth, validateWorkspaceHealthArgs } from "./workspaceHealth";
import type { WorkspaceHealthOptions } from "./workspaceHealth";
import { deriveWorkspaceOverview, validateWorkspaceOverviewArgs } from "./workspaceOverview";
import type { WorkspaceOverviewOptions } from "./workspaceOverview";
import {
  deriveWorkspaceProjectBoard,
  validateWorkspaceProjectBoardArgs,
} from "./workspaceProjects";
import type { WorkspaceProjectBoardOptions } from "./workspaceProjects";
import { deriveWorkspaceAssetBoard, validateWorkspaceAssetBoardArgs } from "./workspaceAssets";
import type { WorkspaceAssetBoardOptions } from "./workspaceAssets";
import { deriveWorkspaceJobBoard, validateWorkspaceJobBoardArgs } from "./workspaceJobs";
import type { WorkspaceJobBoardOptions } from "./workspaceJobs";
import {
  deriveWorkspaceConversationBoard,
  validateWorkspaceConversationBoardArgs,
} from "./workspaceConversations";
import type { WorkspaceConversationBoardOptions } from "./workspaceConversations";
import {
  deriveWorkspaceCommentBoard,
  validateWorkspaceCommentBoardArgs,
} from "./workspaceComments";
import type { WorkspaceCommentBoardOptions } from "./workspaceComments";
import {
  deriveWorkspaceUploadBoard,
  validateWorkspaceUploadBoardArgs,
} from "./workspaceUploads";
import type { WorkspaceUploadBoardOptions } from "./workspaceUploads";
import {
  deriveWorkspacePublishBoard,
  validateWorkspacePublishBoardArgs,
} from "./workspacePublishes";
import type { WorkspacePublishBoardOptions } from "./workspacePublishes";
import { deriveWorkspaceEvents, validateWorkspaceEventBoardArgs } from "./workspaceEvents";
import type { WorkspaceEventBoardOptions } from "./workspaceEvents";
import {
  deriveWorkspaceVersions,
  validateWorkspaceVersionBoardArgs,
} from "./workspaceVersions";
import type { WorkspaceVersionBoardOptions } from "./workspaceVersions";
import {
  deriveWorkspaceLineageBoard,
  validateWorkspaceLineageBoardArgs,
} from "./workspaceLineage";
import type { WorkspaceLineageBoardOptions } from "./workspaceLineage";
import {
  deriveWorkspaceActivity,
  validateWorkspaceActivityBoardArgs,
} from "./workspaceActivity";
import type { WorkspaceActivityBoardOptions } from "./workspaceActivity";
import {
  deriveWorkspaceMessages,
  validateWorkspaceMessagesBoardArgs,
} from "./workspaceMessages";
import type { WorkspaceMessagesBoardOptions } from "./workspaceMessages";
import {
  deriveWorkspaceRetries,
  validateWorkspaceRetriesBoardArgs,
} from "./workspaceRetries";
import type { WorkspaceRetriesBoardOptions } from "./workspaceRetries";
import {
  deriveWorkspaceExtensions,
  validateWorkspaceExtensionsBoardArgs,
} from "./workspaceExtensions";
import type { WorkspaceExtensionsBoardOptions } from "./workspaceExtensions";
import {
  deriveWorkspaceProviders,
  validateWorkspaceProvidersBoardArgs,
} from "./workspaceProviders";
import type { WorkspaceProvidersBoardOptions } from "./workspaceProviders";
import {
  deriveWorkspaceCapabilities,
  validateWorkspaceCapabilityBoardArgs,
} from "./workspaceCapabilities";
import type { WorkspaceCapabilityBoardOptions } from "./workspaceCapabilities";
import { deriveWorkspaceTags, validateWorkspaceTagBoardArgs } from "./workspaceTags";
import type { WorkspaceTagBoardOptions } from "./workspaceTags";
import {
  deriveWorkspaceUsers,
  validateWorkspaceUsersBoardArgs,
} from "./workspaceUsers";
import type { WorkspaceUsersBoardOptions } from "./workspaceUsers";
import {
  deriveWorkspaceOrganizations,
  validateWorkspaceOrganizationsBoardArgs,
} from "./workspaceOrganizations";
import type { WorkspaceOrganizationsBoardOptions } from "./workspaceOrganizations";
import {
  deriveWorkspaceOperations,
  validateWorkspaceOperationsBoardArgs,
} from "./workspaceOperations";
import type { WorkspaceOperationsBoardOptions } from "./workspaceOperations";
import {
  deriveWorkspacePipelines,
  validateWorkspacePipelinesBoardArgs,
} from "./workspacePipelines";
import type { WorkspacePipelinesBoardOptions } from "./workspacePipelines";
import {
  deriveWorkspaceMemberships,
  validateWorkspaceMembershipsBoardArgs,
} from "./workspaceMemberships";
import type { WorkspaceMembershipsBoardOptions } from "./workspaceMemberships";
import { deriveWorkspaceSearch, validateWorkspaceSearchBoardArgs } from "./workspaceSearch";
import type { WorkspaceSearchBoardOptions } from "./workspaceSearch";
import {
  deriveWorkspaceCollaboration,
  validateWorkspaceCollaborationBoardArgs,
} from "./workspaceCollaboration";
import type { WorkspaceCollaborationBoardOptions } from "./workspaceCollaboration";
import {
  deriveWorkspaceTimeline,
  validateWorkspaceTimelineBoardArgs,
} from "./workspaceTimeline";
import type { WorkspaceTimelineBoardOptions } from "./workspaceTimeline";
import {
  deriveWorkspaceOrchestration,
  validateWorkspaceOrchestrationBoardArgs,
} from "./workspaceOrchestration";
import type { WorkspaceOrchestrationBoardOptions } from "./workspaceOrchestration";
import {
  deriveWorkspaceCalendar,
  validateWorkspaceCalendarArgs,
} from "./workspaceCalendar";
import type {
  WorkspaceCalendarOptions,
  WorkspaceCalendarSeeds,
} from "./workspaceCalendar";
import {
  deriveWorkspaceStats,
  validateWorkspaceStatsArgs,
} from "./workspaceStats";
import type { WorkspaceStatsOptions } from "./workspaceStats";
import {
  deriveWorkspaceDomains,
  validateWorkspaceDomainsArgs,
} from "./workspaceDomains";
import type { WorkspaceDomainsOptions } from "./workspaceDomains";
import {
  deriveWorkspaceFeeds,
  validateWorkspaceFeedsArgs,
} from "./workspaceFeeds";
import type { WorkspaceFeedsOptions } from "./workspaceFeeds";
import {
  deriveWorkspacePeaks,
  validateWorkspacePeaksArgs,
} from "./workspacePeaks";
import type { WorkspacePeaksOptions } from "./workspacePeaks";
import {
  deriveWorkspaceTrends,
  validateWorkspaceTrendsArgs,
} from "./workspaceTrends";
import type { WorkspaceTrendsOptions } from "./workspaceTrends";
import {
  deriveWorkspaceStreaks,
  validateWorkspaceStreaksArgs,
} from "./workspaceStreaks";
import type { WorkspaceStreaksOptions } from "./workspaceStreaks";
import {
  deriveWorkspaceWeekdays,
  validateWorkspaceWeekdaysArgs,
} from "./workspaceWeekdays";
import type { WorkspaceWeekdaysOptions } from "./workspaceWeekdays";
import { deriveEventStats, validateEventStatsArgs } from "./eventStats";
import {
  deriveEventDomainOverview,
  validateEventDomainOverviewArgs,
} from "./eventDomainOverview";
import type { EventDomainOverviewOptions } from "./eventDomainOverview";
import {
  deriveAssetExports,
  deriveProjectExports,
  validateExportAssetArgs,
  validateExportProjectArgs,
} from "./exports";
import {
  deriveExtensionCalendar,
  validateExtensionCalendarArgs,
} from "./extensionCalendar";
import type { ExtensionCalendarOptions } from "./extensionCalendar";
import {
  deriveExtensionDomainOverview,
  validateExtensionDomainOverviewArgs,
} from "./extensionDomainOverview";
import type { ExtensionDomainOverviewOptions } from "./extensionDomainOverview";
import { deriveExtensionFeed, extensionId as computeExtensionId, validateExtensionFeedArgs } from "./extensionFeed";
import type { ExtensionFeedOptions } from "./extensionFeed";
import { deriveExtensionOverview } from "./extensionOverview";
import { deriveExtensionStats, validateExtensionStatsArgs } from "./extensionStats";
import type { ExtensionStatsOptions } from "./extensionStats";
import { deriveAssetImpact, validateImpactArgs } from "./impact";
import {
  deriveJobDomainOverview,
  validateJobDomainOverviewArgs,
} from "./jobDomainOverview";
import type { JobDomainOverviewOptions } from "./jobDomainOverview";
import { deriveJobFeed, validateJobFeedArgs } from "./jobFeed";
import type { JobFeedOptions } from "./jobFeed";
import { deriveJobCalendar, validateJobCalendarArgs } from "./jobCalendar";
import type { JobCalendarOptions } from "./jobCalendar";
import { deriveJobEventFrame, validateJobEventFrameArgs } from "./jobEventFrame";
import type { JobEventFrameOptions } from "./jobEventFrame";
import { deriveJobLogs, validateJobLogsArgs } from "./jobLogs";
import type { JobLogsOptions } from "./jobLogs";
import { deriveJobOverview, validateJobOverviewArgs } from "./jobOverview";
import type { JobOverviewOptions } from "./jobOverview";
import { deriveJobQueue, validateJobQueueArgs } from "./jobQueue";
import type { JobQueueOptions } from "./jobQueue";
import { deriveJobStats, validateJobStatsArgs } from "./jobStats";
import { deriveLineageCalendar, validateLineageCalendarArgs } from "./lineageCalendar";
import type { LineageCalendarOptions } from "./lineageCalendar";
import { deriveLineageFeed, validateLineageFeedArgs } from "./lineageFeed";
import type { LineageFeedOptions } from "./lineageFeed";
import {
  deriveLineageDomainOverview,
  validateLineageDomainOverviewArgs,
} from "./lineageDomainOverview";
import type { LineageDomainOverviewOptions } from "./lineageDomainOverview";
import {
  deriveCollaborationDomainOverview,
  validateCollaborationDomainOverviewArgs,
} from "./collaborationDomainOverview";
import type { CollaborationDomainOverviewOptions } from "./collaborationDomainOverview";
import {
  deriveLineageOverview,
  validateLineageOverviewArgs,
} from "./lineageOverview";
import { deriveLineageStats, validateLineageStatsArgs } from "./lineageStats";
import {
  deriveOperationDomainOverview,
  validateOperationDomainOverviewArgs,
} from "./operationDomainOverview";
import type { OperationDomainOverviewOptions } from "./operationDomainOverview";
import { deriveOperationFeed, validateOperationFeedArgs } from "./operationFeed";
import type { OperationFeedOptions } from "./operationFeed";
import { deriveOperationJobFeed, validateOperationJobFeedArgs } from "./operationJobFeed";
import type { OperationJobFeedOptions } from "./operationJobFeed";
import {
  deriveOperationExecutionStats,
  validateOperationExecutionStatsArgs,
} from "./operationExecutionStats";
import { deriveOperationOverview } from "./operationOverview";
import { deriveOperationStats } from "./operationStats";
import {
  deriveOrganizationCalendar,
  validateOrganizationCalendarArgs,
} from "./organizationCalendar";
import type { OrganizationCalendarOptions } from "./organizationCalendar";
import {
  deriveOrganizationDomainOverview,
  validateOrganizationDomainOverviewArgs,
} from "./organizationDomainOverview";
import type { OrganizationDomainOverviewOptions } from "./organizationDomainOverview";
import { deriveOrganizationFeed, validateOrganizationFeedArgs } from "./organizationFeed";
import type { OrganizationFeedOptions } from "./organizationFeed";
import {
  deriveOrganizationOverview,
  validateOrganizationOverviewArgs,
} from "./organizationOverview";
import type { OrganizationOverviewOptions } from "./organizationOverview";
import {
  deriveMembershipOverview,
  validateMembershipOverviewArgs,
} from "./membershipOverview";
import type { MembershipOverviewOptions } from "./membershipOverview";
import { deriveMembershipFeed, validateMembershipFeedArgs } from "./membershipFeed";
import type { MembershipFeedOptions } from "./membershipFeed";
import { deriveMembershipStats, validateMembershipStatsArgs } from "./membershipStats";
import type { MembershipStatsOptions } from "./membershipStats";
import {
  deriveMembershipDomainOverview,
  validateMembershipDomainOverviewArgs,
} from "./membershipDomainOverview";
import type { MembershipDomainOverviewOptions } from "./membershipDomainOverview";
import {
  deriveMembershipCalendar,
  validateMembershipCalendarArgs,
} from "./membershipCalendar";
import type { MembershipCalendarOptions } from "./membershipCalendar";
import { deriveUserOverview, validateUserOverviewArgs } from "./userOverview";
import type { UserOverviewOptions } from "./userOverview";
import {
  deriveOrganizationStats,
  validateOrganizationStatsArgs,
} from "./organizationStats";
import { deriveUserCalendar, validateUserCalendarArgs } from "./userCalendar";
import type { UserCalendarOptions } from "./userCalendar";
import { deriveUserFeed, validateUserFeedArgs } from "./userFeed";
import type { UserFeedOptions } from "./userFeed";
import { deriveUserStats, validateUserStatsArgs } from "./userStats";
import type { UserStatsOptions } from "./userStats";
import {
  deriveUserDomainOverview,
  validateUserDomainOverviewArgs,
} from "./userDomainOverview";
import type { UserDomainOverviewOptions } from "./userDomainOverview";
import type { ImpactOptions } from "./impact";
import {
  deriveOrchestrationFeed,
  validateOrchestrationFeedArgs,
} from "./orchestrationFeed";
import type { OrchestrationFeedOptions } from "./orchestrationFeed";
import {
  deriveOrchestrationOverview,
  validateOrchestrationOverviewArgs,
} from "./orchestrationOverview";
import type { OrchestrationOverviewOptions } from "./orchestrationOverview";
import {
  deriveOrchestrationCalendar,
  validateOrchestrationCalendarArgs,
} from "./orchestrationCalendar";
import type { OrchestrationCalendarOptions } from "./orchestrationCalendar";
import {
  deriveOrchestrationStats,
  validateOrchestrationStatsArgs,
} from "./orchestrationStats";
import { derivePipelineCalendar, validatePipelineCalendarArgs } from "./pipelineCalendar";
import type { PipelineCalendarOptions } from "./pipelineCalendar";
import { derivePipelineFeed, validatePipelineFeedArgs } from "./pipelineFeed";
import type { PipelineFeedOptions } from "./pipelineFeed";
import { derivePipelineOverview, validatePipelineOverviewArgs } from "./pipelineOverview";
import type { PipelineOverviewOptions } from "./pipelineOverview";
import { derivePipelineStats, validatePipelineStatsArgs } from "./pipelineStats";
import { deriveProjectCalendar, validateProjectCalendarArgs } from "./projectCalendar";
import type { ProjectCalendarOptions } from "./projectCalendar";
import {
  deriveProjectDomainOverview,
  validateProjectDomainOverviewArgs,
} from "./projectDomainOverview";
import type { ProjectDomainOverviewOptions } from "./projectDomainOverview";
import { deriveProjectFeed, validateProjectFeedArgs } from "./projectFeed";
import type { ProjectFeedOptions } from "./projectFeed";
import {
  deriveProjectOverview,
  validateProjectOverviewArgs,
} from "./projectOverview";
import type { ProjectOverviewOptions } from "./projectOverview";
import { deriveProjectStats, validateProjectStatsArgs } from "./projectStats";
import { deriveProviderFeed, validateProviderFeedArgs } from "./providerFeed";
import type { ProviderFeedOptions } from "./providerFeed";
import { deriveProviderOverview } from "./providerOverview";
import { deriveCapabilityOverview, isKnownCapability } from "./capabilityOverview";
import { deriveCapabilityFeed, validateCapabilityFeedArgs } from "./capabilityFeed";
import type { CapabilityFeedOptions } from "./capabilityFeed";
import {
  deriveCapabilityDomainOverview,
  validateCapabilityDomainOverviewArgs,
} from "./capabilityDomainOverview";
import type { CapabilityDomainOverviewOptions } from "./capabilityDomainOverview";
import { deriveCapabilityStats } from "./capabilityStats";
import { deriveProviderStats, validateProviderStatsArgs } from "./providerStats";
import {
  deriveProviderDomainOverview,
  validateProviderDomainOverviewArgs,
} from "./providerDomainOverview";
import type { ProviderDomainOverviewOptions } from "./providerDomainOverview";
import { derivePublishCalendar, validatePublishCalendarArgs } from "./publishCalendar";
import type { PublishCalendarOptions } from "./publishCalendar";
import {
  derivePublishDomainOverview,
  validatePublishDomainOverviewArgs,
} from "./publishDomainOverview";
import type { PublishDomainOverviewOptions } from "./publishDomainOverview";
import { derivePublishFeed, validatePublishFeedArgs } from "./publishFeed";
import type { PublishFeedOptions } from "./publishFeed";
import {
  derivePublishOverview,
  validatePublishOverviewArgs,
} from "./publishOverview";
import { derivePublishStats, validatePublishStatsArgs } from "./publishStats";
import { deriveRetryCalendar, validateRetryCalendarArgs } from "./retryCalendar";
import type { RetryCalendarOptions } from "./retryCalendar";
import {
  deriveRetryDomainOverview,
  validateRetryDomainOverviewArgs,
} from "./retryDomainOverview";
import type { RetryDomainOverviewOptions } from "./retryDomainOverview";
import { deriveRetryFeed, validateRetryFeedArgs } from "./retryFeed";
import type { RetryFeedOptions } from "./retryFeed";
import { deriveRetryOverview, validateRetryOverviewArgs } from "./retryOverview";
import type { RetryOverviewOptions } from "./retryOverview";
import { deriveRetryStats, validateRetryStatsArgs } from "./retryStats";
import {
  ASSETS,
  ASSET_RELATIONSHIPS,
  ASSET_VERSIONS,
  AUDIT_TRAILS,
  COMMENTS,
  CONVERSATIONS,
  CURRENT_USER,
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
  STORAGE_STATS,
  UPLOADS,
  USERS,
} from "./mock/data";
import { createHttpApiClient } from "./httpApiClient";
import { deriveSearchResponse, validateSearchArgs } from "./search";
import type { SearchOptions } from "./search";
import { deriveSearchCalendar, validateSearchCalendarArgs } from "./searchCalendar";
import type { SearchCalendarOptions } from "./searchCalendar";
import {
  deriveSearchDomainOverview,
  validateSearchDomainOverviewArgs,
} from "./searchDomainOverview";
import type { SearchDomainOverviewOptions } from "./searchDomainOverview";
import { deriveSearchFeed, validateSearchFeedArgs } from "./searchFeed";
import type { SearchFeedOptions } from "./searchFeed";
import { deriveSearchOverview, validateSearchOverviewArgs } from "./searchOverview";
import type { SearchOverviewOptions } from "./searchOverview";
import { deriveSearchStats, validateSearchStatsArgs } from "./searchStats";
import { deriveSearchSuggest, validateSearchSuggestArgs } from "./searchSuggest";
import type { SearchSuggestOptions } from "./searchSuggest";
import { deriveTagCalendar, validateTagCalendarArgs } from "./tagCalendar";
import type { TagCalendarOptions } from "./tagCalendar";
import {
  deriveTagDomainOverview,
  validateTagDomainOverviewArgs,
} from "./tagDomainOverview";
import type { TagDomainOverviewOptions } from "./tagDomainOverview";
import { deriveTagFeed, validateTagFeedArgs } from "./tagFeed";
import type { TagFeedOptions } from "./tagFeed";
import { deriveMessageCalendar, validateMessageCalendarArgs } from "./messageCalendar";
import type { MessageCalendarOptions } from "./messageCalendar";
import { deriveMessageFeed, validateMessageFeedArgs } from "./messageFeed";
import type { MessageFeedOptions } from "./messageFeed";
import {
  deriveMessageDomainOverview,
  validateMessageDomainOverviewArgs,
} from "./messageDomainOverview";
import type { MessageDomainOverviewOptions } from "./messageDomainOverview";
import { deriveMessageStats, validateMessageStatsArgs } from "./messageStats";
import type { MessageStatsOptions } from "./messageStats";
import { deriveTagIndex, validateTagArgs } from "./tags";
import { deriveTagOverview, validateTagOverviewArgs } from "./tagOverview";
import { deriveTagStats, validateTagStatsArgs } from "./tagStats";
import { deriveUploadCalendar, validateUploadCalendarArgs } from "./uploadCalendar";
import type { UploadCalendarOptions } from "./uploadCalendar";
import {
  deriveUploadDomainOverview,
  validateUploadDomainOverviewArgs,
} from "./uploadDomainOverview";
import type { UploadDomainOverviewOptions } from "./uploadDomainOverview";
import { deriveUploadFeed, validateUploadFeedArgs } from "./uploadFeed";
import type { UploadFeedOptions } from "./uploadFeed";
import { deriveUploadOverview, validateUploadOverviewArgs } from "./uploadOverview";
import { deriveUploadStats, validateUploadStatsArgs } from "./uploadStats";
import { deriveVersionCalendar, validateVersionCalendarArgs } from "./versionCalendar";
import type { VersionCalendarOptions } from "./versionCalendar";
import {
  deriveVersionDomainOverview,
  validateVersionDomainOverviewArgs,
} from "./versionDomainOverview";
import type { VersionDomainOverviewOptions } from "./versionDomainOverview";
import { deriveVersionFeed, validateVersionFeedArgs } from "./versionFeed";
import type { VersionFeedOptions } from "./versionFeed";
import { deriveVersionOverview, validateVersionOverviewArgs } from "./versionOverview";
import type { VersionOverviewOptions } from "./versionOverview";
import { deriveVersionStats, validateVersionStatsArgs } from "./versionStats";
import type { TagOptions } from "./tags";
import type { TagOverviewOptions } from "./tagOverview";
import type { TagStatsOptions } from "./tagStats";

/**
 * C2 parity guard: the live and mock transports must return identical payloads
 * for the same seeded backend. The fake fetch below serves `lib/mock/data`
 * through the real HTTP paths, so any drift in filtering, sorting, view-model
 * assembly or query-string handling fails here.
 */

const NOT_FOUND = Symbol("not-found");

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    headers: { get: () => null },
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

function resolveSeed(path: string, params: URLSearchParams): unknown {
  const pathParts = path.split("/");
  const id = pathParts[pathParts.length - 1];

  // Health/version probes are config-derived on the live router, not asset
  // seeds; mirror the shared payloads so both transports agree exactly (C729).
  if (path === "/health") return deriveHealth();
  if (path === "/version") return deriveVersion();

  // The authoritative audit feed is derived by the backend, not a raw seed;
  // emulate that derivation over the same asset/job-derived trail seeds.
  if (/^\/projects\/[^/]+\/audit$/.test(path)) {
    const projectId = pathParts[2] ?? "";
    const trail = AUDIT_TRAILS.find((entry) => entry.project_id === projectId);
    if (!trail) return NOT_FOUND;
    const kind = params.get("kind");
    const since = params.get("since");
    const until = params.get("until");
    const limitRaw = params.get("limit");
    const query: AuditQuery = {
      ...(kind ? { kind: kind as AuditQuery["kind"] } : {}),
      ...(since ? { since } : {}),
      ...(until ? { until } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    return filterAuditTrail(trail, query);
  }

  // Authoritative single activity-event overview derives a compact snapshot
  // from the same canonical feed as `/activity` and `/activity/stats`; mirror the
  // router/repository 422 id + recent_limit validation and the 404 envelope over
  // the shared seeds so live and mock agree exactly (C290). This must precede
  // the literal /activity and /activity/stats branches below.
  if (/^\/activity\/[^/]+\/overview$/.test(path)) {
    const eventId = pathParts[2] ?? "";
    const recentLimitRaw = params.get("recent_limit");
    const options: ActivityOverviewOptions =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {};
    try {
      validateActivityOverviewArgs(eventId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveActivityOverview(
        eventId,
        {
          assets: ASSETS,
          jobs: JOBS,
          comments: COMMENTS,
          projects: PROJECTS,
          now: REFERENCE_NOW,
        },
        options,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative activity calendar buckets the same activity feed derivation by
  // UTC day; reproduce the router's 422 validation and unknown-project 404 over
  // the shared seeds so live and mock agree exactly (C382). This must precede
  // the literal /activity and /activity/stats branches below.
  if (path === "/activity/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateActivityCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveActivityCalendar(ASSETS, JOBS, COMMENTS, REFERENCE_NOW, options);
  }

  // Authoritative activity-domain overview combines the same stats/feed
  // projections as the live `/activity/overview` endpoint from the shared
  // asset/job/comment seeds; mirror its 422 validation, unknown-project 404 and
  // repository derivation so live and mock agree exactly (C513). Only
  // `recent_events` is bounded by `recent_limit`; counts/breakdowns/recency stay
  // whole-scope.
  if (path === "/activity/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: ActivityDomainOverviewOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateActivityDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (options.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
      return NOT_FOUND;
    }
    return deriveActivityDomainOverview(
      ASSETS,
      JOBS,
      COMMENTS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative activity statistics reuse the same feed derivation over the
  // asset/job/comment stores, then aggregate it. Mirror the router's 422
  // validation, unknown-project 404 and repository aggregation over the seeds.
  if (path === "/activity/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateActivityStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveActivityStats(ASSETS, JOBS, COMMENTS, REFERENCE_NOW, options);
  }

  // Authoritative workspace activity is derived from the same asset/job/comment
  // stores on every call; reproduce the router's 422 validation, 404 for an
  // unknown project scope and the repository derivation over the shared seeds.
  if (path === "/activity") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: ActivityOptions = {
      ...(projectId ? { projectId } : {}),
      ...(kindRaw ? { kind: kindRaw as ActivityOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateActivityArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (options.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
      return NOT_FOUND;
    }
    return deriveActivityFeed(ASSETS, JOBS, COMMENTS, options);
  }

  // Authoritative single timeline-entry overview derives a compact snapshot from
  // the same feed derivation as /timeline and /timeline/stats; mirror the router's
  // 422 key/limit validation and well-formed-unknown 404 over the shared seeds so
  // live and mock agree exactly (C374). This must precede the literal /timeline
  // and /timeline/stats branches below.
  if (/^\/timeline\/[^/]+\/overview$/.test(path)) {
    const entryKey = decodeURIComponent(pathParts[2] ?? "");
    const recentLimitRaw = params.get("recent_limit");
    const options =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : undefined;
    try {
      validateTimelineOverviewArgs(entryKey, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveTimelineOverview(
        entryKey,
        {
          projects: PROJECTS,
          assets: ASSETS,
          jobs: JOBS,
          conversations: CONVERSATIONS,
          messages: MESSAGES,
          comments: COMMENTS,
          uploads: UPLOADS,
          now: REFERENCE_NOW,
        },
        options,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative timeline activity calendar buckets the same cross-domain feed
  // derivation by UTC day; reproduce the router's 422 validation and
  // unknown-project 404 over the shared seeds so live and mock agree exactly
  // (C378). This must precede the literal /timeline and /timeline/stats branches
  // below.
  if (path === "/timeline/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateTimelineCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveTimelineCalendar(
      {
        projects: PROJECTS,
        assets: ASSETS,
        jobs: JOBS,
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        comments: COMMENTS,
        uploads: UPLOADS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative timeline statistics reuse the same feed derivation with an
  // unlimited limit; reproduce the router's 422 validation and unknown-project
  // 404 over the shared seeds so live and mock agree exactly (C369).
  if (path === "/timeline/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateTimelineStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveTimelineStats(
      {
        projects: PROJECTS,
        assets: ASSETS,
        jobs: JOBS,
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        comments: COMMENTS,
        uploads: UPLOADS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Compact authoritative timeline-domain overview combines the stats and feed
  // projections; mirror the router's 422 validation and unknown-project 404 over
  // the shared seeds so live and mock agree exactly (C570).
  if (path === "/timeline/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const recentLimitRaw = params.get("recent_limit");
    const options: TimelineDomainOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(kindRaw ? { kind: kindRaw as TimelineDomainOverviewOptions["kind"] } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateTimelineDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveTimelineDomainOverview(
      {
        projects: PROJECTS,
        assets: ASSETS,
        jobs: JOBS,
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        comments: COMMENTS,
        uploads: UPLOADS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative unified timeline is derived from the same stores the individual
  // feeds read; reproduce the router's 422 validation and unknown-project 404
  // over the shared seeds so live and mock agree exactly (C365).
  if (path === "/timeline") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: TimelineOptions = {
      ...(projectId ? { projectId } : {}),
      ...(kindRaw ? { kind: kindRaw as TimelineOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateTimelineArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (options.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
      return NOT_FOUND;
    }
    return deriveTimeline(
      {
        projects: PROJECTS,
        assets: ASSETS,
        jobs: JOBS,
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        comments: COMMENTS,
        uploads: UPLOADS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative search index stats count the same document stores the search
  // reads; reproduce the router's 422 validation, unknown-project 404 and the
  // repository's aggregation over the shared seeds.
  if (path === "/search/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateSearchStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveSearchStats(PROJECTS, ASSETS, CONVERSATIONS, REFERENCE_NOW, options);
  }

  // Authoritative search-domain overview combines the stats-shared whole-scope
  // count/breakdown/recency with a bounded newest-first document page, mirroring
  // the literal `/search/overview` router branch. Reproduce its 422 validation,
  // unknown-project 404 and repository derivation over the shared seeds so live
  // and mock agree exactly (C555). This literal path precedes the dynamic
  // /search/feed, /search/calendar, /search/stats and /search/{...} branches.
  if (path === "/search/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: SearchDomainOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateSearchDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveSearchDomainOverview(
      PROJECTS,
      ASSETS,
      CONVERSATIONS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative search feed derives the same newest-first document view as
  // the `/search/feed` endpoint; reproduce its 422 validation, unknown-project
  // 404 and repository derivation over the shared seeds.
  if (path === "/search/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: SearchFeedOptions = {
      ...(projectId ? { projectId } : {}),
      ...(kindRaw !== null ? { kind: kindRaw as SearchFeedOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateSearchFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveSearchFeed(PROJECTS, ASSETS, CONVERSATIONS, REFERENCE_NOW, options);
  }

  // Authoritative search-document calendar buckets the same document feed by
  // UTC day; reproduce its 422 validation, unknown-project 404 and derivation.
  if (path === "/search/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: SearchCalendarOptions = {
      ...(projectId ? { projectId } : {}),
      ...(kindRaw !== null ? { kind: kindRaw as SearchCalendarOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateSearchCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveSearchCalendar(PROJECTS, ASSETS, CONVERSATIONS, REFERENCE_NOW, options);
  }

  // Authoritative single search-document overview derives the same snapshot as
  // the `/search/{kind}/{id}/overview` endpoint from the canonical feed. Mirror
  // the router's 422 kind/id/limit validation and the repository's 404 envelope
  // over the shared seeds so live and mock agree exactly (C306). The specific
  // `/overview` regex cannot collide with the literal /search/feed or
  // /search/stats branches.
  if (/^\/search\/[^/]+\/[^/]+\/overview$/.test(path)) {
    const kind = (pathParts[2] ?? "") as SearchResultKind;
    const id = pathParts[3] ?? "";
    const recentLimitRaw = params.get("recent_limit");
    const options: SearchOverviewOptions =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {};
    try {
      validateSearchOverviewArgs(kind, id, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveSearchOverview(
        kind,
        id,
        { projects: PROJECTS, assets: ASSETS, conversations: CONVERSATIONS, now: REFERENCE_NOW },
        options,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative upload statistics derive the same ticket collection the
  // `/uploads/stats` endpoint reads; mirror its 422 validation, unknown-project
  // 404 and repository aggregation over the shared upload seeds.
  if (path === "/uploads/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateUploadStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveUploadStats(UPLOADS, REFERENCE_NOW, options);
  }

  // Authoritative upload calendar buckets the same upload-feed derivation by
  // UTC day; reproduce the router's 422 validation, unknown-project 404 and
  // repository derivation over the shared seeds so live and mock agree exactly
  // (C406). This literal path must precede any dynamic /uploads/{...} branch.
  if (path === "/uploads/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: UploadCalendarOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateUploadCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveUploadCalendar(UPLOADS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative upload feed derives the same newest-first ticket view as the
  // `/uploads/feed` endpoint from the shared upload seeds; mirror its 422
  // validation, unknown-project 404, page bound and repository derivation so
  // live and mock agree exactly. This must follow `/uploads/stats` above.
  if (path === "/uploads/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: UploadFeedOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateUploadFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveUploadFeed(UPLOADS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative upload-domain overview combines the same stats/feed
  // projections as the live `/uploads/overview` endpoint from the shared
  // upload/project seeds; mirror its 422 validation, unknown-project 404 and
  // repository derivation so live and mock agree exactly (C504). This literal
  // path must precede the `/uploads/{id}/overview` branch below.
  if (path === "/uploads/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: UploadDomainOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateUploadDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveUploadDomainOverview(UPLOADS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative single-upload-ticket overview derives a compact snapshot from
  // the same upload/project stores as the live `/uploads/{id}/overview` endpoint;
  // mirror the router's 422 id validation, unknown-ticket 404 and repository
  // derivation so live and mock agree exactly (C246).
  if (/^\/uploads\/[^/]+\/overview$/.test(path)) {
    const uploadId = pathParts[2] ?? "";
    try {
      validateUploadOverviewArgs(uploadId);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!UPLOADS.some((upload) => upload.upload_id === uploadId)) return NOT_FOUND;
    return deriveUploadOverview(uploadId, UPLOADS, PROJECTS, REFERENCE_NOW);
  }

  // Authoritative job event feed derives the same event collection the
  // `/events/feed` endpoint reads; mirror its 422 validation, unknown-project
  // 404 and newest-first repository derivation (with the job/project join).
  if (path === "/events/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const type = params.get("type") ?? undefined;
    const rawLimit = params.get("limit");
    const options: EventFeedOptions = {
      projectId,
      type: type as EventFeedOptions["type"],
      limit: rawLimit !== null ? Number(rawLimit) : undefined,
    };
    try {
      validateEventFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveEventFeed(JOB_EVENTS, JOBS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative event calendar reuses the same event-feed derivation, bucketing
  // events by UTC timestamp day with a zero-filled canonical type breakdown.
  // Mirror the router's 422 validation and the feed's unknown-project 404 over the
  // shared seeds; this literal path precedes the dynamic /events branches.
  if (path === "/events/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const type = params.get("type") ?? undefined;
    const rawLimit = params.get("limit");
    const options: EventCalendarOptions = {
      projectId,
      type: type as EventCalendarOptions["type"],
      limit: rawLimit !== null ? Number(rawLimit) : undefined,
    };
    try {
      validateEventCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveEventCalendar(JOB_EVENTS, JOBS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative job event statistics derive the same event collection the
  // `/events/stats` endpoint reads; mirror its 422 validation, unknown-project
  // 404 and repository aggregation (with the job join) over the shared seeds.
  if (path === "/events/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateEventStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveEventStats(JOB_EVENTS, JOBS, REFERENCE_NOW, options);
  }

  // Authoritative event-domain overview combines the `/events/stats` whole-scope
  // view with the bounded `/events/feed` recent page over the same event seeds;
  // mirror the router's 422 validation and unknown-project 404 so both transports
  // agree exactly (C534). This literal path precedes the dynamic event branches.
  if (path === "/events/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const rawRecentLimit = params.get("recent_limit");
    const options: EventDomainOverviewOptions = {
      projectId,
      recentLimit: rawRecentLimit !== null ? Number(rawRecentLimit) : undefined,
    };
    try {
      validateEventDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveEventDomainOverview(JOB_EVENTS, JOBS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative single-retried-job overview derives a compact snapshot from
  // the same ledger/job/project stores as `/retries/{id}/overview`; mirror the
  // router's 422 id + recent_limit validation and both 404 envelopes over the
  // shared seeds so live and mock agree exactly (C286). This must precede the
  // literal /retries/feed and /retries/stats branches below.
  if (/^\/retries\/[^/]+\/overview$/.test(path)) {
    const jobId = pathParts[2] ?? "";
    const recentLimitRaw = params.get("recent_limit");
    const options: RetryOverviewOptions =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {};
    try {
      validateRetryOverviewArgs(jobId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveRetryOverview(
        jobId,
        { retries: JOB_RETRIES, jobs: JOBS, projects: PROJECTS, now: REFERENCE_NOW },
        options,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative retry-domain overview combines the same stats/feed projections
  // as the live `/retries/overview` endpoint from the shared ledger/job/project
  // seeds; mirror its 422 validation, unknown-project 404 and repository
  // derivation so live and mock agree exactly (C552). This literal path must
  // precede the /retries/calendar, /retries/feed, /retries/stats and dynamic
  // /retries/{...} branches below.
  if (path === "/retries/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: RetryDomainOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateRetryDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveRetryDomainOverview(JOB_RETRIES, JOBS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative retry calendar buckets the same retry-feed projection by UTC
  // day; reproduce the router's 422 validation, unknown-project 404 and repository
  // derivation over the shared seeds so live and mock agree exactly (C426). This
  // must precede the dynamic /retries/{...} branch below.
  if (path === "/retries/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const rawLimit = params.get("limit");
    const options: RetryCalendarOptions = {
      ...(projectId ? { projectId } : {}),
      ...(rawLimit !== null ? { limit: Number(rawLimit) } : {}),
    };
    try {
      validateRetryCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveRetryCalendar(JOB_RETRIES, JOBS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative job retry feed derives the same ledger the `/retries/feed`
  // endpoint reads, joined to jobs/projects over the shared seeds; mirror its
  // 422 validation, unknown-project 404, page bound and newest-first repository
  // derivation so live and mock agree exactly. This must precede any dynamic
  // /retries/{...} branch below.
  if (path === "/retries/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const rawLimit = params.get("limit");
    const options: RetryFeedOptions = {
      projectId,
      limit: rawLimit !== null ? Number(rawLimit) : undefined,
    };
    try {
      validateRetryFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveRetryFeed(JOB_RETRIES, JOBS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative job retry statistics derive the same ledger the
  // `/retries/stats` endpoint reads, joined to jobs for project attribution;
  // mirror its 422 validation, unknown-project 404 and repository aggregation.
  if (path === "/retries/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateRetryStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveRetryStats(JOB_RETRIES, JOBS, REFERENCE_NOW, options);
  }

  // Authoritative version-domain overview combines the same stats and feed
  // projections the dedicated endpoints use; mirror the router's 422 validation
  // and repository derivation over the shared version/asset/project seeds so
  // live and mock agree exactly. An unknown project is a shared 404 here. This
  // literal path must precede any dynamic /versions/{...} branch below.
  if (path === "/versions/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: VersionDomainOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateVersionDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveVersionDomainOverview(ASSET_VERSIONS, ASSETS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative asset version feed derives the same newest-first view as the
  // `/versions/feed` endpoint from the shared version/asset/project seeds;
  // mirror its 422 validation, unknown-project 404, page bound and repository
  // derivation so live and mock agree exactly. This must precede any dynamic
  // /versions/{...} branch below.
  if (path === "/versions/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: VersionFeedOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateVersionFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveVersionFeed(ASSET_VERSIONS, ASSETS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative version calendar buckets the same version-feed derivation by
  // UTC day; reproduce the router's 422 validation, unknown-project 404 and
  // repository derivation over the shared seeds so live and mock agree exactly
  // (C394). This must precede any dynamic /versions/{...} branch below.
  if (path === "/versions/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: VersionCalendarOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateVersionCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveVersionCalendar(ASSET_VERSIONS, ASSETS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative asset version statistics derive the same ASSET_VERSIONS
  // collection the `/versions/stats` endpoint reads, attributed to each live
  // asset's project; mirror its 422 validation, unknown-project 404 and
  // repository aggregation (with soft-deleted-asset exclusion) over the seeds.
  if (path === "/versions/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateVersionStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveVersionStats(ASSET_VERSIONS, ASSETS, REFERENCE_NOW, options);
  }

  // Authoritative single publish-receipt overview derives a compact snapshot
  // from the same asset/project stores as `/publishes/{id}/overview`; mirror the
  // router's 422 id + recent_limit validation and both 404 envelopes over the
  // shared seeds so live and mock agree exactly (C278).
  if (/^\/publishes\/[^/]+\/overview$/.test(path)) {
    const assetId = pathParts[2] ?? "";
    const recentLimitRaw = params.get("recent_limit");
    const options =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : undefined;
    try {
      validatePublishOverviewArgs(assetId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return derivePublishOverview(
        assetId,
        { assets: ASSETS, projects: PROJECTS, now: REFERENCE_NOW },
        options,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative publish-domain overview combines the same stats and feed
  // projections the dedicated endpoints use; mirror the router's 422 validation
  // and repository derivation over the shared asset/project seeds so live and
  // mock agree exactly. An unknown project is a shared 404 here. This literal
  // path must precede the dynamic /publishes/{...} branches below.
  if (path === "/publishes/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: PublishDomainOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validatePublishDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return derivePublishDomainOverview(ASSETS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative publish calendar buckets the same publish-feed derivation by
  // UTC day; reproduce the router's 422 validation, unknown-project 404 and
  // repository derivation over the shared seeds so live and mock agree exactly
  // (C398). This literal path must precede any dynamic /publishes/{...} branch.
  if (path === "/publishes/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: PublishCalendarOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validatePublishCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return derivePublishCalendar(ASSETS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative publish statistics derive the same asset publish receipts the
  // `/publishes/stats` endpoint reads; mirror its 422 validation, unknown-project
  // 404 and repository aggregation (with soft-deleted/malformed-receipt
  // exclusion) over the shared seeds so live and mock agree exactly.
  if (path === "/publishes/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validatePublishStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return derivePublishStats(ASSETS, REFERENCE_NOW, options);
  }

  // Authoritative publish feed derives the same newest-first deliverable view as
  // the `/publishes` endpoint from the shared asset receipts; mirror its 422
  // validation, unknown-project 404, page bound and repository derivation so
  // live and mock agree exactly. This must follow `/publishes/stats` above.
  if (path === "/publishes") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: PublishFeedOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validatePublishFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return derivePublishFeed(ASSETS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative cross-domain search is derived from the same document stores
  // on every call; reproduce the router's 422 validation and the repository's
  // ranking over the shared seeds so live and mock agree exactly.
  if (path === "/search") {
    const q = params.get("q") ?? "";
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: SearchOptions = {
      ...(kindRaw ? { kind: kindRaw as SearchOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateSearchArgs(q, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveSearchResponse(q, PROJECTS, ASSETS, CONVERSATIONS, options);
  }

  // Authoritative cross-domain autocomplete derives compact suggestions from
  // the same document stores and ranking as `/search`; reproduce the router's
  // 422 validation over the shared seeds so live and mock agree exactly.
  if (path === "/search/suggest") {
    const q = params.get("q") ?? "";
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: SearchSuggestOptions = {
      ...(kindRaw ? { kind: kindRaw as SearchSuggestOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateSearchSuggestArgs(q, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveSearchSuggest(q, PROJECTS, ASSETS, CONVERSATIONS, options);
  }

  // Authoritative dashboard summary is derived from the same stores on every
  // call; reproduce the router's 422 validation and the repository derivation.
  if (path === "/dashboard") {
    const limitRaw = params.get("recent_limit");
    const options = limitRaw !== null ? { recentLimit: Number(limitRaw) } : {};
    try {
      validateDashboardArgs(options.recentLimit);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveDashboardSummary(
      {
        projects: PROJECTS,
        assets: ASSETS,
        conversations: CONVERSATIONS,
        jobs: JOBS,
        providers: PROVIDERS,
        extensions: EXTENSIONS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace command-center snapshot reuses the canonical
  // health and activity derivations over the same stores; reproduce the router's
  // 422 validation and unknown-project 404 so both transports agree (C581).
  if (path === "/workspace/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: WorkspaceOverviewOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateWorkspaceOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveWorkspaceOverview(
        {
          projects: PROJECTS,
          assets: ASSETS,
          conversations: CONVERSATIONS,
          jobs: JOBS,
          comments: COMMENTS,
          providers: PROVIDERS,
          extensions: EXTENSIONS,
          now: REFERENCE_NOW,
        },
        options,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative workspace project board reuses the canonical project-overview
  // and workspace-health derivations over the same stores; reproduce the router's
  // 422 validation so both transports agree (C585).
  if (path === "/workspace/projects") {
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: WorkspaceProjectBoardOptions = {
      ...(statusRaw !== null
        ? { status: statusRaw as WorkspaceProjectBoardOptions["status"] }
        : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceProjectBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveWorkspaceProjectBoard(
      {
        projects: PROJECTS,
        assets: ASSETS,
        assetVersions: ASSET_VERSIONS,
        conversations: CONVERSATIONS,
        jobs: JOBS,
        comments: COMMENTS,
        presence: PRESENCE,
        providers: PROVIDERS,
        extensions: EXTENSIONS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace asset board reuses the canonical single-asset
  // overview derivation over the same asset stores; reproduce the router's 422
  // validation and unknown-project 404 so both transports agree (C588).
  if (path === "/workspace/assets") {
    const typeRaw = params.get("type");
    const statusRaw = params.get("status");
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceAssetBoardOptions = {
      ...(typeRaw !== null ? { type: typeRaw as WorkspaceAssetBoardOptions["type"] } : {}),
      ...(statusRaw !== null ? { status: statusRaw as WorkspaceAssetBoardOptions["status"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceAssetBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceAssetBoard(
      {
        projects: PROJECTS,
        assets: ASSETS,
        assetVersions: ASSET_VERSIONS,
        relationships: ASSET_RELATIONSHIPS,
        comments: COMMENTS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace job board reuses the canonical single-job overview
  // derivation over the same job/event/retry stores; reproduce the router's 422
  // validation and unknown-project 404 so both transports agree (C588).
  if (path === "/workspace/jobs") {
    const statusRaw = params.get("status");
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceJobBoardOptions = {
      ...(statusRaw !== null ? { status: statusRaw as WorkspaceJobBoardOptions["status"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceJobBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceJobBoard(
      {
        jobs: JOBS,
        events: JOB_EVENTS,
        retries: JOB_RETRIES,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace conversation board reuses the canonical
  // single-conversation overview derivation over the same conversation/message
  // stores; reproduce the router's 422 validation and unknown-project 404 so
  // both transports agree.
  if (path === "/workspace/conversations") {
    const roleRaw = params.get("role");
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceConversationBoardOptions = {
      ...(roleRaw !== null ? { role: roleRaw as WorkspaceConversationBoardOptions["role"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceConversationBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceConversationBoard(
      {
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace comment board reuses the canonical single-comment
  // overview derivation over the same comment/project stores; reproduce the
  // router's 422 validation and unknown-project 404 so both transports agree.
  if (path === "/workspace/comments") {
    const referenceRaw = params.get("reference");
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceCommentBoardOptions = {
      ...(referenceRaw !== null
        ? { reference: referenceRaw as WorkspaceCommentBoardOptions["reference"] }
        : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceCommentBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceCommentBoard(
      {
        comments: COMMENTS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace upload board reuses the canonical single-upload
  // overview derivation over the same upload/project stores; reproduce the
  // router's 422 validation and unknown-project 404 so both transports agree.
  if (path === "/workspace/uploads") {
    const statusRaw = params.get("status");
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceUploadBoardOptions = {
      ...(statusRaw !== null
        ? { status: statusRaw as WorkspaceUploadBoardOptions["status"] }
        : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceUploadBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceUploadBoard(UPLOADS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative workspace publish board reuses the canonical single-publication
  // overview derivation over the same asset/project stores; reproduce the router's
  // 422 validation and unknown-project 404 so both transports agree.
  if (path === "/workspace/publishes") {
    const typeRaw = params.get("type");
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspacePublishBoardOptions = {
      ...(typeRaw !== null
        ? { type: typeRaw as WorkspacePublishBoardOptions["type"] }
        : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspacePublishBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspacePublishBoard(ASSETS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative workspace event board reuses the canonical single-event
  // overview derivation over the same event/job/project stores; reproduce the
  // router's 422 validation and unknown-project 404 so both transports agree.
  if (path === "/workspace/events") {
    const typeRaw = params.get("type");
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceEventBoardOptions = {
      ...(typeRaw !== null ? { type: typeRaw as WorkspaceEventBoardOptions["type"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceEventBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceEvents(JOB_EVENTS, JOBS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative workspace version board reuses the canonical single-version
  // overview derivation over the same version/asset/project stores; reproduce the
  // router's 422 validation and unknown-project 404 so both transports agree.
  if (path === "/workspace/versions") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceVersionBoardOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceVersionBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceVersions(
      ASSET_VERSIONS,
      ASSETS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative workspace lineage board reuses the canonical single-relationship
  // overview derivation over the same relationship/asset/project stores; reproduce
  // the router's 422 validation and unknown-project 404 so both transports agree.
  if (path === "/workspace/lineage") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceLineageBoardOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceLineageBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceLineageBoard(
      {
        relationships: ASSET_RELATIONSHIPS,
        assets: ASSETS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace activity board reuses the canonical single-event
  // overview derivation over the same activity/asset/job/comment stores; reproduce
  // the router's 422 validation and unknown-project 404 so both transports agree.
  if (path === "/workspace/activity") {
    const kindRaw = params.get("kind");
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceActivityBoardOptions = {
      ...(kindRaw !== null ? { kind: kindRaw as WorkspaceActivityBoardOptions["kind"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceActivityBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceActivity(
      {
        assets: ASSETS,
        jobs: JOBS,
        comments: COMMENTS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace message board reuses the canonical single-message
  // overview derivation over the same message/conversation/project stores; reproduce
  // the router's 422 validation and unknown-project 404 so both transports agree.
  if (path === "/workspace/messages") {
    const roleRaw = params.get("role");
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceMessagesBoardOptions = {
      ...(roleRaw !== null ? { role: roleRaw as WorkspaceMessagesBoardOptions["role"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceMessagesBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceMessages(
      {
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace retry board reuses the canonical single-retry
  // overview derivation over the same retry-ledger/job/project stores; reproduce
  // the router's 422 validation and unknown-project 404 so both transports agree.
  if (path === "/workspace/retries") {
    const statusRaw = params.get("status");
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceRetriesBoardOptions = {
      ...(statusRaw !== null ? { status: statusRaw as WorkspaceRetriesBoardOptions["status"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceRetriesBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceRetries(
      { retries: JOB_RETRIES, jobs: JOBS, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative workspace extension board reuses the canonical extension-feed
  // and single-extension-overview derivations over the same installed-extension
  // store; reproduce the router's 422 validation so both transports agree.
  if (path === "/workspace/extensions") {
    const typeRaw = params.get("type");
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: WorkspaceExtensionsBoardOptions = {
      ...(typeRaw !== null ? { type: typeRaw as WorkspaceExtensionsBoardOptions["type"] } : {}),
      ...(statusRaw !== null ? { status: statusRaw as WorkspaceExtensionsBoardOptions["status"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceExtensionsBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveWorkspaceExtensions({ extensions: EXTENSIONS, now: REFERENCE_NOW }, options);
  }

  // Authoritative workspace provider board reuses the canonical provider-feed
  // and single-provider-overview derivations over the same static registry and
  // operation catalog; reproduce the router's 422 validation so both transports
  // agree (C643).
  if (path === "/workspace/providers") {
    const locationRaw = params.get("location");
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: WorkspaceProvidersBoardOptions = {
      ...(locationRaw !== null ? { location: locationRaw as WorkspaceProvidersBoardOptions["location"] } : {}),
      ...(statusRaw !== null ? { status: statusRaw as WorkspaceProvidersBoardOptions["status"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceProvidersBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveWorkspaceProviders(
      { providers: PROVIDERS, catalog: OPERATION_CATALOG, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative workspace capability board reuses the canonical capability-feed,
  // single-capability-overview and capability-stats derivations over the same
  // static registry/catalog; filters narrow only the breakdowns and the router's
  // 422 validation is reproduced so both transports agree (C652).
  if (path === "/workspace/capabilities") {
    const locationRaw = params.get("location");
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: WorkspaceCapabilityBoardOptions = {
      ...(locationRaw !== null
        ? { location: locationRaw as WorkspaceCapabilityBoardOptions["location"] }
        : {}),
      ...(statusRaw !== null
        ? { status: statusRaw as WorkspaceCapabilityBoardOptions["status"] }
        : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceCapabilityBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveWorkspaceCapabilities(
      { providers: PROVIDERS, catalog: OPERATION_CATALOG, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative workspace tag board reuses the canonical tag-feed,
  // single-tag-overview and tag-stats derivations over the same asset/project
  // seeds; project_id narrows only the breakdown and the router's 422/404
  // handling is reproduced so both transports agree (C696).
  if (path === "/workspace/tags") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceTagBoardOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceTagBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveWorkspaceTags(
        { assets: ASSETS, projects: PROJECTS, now: REFERENCE_NOW },
        options,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative workspace user board reuses the canonical user-feed,
  // single-user-overview and user-stats derivations over the shared auth/project
  // seeds; reproduce the router's 422 validation so both transports agree (C647).
  if (path === "/workspace/users") {
    const org = params.get("org_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceUsersBoardOptions = {
      ...(org ? { orgId: org } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceUsersBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveWorkspaceUsers(
      {
        users: USERS,
        organizations: ORGANIZATIONS,
        members: ORGANIZATION_MEMBERS,
        projects: PROJECTS,
        conversations: CONVERSATIONS,
        comments: COMMENTS,
        presence: PRESENCE,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace organization board reuses the canonical org-feed,
  // single-org-overview and org-stats derivations over the shared auth/project
  // seeds; reproduce the router's 422 validation so both transports agree (C659).
  if (path === "/workspace/organizations") {
    const org = params.get("org_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceOrganizationsBoardOptions = {
      ...(org ? { orgId: org } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceOrganizationsBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveWorkspaceOrganizations(
      {
        organizations: ORGANIZATIONS,
        members: ORGANIZATION_MEMBERS,
        users: USERS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace operation board reuses the canonical operation-feed,
  // single-operation-overview and operation-stats derivations over the shared
  // catalog/provider seeds; reproduce the router's 422 validation so both
  // transports agree (C663).
  if (path === "/workspace/operations") {
    const streamingRaw = params.get("streaming");
    const providerId = params.get("provider_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceOperationsBoardOptions = {
      ...(streamingRaw !== null
        ? {
            streaming: (streamingRaw === "true"
              ? true
              : streamingRaw === "false"
                ? false
                : streamingRaw) as boolean,
          }
        : {}),
      ...(providerId !== undefined ? { providerId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceOperationsBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveWorkspaceOperations(
      { catalog: OPERATION_CATALOG, providers: PROVIDERS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative workspace pipeline board reuses the canonical pipeline-feed,
  // single-chain-overview and pipeline-stats derivations over the shared
  // chain/job/asset/project seeds; reproduce the router's 422 validation and
  // unknown-project 404 so both transports agree (C667).
  if (path === "/workspace/pipelines") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspacePipelinesBoardOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspacePipelinesBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspacePipelines(
      {
        chains: PIPELINE_CHAINS,
        jobs: JOBS,
        assets: ASSETS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace search board reuses the canonical search feed,
  // single-document-overview and search-stats derivations over the shared
  // document stores; reproduce the router's 422 validation, unknown-project 404
  // and repository derivation so both transports agree (C675).
  if (path === "/workspace/search") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: WorkspaceSearchBoardOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(kindRaw !== null ? { kind: kindRaw as WorkspaceSearchBoardOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceSearchBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceSearch(
      { projects: PROJECTS, assets: ASSETS, conversations: CONVERSATIONS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative workspace collaboration board reuses the canonical
  // collaboration feed, single-signal-overview and collaboration-stats
  // derivations over the shared presence/comment stores; reproduce the router's
  // 422 validation, unknown-project 404 and repository derivation so both
  // transports agree (C680).
  if (path === "/workspace/collaboration") {
    const projectId = params.get("project_id") ?? undefined;
    const signalRaw = params.get("signal");
    const limitRaw = params.get("limit");
    const options: WorkspaceCollaborationBoardOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(signalRaw !== null
        ? { signal: signalRaw as WorkspaceCollaborationBoardOptions["signal"] }
        : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceCollaborationBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceCollaboration(
      { presences: PRESENCE, comments: COMMENTS, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative workspace timeline board reuses the canonical timeline feed,
  // single-entry-overview and timeline-stats derivations over the shared
  // cross-domain stores; reproduce the router's 422 validation, unknown-project
  // 404 and repository derivation so both transports agree (C683).
  if (path === "/workspace/timeline") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: WorkspaceTimelineBoardOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(kindRaw !== null ? { kind: kindRaw as WorkspaceTimelineBoardOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceTimelineBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceTimeline(
      {
        projects: PROJECTS,
        assets: ASSETS,
        jobs: JOBS,
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        comments: COMMENTS,
        uploads: UPLOADS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace orchestration board reuses the canonical
  // orchestration feed, plan/run-overview and orchestration-stats derivations
  // over the shared plan/run stores; reproduce the router's 422 validation,
  // unknown-project 404 and repository derivation so both transports agree
  // (C686).
  if (path === "/workspace/orchestration") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: WorkspaceOrchestrationBoardOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(kindRaw !== null ? { kind: kindRaw as WorkspaceOrchestrationBoardOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceOrchestrationBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceOrchestration(
      {
        plans: ORCHESTRATION_PLANS,
        runs: ORCHESTRATION_RUNS,
        projects: PROJECTS,
        jobs: JOBS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace calendar aggregates the same 23 canonical per-domain
  // calendar derivations the backend repository reads; reproduce the router's
  // 422 validation, unknown-project 404 and repository derivation so both
  // transports agree (C690).
  if (path === "/workspace/calendar") {
    const domainRaw = params.get("domain");
    const projectId = params.get("project_id") ?? undefined;
    const daysRaw = params.get("days");
    const options: WorkspaceCalendarOptions = {
      ...(domainRaw !== null ? { domain: domainRaw as WorkspaceCalendarOptions["domain"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(daysRaw !== null ? { days: Number(daysRaw) } : {}),
    };
    try {
      validateWorkspaceCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceCalendar(workspaceCalendarSeeds, options);
  }

  // Authoritative workspace stats rollup reads the same 23 canonical per-domain
  // stats derivations the backend repository uses; reproduce the router's 422
  // validation, unknown-project 404 and repository derivation so both transports
  // agree (C698).
  if (path === "/workspace/stats") {
    const domainRaw = params.get("domain");
    const projectId = params.get("project_id") ?? undefined;
    const options: WorkspaceStatsOptions = {
      ...(domainRaw !== null ? { domain: domainRaw as WorkspaceStatsOptions["domain"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
    };
    try {
      validateWorkspaceStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceStats(workspaceCalendarSeeds, options);
  }

  // Authoritative workspace domain directory reads each domain's record count
  // and active-day count from that domain's own stats/calendar derivations;
  // reproduce the router's 422 validation and unknown-project 404 so both
  // transports agree.
  if (path === "/workspace/domains") {
    const domainRaw = params.get("domain");
    const projectId = params.get("project_id") ?? undefined;
    const options: WorkspaceDomainsOptions = {
      ...(domainRaw !== null ? { domain: domainRaw as WorkspaceDomainsOptions["domain"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
    };
    try {
      validateWorkspaceDomainsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceDomains(workspaceCalendarSeeds, options);
  }

  // Authoritative workspace feed directory reads each domain's total and newest
  // active day from that domain's own feed/calendar derivations; reproduce the
  // router's 422 validation and unknown-project 404 so both transports agree.
  if (path === "/workspace/feeds") {
    const domainRaw = params.get("domain");
    const projectId = params.get("project_id") ?? undefined;
    const options: WorkspaceFeedsOptions = {
      ...(domainRaw !== null ? { domain: domainRaw as WorkspaceFeedsOptions["domain"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
    };
    try {
      validateWorkspaceFeedsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceFeeds(workspaceCalendarSeeds, options);
  }

  // Authoritative workspace peak directory reads each domain's busiest day from
  // that domain's own calendar derivation; reproduce the router's 422 validation
  // and unknown-project 404 so both transports agree.
  if (path === "/workspace/peaks") {
    const domainRaw = params.get("domain");
    const projectId = params.get("project_id") ?? undefined;
    const options: WorkspacePeaksOptions = {
      ...(domainRaw !== null ? { domain: domainRaw as WorkspacePeaksOptions["domain"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
    };
    try {
      validateWorkspacePeaksArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspacePeaks(workspaceCalendarSeeds, options);
  }

  // Authoritative workspace trend directory reads each domain's recent/prior
  // activity from that domain's own calendar derivation; reproduce the router's
  // 422 validation and unknown-project 404 so both transports agree.
  if (path === "/workspace/trends") {
    const domainRaw = params.get("domain");
    const projectId = params.get("project_id") ?? undefined;
    const windowRaw = params.get("window");
    const options: WorkspaceTrendsOptions = {
      ...(domainRaw !== null ? { domain: domainRaw as WorkspaceTrendsOptions["domain"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(windowRaw !== null ? { window: Number(windowRaw) } : {}),
    };
    try {
      validateWorkspaceTrendsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceTrends(workspaceCalendarSeeds, options);
  }

  // Authoritative workspace streak directory reads each domain's active days from
  // that domain's own calendar derivation; reproduce the router's 422 validation
  // and unknown-project 404 so both transports agree.
  if (path === "/workspace/streaks") {
    const domainRaw = params.get("domain");
    const projectId = params.get("project_id") ?? undefined;
    const windowRaw = params.get("window");
    const options: WorkspaceStreaksOptions = {
      ...(domainRaw !== null ? { domain: domainRaw as WorkspaceStreaksOptions["domain"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(windowRaw !== null ? { window: Number(windowRaw) } : {}),
    };
    try {
      validateWorkspaceStreaksArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceStreaks(workspaceCalendarSeeds, options);
  }

  // Authoritative workspace weekday-profile directory reads each domain's daily
  // record counts from its own calendar derivation; reproduce the router's 422
  // validation and unknown-project 404 so both transports agree.
  if (path === "/workspace/weekdays") {
    const domainRaw = params.get("domain");
    const projectId = params.get("project_id") ?? undefined;
    const windowRaw = params.get("window");
    const options: WorkspaceWeekdaysOptions = {
      ...(domainRaw !== null ? { domain: domainRaw as WorkspaceWeekdaysOptions["domain"] } : {}),
      ...(projectId !== undefined ? { projectId } : {}),
      ...(windowRaw !== null ? { window: Number(windowRaw) } : {}),
    };
    try {
      validateWorkspaceWeekdaysArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveWorkspaceWeekdays(workspaceCalendarSeeds, options);
  }

  // Authoritative workspace membership board reuses the canonical membership
  // feed, single-membership-overview and membership-stats derivations over the
  // shared auth/project seeds; reproduce the router's 422 validation so both
  // transports agree (C671). An unknown-but-valid org yields a zero-filled 200.
  if (path === "/workspace/memberships") {
    const orgId = params.get("org_id") ?? undefined;
    const role = params.get("role") ?? undefined;
    const limitRaw = params.get("limit");
    const options: WorkspaceMembershipsBoardOptions = {
      ...(orgId !== undefined ? { orgId } : {}),
      ...(role !== undefined ? { role: role as WorkspaceMembershipsBoardOptions["role"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateWorkspaceMembershipsBoardArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveWorkspaceMemberships(
      {
        organizations: ORGANIZATIONS,
        users: USERS,
        members: ORGANIZATION_MEMBERS,
        projects: PROJECTS,
        conversations: CONVERSATIONS,
        comments: COMMENTS,
        presence: PRESENCE,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative workspace operational-health snapshot is derived fresh from
  // the same provider/job/asset/extension stores on every call; reproduce the
  // router's 422 validation and unknown-project 404 so both transports agree
  // (C577).
  if (path === "/workspace/health") {
    const projectId = params.get("project_id") ?? undefined;
    const options: WorkspaceHealthOptions =
      projectId !== undefined ? { projectId } : {};
    try {
      validateWorkspaceHealthArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveWorkspaceHealth(
        {
          providers: PROVIDERS,
          jobs: JOBS,
          assets: ASSETS,
          extensions: EXTENSIONS,
          projects: PROJECTS,
          now: REFERENCE_NOW,
        },
        options,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative tag calendar buckets the same distinct-tag feed derivation
  // by UTC day; reproduce the router's 422 validation and unknown-project 404
  // over the shared seeds so live and mock agree exactly (C573). This literal
  // must precede the `/tags` index branch below.
  if (path === "/tags/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: TagCalendarOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateTagCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveTagCalendar({ assets: ASSETS, projects: PROJECTS, now: REFERENCE_NOW }, options);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative tag feed derives the same newest-first distinct-tag view as
  // the `/tags/feed` endpoint from the shared asset/project seeds; mirror its
  // 422 validation, unknown-project 404 and page bound over those seeds so live
  // and mock agree exactly (C325). This literal must precede the `/tags` index
  // branch below.
  if (path === "/tags/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: TagFeedOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateTagFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveTagFeed({ assets: ASSETS, projects: PROJECTS, now: REFERENCE_NOW }, options);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative tag statistics derive a compact snapshot from the same
  // asset/project stores as `/tags/stats`; mirror the router's 422 project-id
  // validation and unknown-project 404 over the shared seeds so live and mock
  // agree exactly (tag-stats follow-up). This literal must precede the `/tags`
  // index branch below.
  if (path === "/tags/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options: TagStatsOptions = projectId !== undefined ? { projectId } : {};
    try {
      validateTagStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveTagStats({ assets: ASSETS, projects: PROJECTS, now: REFERENCE_NOW }, options);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative tag-domain overview combines the same stats/feed projections
  // as the live `/tags/overview` endpoint from the shared asset/project seeds;
  // mirror its 422 validation, unknown-project 404 and repository derivation so
  // live and mock agree exactly (C509). This literal path must precede the
  // `/tags/{tag}/overview` branch below.
  if (path === "/tags/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: TagDomainOverviewOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateTagDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveTagDomainOverview(
        { assets: ASSETS, projects: PROJECTS, now: REFERENCE_NOW },
        options,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative single-tag overview derives a compact snapshot from the same
  // asset/project stores as `/tags/{tag}/overview`; mirror the router's 422
  // tag/project/limit validation and both 404 envelopes over the shared seeds
  // so live and mock agree exactly (C282). This must precede the `/tags` index
  // branch below.
  if (/^\/tags\/[^/]+\/overview$/.test(path)) {
    const tag = decodeURIComponent(pathParts[2] ?? "");
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: TagOverviewOptions = {
      ...(projectId !== undefined ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateTagOverviewArgs(tag, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveTagOverview(tag, { assets: ASSETS, projects: PROJECTS, now: REFERENCE_NOW }, options);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative tag facets are derived from the asset store on every call;
  // reproduce the router's 422 validation, unknown-project 404 and repository
  // derivation over the shared seeds so live and mock agree exactly.
  if (path === "/tags") {
    const projectId = params.get("project_id") ?? undefined;
    const prefixRaw = params.get("prefix");
    const limitRaw = params.get("limit");
    const options: TagOptions = {
      ...(projectId ? { projectId } : {}),
      ...(prefixRaw !== null ? { prefix: prefixRaw } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateTagArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (options.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
      return NOT_FOUND;
    }
    return deriveTagIndex(ASSETS, options);
  }

  // Authoritative downstream impact is derived from lineage relationships;
  // reproduce the router's 422 validation, unknown-root 404 and BFS derivation.
  if (/^\/assets\/[^/]+\/impact$/.test(path)) {
    const assetId = pathParts[2] ?? "";
    const depthRaw = params.get("max_depth");
    const options: ImpactOptions = depthRaw !== null ? { maxDepth: Number(depthRaw) } : {};
    try {
      validateImpactArgs(assetId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!ASSETS.some((asset) => asset.id === assetId)) return NOT_FOUND;
    return deriveAssetImpact(assetId, ASSETS, options);
  }

  // Authoritative project portfolio stats are derived from the project/asset/
  // conversation/job stores on every call; reproduce the router's 422 validation
  // and repository derivation over the shared seeds so live and mock agree.
  // This must precede the dynamic /projects/{id} detail branch below.
  if (path === "/projects/stats") {
    const org = params.get("org_id") ?? undefined;
    const options = org ? { orgId: org } : {};
    try {
      validateProjectStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveProjectStats(PROJECTS, ASSETS, CONVERSATIONS, JOBS, REFERENCE_NOW, options);
  }

  // Authoritative project-domain overview combines the same stats and feed
  // projections the dedicated endpoints use; mirror the router's 422 validation
  // and repository derivation over the shared project/asset/conversation/job/
  // organization seeds. An unknown-but-valid org yields a zero-filled snapshot
  // through both derivations. This must precede the dynamic /projects/{id}
  // branches below.
  if (path === "/projects/overview") {
    const org = params.get("org_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: ProjectDomainOverviewOptions = {
      ...(org ? { orgId: org } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateProjectDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveProjectDomainOverview(
      PROJECTS,
      ASSETS,
      CONVERSATIONS,
      JOBS,
      ORGANIZATIONS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative project calendar buckets the same project-feed projection by
  // UTC day; reproduce the router's 422 validation, org/lifecycle scopes and
  // repository derivation over the shared seeds so live and mock agree exactly
  // (C423). This must precede the dynamic /projects/{id} branches below.
  if (path === "/projects/calendar") {
    const org = params.get("org_id") ?? undefined;
    const lifecycleRaw = params.get("lifecycle");
    const limitRaw = params.get("limit");
    const options: ProjectCalendarOptions = {
      ...(org ? { orgId: org } : {}),
      ...(lifecycleRaw ? { lifecycle: lifecycleRaw as ProjectCalendarOptions["lifecycle"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateProjectCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveProjectCalendar(PROJECTS, ORGANIZATIONS, REFERENCE_NOW, options);
  }

  // Authoritative project feed derives the same newest-first view as the
  // `/projects/feed` endpoint from the shared project/organization seeds; mirror
  // its 422 validation, org/lifecycle scopes and repository derivation so live
  // and mock agree exactly. This must precede the /projects branches below.
  if (path === "/projects/feed") {
    const org = params.get("org_id") ?? undefined;
    const lifecycleRaw = params.get("lifecycle");
    const limitRaw = params.get("limit");
    const options: ProjectFeedOptions = {
      ...(org ? { orgId: org } : {}),
      ...(lifecycleRaw ? { lifecycle: lifecycleRaw as ProjectFeedOptions["lifecycle"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateProjectFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveProjectFeed(PROJECTS, ORGANIZATIONS, REFERENCE_NOW, options);
  }

  // Authoritative single-project overview derives a compact snapshot from the
  // same asset/job/conversation/comment/presence/version stores on every call;
  // mirror the router's 422 validation, unknown-project 404 and repository
  // derivation (including the shared publish receipt parser) over the seeds.
  // This must precede the dynamic /projects/{id} detail branch below.
  if (/^\/projects\/[^/]+\/overview$/.test(path)) {
    const projectId = pathParts[2] ?? "";
    const recentLimitRaw = params.get("recent_limit");
    const options: ProjectOverviewOptions =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {};
    try {
      validateProjectOverviewArgs(projectId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveProjectOverview(
      projectId,
      {
        projects: PROJECTS,
        assets: ASSETS,
        assetVersions: ASSET_VERSIONS,
        conversations: CONVERSATIONS,
        jobs: JOBS,
        comments: COMMENTS,
        presence: PRESENCE,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative engine export paths derive one row per published asset from
  // the same asset/project stores as `/projects/{id}/exports` (C14). Mirror the
  // router's UUID validation and unknown-project 404 over the shared seeds.
  // This must precede the dynamic /projects/{id} detail branch below.
  if (/^\/projects\/[^/]+\/exports$/.test(path)) {
    const projectId = pathParts[2] ?? "";
    try {
      validateExportProjectArgs(projectId);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveProjectExports(projectId, { assets: ASSETS, projects: PROJECTS });
  }

  if (path === "/projects") return PROJECTS;
  if (path.startsWith("/projects/")) return PROJECTS.find((p) => p.id === id) ?? NOT_FOUND;

  if (path === "/assets") {
    // The backend lists newest first before applying keyset/pagination limits.
    let assets = [...ASSETS].sort((a, b) => b.created_at.localeCompare(a.created_at));
    const projectId = params.get("project_id");
    const type = params.get("type");
    const tag = params.get("tag");
    const limit = Number(params.get("limit") ?? 200);
    if (projectId) assets = assets.filter((a) => a.project_id === projectId);
    if (type) assets = assets.filter((a) => a.type === type);
    if (tag) assets = assets.filter((a) => (a.tags ?? []).includes(tag));
    return assets.slice(0, limit);
  }
  // Authoritative asset inventory stats are derived from the asset store on
  // every call; reproduce the router's 422 validation, unknown-project 404 and
  // the repository derivation over the shared seeds so live and mock agree.
  if (path === "/assets/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateAssetStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveAssetStats(ASSETS, REFERENCE_NOW, options);
  }

  // Authoritative asset feed derives the same newest-first view as the
  // `/assets/feed` endpoint from the shared asset/project seeds; mirror its 422
  // validation, unknown-project 404, page bound and repository derivation so
  // live and mock agree exactly. This must precede the dynamic `/assets/{id}`
  // branch below.
  if (path === "/assets/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: AssetFeedOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateAssetFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveAssetFeed(ASSETS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative asset calendar buckets the same asset-feed derivation by UTC
  // day; reproduce the router's 422 validation, unknown-project 404 and repository
  // derivation over the shared seeds so live and mock agree exactly (C390). This
  // must precede the dynamic `/assets/{id}` branch below.
  if (path === "/assets/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const typeRaw = params.get("type");
    const limitRaw = params.get("limit");
    const options: AssetCalendarOptions = {
      ...(projectId ? { projectId } : {}),
      ...(typeRaw ? { type: typeRaw as AssetCalendarOptions["type"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateAssetCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveAssetCalendar(ASSETS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative asset-domain overview combines the same stats and feed
  // projections the dedicated endpoints use; mirror the router's 422 validation
  // and the unknown-project 404 over the shared asset/project seeds. This must
  // precede the dynamic /assets/{id} branch below.
  if (path === "/assets/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: AssetDomainOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateAssetDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveAssetDomainOverview(ASSETS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative single-asset overview derives a compact snapshot from the
  // same asset/version/relationship/comment stores on every call; mirror the
  // router's 422 validation, unknown-asset 404 and repository derivation over
  // the seeds. This must precede the dynamic /assets/{id} branch below.
  if (/^\/assets\/[^/]+\/overview$/.test(path)) {
    const assetId = pathParts[2] ?? "";
    const recentLimitRaw = params.get("recent_limit");
    const options: AssetOverviewOptions =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {};
    try {
      validateAssetOverviewArgs(assetId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!ASSETS.some((asset) => asset.id === assetId)) return NOT_FOUND;
    return deriveAssetOverview(
      assetId,
      {
        projects: PROJECTS,
        assets: ASSETS,
        assetVersions: ASSET_VERSIONS,
        relationships: ASSET_RELATIONSHIPS,
        comments: COMMENTS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative single-version overview derives a compact snapshot from the
  // same asset/version/project stores as the live
  // `/assets/{id}/versions/{version}/overview` endpoint; mirror the router's 422
  // id/version/limit validation, unknown-asset/unknown-version 404 and repository
  // derivation. This must precede the dynamic /assets/{id} branch below.
  if (/^\/assets\/[^/]+\/versions\/[^/]+\/overview$/.test(path)) {
    const assetId = pathParts[2] ?? "";
    const version = Number(pathParts[4]);
    const recentLimitRaw = params.get("recent_limit");
    const options: VersionOverviewOptions =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {};
    try {
      validateVersionOverviewArgs(assetId, version, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!ASSETS.some((asset) => asset.id === assetId)) return NOT_FOUND;
    try {
      return deriveVersionOverview(
        assetId,
        version,
        { projects: PROJECTS, assets: ASSETS, assetVersions: ASSET_VERSIONS, now: REFERENCE_NOW },
        options,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative single-asset engine export paths mirror `/assets/{id}/exports`:
  // UUID validation, unknown-asset 404 and the project-scoped derivation. This
  // must precede the dynamic /assets/{id} detail branch below.
  if (/^\/assets\/[^/]+\/exports$/.test(path)) {
    const assetId = pathParts[2] ?? "";
    try {
      validateExportAssetArgs(assetId);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!ASSETS.some((asset) => asset.id === assetId)) return NOT_FOUND;
    return deriveAssetExports(assetId, { assets: ASSETS, projects: PROJECTS });
  }

  if (path.startsWith("/assets/")) return ASSETS.find((a) => a.id === id) ?? NOT_FOUND;

  // Authoritative dispatch queue is derived from the job store on every call;
  // reproduce the router's 422 validation, unknown-project 404 and FIFO
  // derivation over the shared seeds so live and mock agree exactly. This must
  // precede the dynamic `/jobs/...` lookups below.
  if (path === "/jobs/queue") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: JobQueueOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateJobQueueArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveJobQueue(JOBS, REFERENCE_NOW, options);
  }

  // Authoritative job execution stats are derived from the job store on every
  // call; reproduce the router's 422 validation, unknown-project 404 and the
  // repository derivation over the shared seeds so live and mock agree exactly.
  if (path === "/jobs/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateJobStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveJobStats(JOBS, REFERENCE_NOW, options);
  }

  // Authoritative job feed derives the same newest-first view as the
  // `/jobs/feed` endpoint from the shared job/project seeds; mirror its 422
  // validation, unknown-project 404, status filter, page bound and repository
  // derivation so live and mock agree exactly. This must precede the dynamic
  // `/jobs/{id}` branch below.
  if (path === "/jobs/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: JobFeedOptions = {
      ...(projectId ? { projectId } : {}),
      ...(statusRaw ? { status: statusRaw as JobFeedOptions["status"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateJobFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveJobFeed(JOBS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative job-domain overview combines the same stats and feed
  // projections the dedicated endpoints use; mirror the router's 422 validation
  // and the unknown-project 404 over the shared job/project seeds. This must
  // precede the dynamic /jobs/{id} branch below.
  if (path === "/jobs/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: JobDomainOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateJobDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveJobDomainOverview(JOBS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative job calendar buckets the same job-feed projection by UTC day;
  // reproduce the router's 422 validation, unknown-project 404 and repository
  // derivation over the shared seeds so live and mock agree exactly (C386). This
  // must precede the dynamic `/jobs/{id}` lookups below.
  if (path === "/jobs/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: JobCalendarOptions = {
      ...(projectId ? { projectId } : {}),
      ...(statusRaw ? { status: statusRaw as JobCalendarOptions["status"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateJobCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveJobCalendar(JOBS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative single-job overview derives a compact snapshot from the same
  // job/event/retry/project stores on every call; mirror the router's 422
  // validation, unknown-job 404 and repository derivation over the seeds. This
  // must precede the dynamic `/jobs/{id}` detail branch below.
  if (/^\/jobs\/[^/]+\/overview$/.test(path)) {
    const jobId = pathParts[2] ?? "";
    const recentLimitRaw = params.get("recent_limit");
    const options: JobOverviewOptions =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {};
    try {
      validateJobOverviewArgs(jobId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!JOBS.some((job) => job.id === jobId)) return NOT_FOUND;
    return deriveJobOverview(
      jobId,
      { jobs: JOBS, events: JOB_EVENTS, retries: JOB_RETRIES, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative single-event overview derives a compact snapshot from the
  // same job/event/project stores; mirror the router's 422 validation and both
  // 404s (unknown job vs sequence absent from it). This must precede the
  // dynamic `/jobs/{id}` detail branch below.
  if (/^\/jobs\/[^/]+\/events\/[^/]+\/overview$/.test(path)) {
    const jobId = pathParts[2] ?? "";
    const seq = Number(pathParts[4] ?? "");
    const recentLimitRaw = params.get("recent_limit");
    const options: EventOverviewOptions =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {};
    try {
      validateEventOverviewArgs(jobId, seq, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!JOBS.some((job) => job.id === jobId)) return NOT_FOUND;
    if (!JOB_EVENTS.some((event) => event.job_id === jobId && event.seq === seq)) return NOT_FOUND;
    return deriveEventOverview(
      jobId,
      seq,
      { jobs: JOBS, events: JOB_EVENTS, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative per-job execution log is derived from the same JOB_EVENTS
  // stream the endpoint reads; mirror its 422 validation, unknown-job 404 and
  // repository derivation (severity filter + resume cursor + page) over seeds.
  if (/^\/jobs\/[^/]+\/logs$/.test(path)) {
    const jobId = pathParts[2] ?? "";
    const levelRaw = params.get("level");
    const sinceRaw = params.get("since_seq");
    const limitRaw = params.get("limit");
    const options: JobLogsOptions = {
      ...(levelRaw ? { level: levelRaw as JobLogsOptions["level"] } : {}),
      ...(sinceRaw !== null ? { sinceSeq: Number(sinceRaw) } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateJobLogsArgs(jobId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!JOBS.some((job) => job.id === jobId)) return NOT_FOUND;
    return deriveJobLogs(
      jobId,
      JOB_EVENTS.filter((event) => event.job_id === jobId),
      options,
    );
  }

  // Authoritative recoverable job-event stream (live GET /jobs/{id}/events):
  // mirror the router's 422 validation, unknown-job 404 and repository
  // derivation (seq >= since, sorted, next_seq after the last event) over seeds.
  if (/^\/jobs\/[^/]+\/events$/.test(path)) {
    const jobId = pathParts[2] ?? "";
    const sinceRaw = params.get("since");
    const options: JobEventFrameOptions =
      sinceRaw !== null ? { since: Number(sinceRaw) } : {};
    try {
      validateJobEventFrameArgs(jobId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!JOBS.some((job) => job.id === jobId)) return NOT_FOUND;
    return deriveJobEventFrame(
      jobId,
      JOB_EVENTS.filter((event) => event.job_id === jobId),
      options,
    );
  }

  if (path === "/jobs") {
    let jobs = [...JOBS];
    const projectId = params.get("project_id");
    const status = params.get("status");
    if (projectId) jobs = jobs.filter((j) => j.project_id === projectId);
    if (status) jobs = jobs.filter((j) => j.status === status);
    return jobs;
  }
  if (path.startsWith("/jobs/")) return JOBS.find((j) => j.id === id) ?? NOT_FOUND;

  // Authoritative single-provider overview derives a compact snapshot from the
  // same provider/catalog stores on every call; mirror the router's unknown
  // provider 404 and repository derivation over the seeds. This must precede
  // the dynamic `/providers/{id}` detail branch below.
  if (/^\/providers\/[^/]+\/overview$/.test(path)) {
    const providerId = pathParts[2] ?? "";
    if (!PROVIDERS.some((provider) => provider.id === providerId)) return NOT_FOUND;
    return deriveProviderOverview(providerId, PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW);
  }

  // Authoritative provider fleet stats are derived from the provider store on
  // every call; reproduce the router's 422 validation and repository derivation
  // over the shared seeds so live and mock agree. This must precede the dynamic
  // /providers/{id} detail branch below.
  if (path === "/providers/stats") {
    const locationRaw = params.get("location");
    const statusRaw = params.get("status");
    const options = {
      ...(locationRaw !== null ? { location: locationRaw as "local" | "studio" | "cloud" } : {}),
      ...(statusRaw !== null ? { status: statusRaw as "available" | "unavailable" | "degraded" } : {}),
    };
    try {
      validateProviderStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveProviderStats(PROVIDERS, REFERENCE_NOW, options);
  }

  // Authoritative provider feed derives the deterministic ascending
  // (name, provider_id) view from the same provider store as `/providers/stats`.
  // Mirror the router's 422 validation (location / status / limit) over the
  // shared seeds so live and mock agree. This must precede the dynamic
  // /providers/{id} detail branch below.
  if (path === "/providers/feed") {
    const locationRaw = params.get("location");
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: ProviderFeedOptions = {
      ...(locationRaw !== null ? { location: locationRaw as ProviderFeedOptions["location"] } : {}),
      ...(statusRaw !== null ? { status: statusRaw as ProviderFeedOptions["status"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateProviderFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveProviderFeed(PROVIDERS, REFERENCE_NOW, options);
  }

  // Authoritative provider-domain overview combines the stats + feed projections
  // over the same provider store. Mirror the router's 422 validation (location /
  // status / limit) so live and mock agree; this must precede the dynamic
  // /providers/{id} detail branch below.
  if (path === "/providers/overview") {
    const locationRaw = params.get("location");
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: ProviderDomainOverviewOptions = {
      ...(locationRaw !== null
        ? { location: locationRaw as ProviderDomainOverviewOptions["location"] }
        : {}),
      ...(statusRaw !== null
        ? { status: statusRaw as ProviderDomainOverviewOptions["status"] }
        : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateProviderDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveProviderDomainOverview(PROVIDERS, REFERENCE_NOW, options);
  }

  if (path === "/providers") return PROVIDERS;
  if (path.startsWith("/providers/")) return PROVIDERS.find((p) => p.id === id) ?? NOT_FOUND;

  // Authoritative capability-domain overview combines the whole-scope stats
  // totals/breakdowns with a bounded /capabilities/feed page over the same
  // catalog/provider stores. Mirror the router's 422 validation (shared filter
  // validation plus the tighter 1..50 page bound) so both transports agree
  // (C545). The literal path precedes the nested /capabilities/{id}/overview
  // branch below (which needs an extra path segment and cannot match this).
  if (path === "/capabilities/overview") {
    const locationRaw = params.get("location");
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: CapabilityDomainOverviewOptions = {
      ...(locationRaw !== null
        ? { location: locationRaw as CapabilityDomainOverviewOptions["location"] }
        : {}),
      ...(statusRaw !== null
        ? { status: statusRaw as CapabilityDomainOverviewOptions["status"] }
        : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateCapabilityDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveCapabilityDomainOverview(PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW, options);
  }

  // Authoritative single-capability overview derives a compact snapshot from the
  // same provider/catalog stores on every call; mirror the router's unknown
  // capability 404 and repository derivation over the seeds. A capability is
  // known when the catalog or any provider advertises it. This must precede the
  // flat `/capabilities` branch below.
  if (/^\/capabilities\/[^/]+\/overview$/.test(path)) {
    const operationId = pathParts[2] ?? "";
    if (!isKnownCapability(operationId, PROVIDERS, OPERATION_CATALOG)) return NOT_FOUND;
    return deriveCapabilityOverview(operationId, PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW);
  }

  // Authoritative capability-catalog stats are derived from the same provider
  // and catalog stores on every call; reproduce the repository derivation over
  // the shared seeds so live and mock agree exactly (C310).
  if (path === "/capabilities/stats") {
    return deriveCapabilityStats(PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW);
  }

  // Authoritative capability feed derives the deterministic ascending
  // operation_id view from the same catalog/provider stores as
  // `/capabilities/stats`. Mirror the router's 422 validation (location /
  // status / limit) over the shared seeds so live and mock agree.
  if (path === "/capabilities/feed") {
    const locationRaw = params.get("location");
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: CapabilityFeedOptions = {
      ...(locationRaw !== null
        ? { location: locationRaw as CapabilityFeedOptions["location"] }
        : {}),
      ...(statusRaw !== null ? { status: statusRaw as CapabilityFeedOptions["status"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateCapabilityFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveCapabilityFeed(PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW, options);
  }

  if (path === "/capabilities") {
    const operationId = params.get("operation_id");
    return PROVIDERS.flatMap((provider) =>
      (provider.capabilities ?? [])
        .filter((cap) => !operationId || cap.operation_id === operationId)
        .map((cap) => ({
          provider_id: provider.id,
          provider_name: provider.name,
          location: provider.location,
          status: provider.status,
          operation_id: cap.operation_id,
          schema_versions: cap.schema_versions ?? [],
        })),
    );
  }
  // Authoritative operation feed projects the same catalog as `/operations` and
  // `/operations/stats`; mirror the router's 422 validation (streaming /
  // provider_id / limit) over the shared seeds so live and mock agree. This must
  // precede the dynamic `/operations/{operation_id}` branch below.
  if (path === "/operations/feed") {
    const streamingRaw = params.get("streaming");
    const providerIdRaw = params.get("provider_id");
    const limitRaw = params.get("limit");
    const options: OperationFeedOptions = {
      ...(streamingRaw !== null
        ? { streaming: (streamingRaw === "true"
            ? true
            : streamingRaw === "false"
              ? false
              : streamingRaw) as boolean }
        : {}),
      ...(providerIdRaw !== null ? { provider_id: providerIdRaw } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateOperationFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveOperationFeed(OPERATION_CATALOG.operations ?? [], REFERENCE_NOW, options);
  }

  if (path === "/operations") return OPERATION_CATALOG;

  // Authoritative catalog metrics are derived from the same operation catalog
  // on every call; reproduce the repository derivation over the shared seeds.
  if (path === "/operations/stats") {
    return deriveOperationStats(OPERATION_CATALOG.operations ?? [], REFERENCE_NOW);
  }

  // Authoritative operation-domain overview combines the stats whole-scope
  // totals/breakdowns with a bounded /operations/feed page over the same catalog;
  // mirror the router's 422 validation so both transports agree (C537). This
  // literal path precedes the dynamic /operations/{operation_id} branches below.
  if (path === "/operations/overview") {
    const streamingRaw = params.get("streaming");
    const providerIdRaw = params.get("provider_id");
    const limitRaw = params.get("limit");
    const options: OperationDomainOverviewOptions = {
      ...(streamingRaw !== null
        ? { streaming: (streamingRaw === "true"
            ? true
            : streamingRaw === "false"
              ? false
              : streamingRaw) as boolean }
        : {}),
      ...(providerIdRaw !== null ? { provider_id: providerIdRaw } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateOperationDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveOperationDomainOverview(OPERATION_CATALOG.operations ?? [], REFERENCE_NOW, options);
  }

  // Authoritative per-operation execution stats are derived from the job store
  // on every call; mirror the router's catalog 404, the 422/404 project-scope
  // envelopes and the repository derivation over the shared seeds. This must
  // precede any dynamic `/operations/{operation_id}` detail branch.
  if (/^\/operations\/[^/]+\/stats$/.test(path)) {
    const operationId = pathParts[2] ?? "";
    if (!(OPERATION_CATALOG.operations ?? []).some((op) => op.id === operationId)) return NOT_FOUND;
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateOperationExecutionStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveOperationExecutionStats(operationId, JOBS, REFERENCE_NOW, options);
  }

  // Authoritative per-operation job feed reuses the canonical /jobs/feed
  // projection over the same job/project seeds; mirror the router's catalog 404,
  // the 422/404 project/status/limit envelopes and the repository derivation.
  // This must precede any dynamic `/operations/{operation_id}` detail branch.
  if (/^\/operations\/[^/]+\/jobs$/.test(path)) {
    const operationId = pathParts[2] ?? "";
    if (!(OPERATION_CATALOG.operations ?? []).some((op) => op.id === operationId)) return NOT_FOUND;
    const projectId = params.get("project_id") ?? undefined;
    const status = params.get("status") ?? undefined;
    const limitRaw = params.get("limit");
    const options: OperationJobFeedOptions = {
      ...(projectId ? { projectId } : {}),
      ...(status ? { status: status as OperationJobFeedOptions["status"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateOperationJobFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveOperationJobFeed(operationId, JOBS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative single-operation overview derives a compact snapshot from the
  // same catalog/provider stores on every call; mirror the router's unknown
  // operation 404 and repository derivation over the seeds. This must precede
  // any dynamic `/operations/{operation_id}` detail branch.
  if (/^\/operations\/[^/]+\/overview$/.test(path)) {
    const operationId = pathParts[2] ?? "";
    if (!(OPERATION_CATALOG.operations ?? []).some((operation) => operation.id === operationId)) {
      return NOT_FOUND;
    }
    return deriveOperationOverview(operationId, PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW);
  }

  // Authoritative conversation-domain overview combines the same stats and feed
  // projections the dedicated endpoints use; mirror the router's 422 validation
  // and repository derivation over the shared conversation/message/project seeds
  // so live and mock agree exactly. An unknown project is a shared 404 here. This
  // literal path must precede the dynamic /conversations/{...} branches below.
  if (path === "/conversations/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: ConversationDomainOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateConversationDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveConversationDomainOverview(
      CONVERSATIONS,
      MESSAGES,
      PROJECTS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative conversation feed derives the same newest-first view as the
  // `/conversations/feed` endpoint from the shared conversation/message seeds;
  // mirror its 422 validation, unknown-project 404, page bound and repository
  // derivation so live and mock agree exactly. This must precede the
  // /conversations/stats and dynamic /conversations/{id} branches below.
  if (path === "/conversations/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: ConversationFeedOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateConversationFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveConversationFeed(CONVERSATIONS, MESSAGES, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative conversation calendar buckets the same conversation-feed
  // derivation by UTC creation day; reproduce the router's 422 validation,
  // unknown-project 404 and repository derivation over the shared seeds so live
  // and mock agree exactly (C410). This literal path must precede any dynamic
  // /conversations/{...} branch.
  if (path === "/conversations/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: ConversationCalendarOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateConversationCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveConversationCalendar(CONVERSATIONS, MESSAGES, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative conversation/message stats are derived from the conversation
  // and message stores on every call; reproduce the router's 422 validation,
  // unknown-project 404 and repository derivation over the shared seeds. This
  // must precede the dynamic /conversations/{id} detail branch below.
  if (path === "/conversations/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateConversationStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveConversationStats(CONVERSATIONS, MESSAGES, REFERENCE_NOW, options);
  }

  // Authoritative single-conversation overview derives a compact snapshot from
  // the same conversation/message/project stores on every call; mirror the
  // router's 422 validation, unknown-conversation 404 and repository derivation
  // over the seeds. This must precede the dynamic /conversations/{id} branch.
  if (/^\/conversations\/[^/]+\/overview$/.test(path)) {
    const conversationId = pathParts[2] ?? "";
    const recentLimitRaw = params.get("recent_limit");
    const options: ConversationOverviewOptions =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {};
    try {
      validateConversationOverviewArgs(conversationId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!CONVERSATIONS.some((conversation) => conversation.id === conversationId)) return NOT_FOUND;
    return deriveConversationOverview(
      conversationId,
      { conversations: CONVERSATIONS, messages: MESSAGES, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative single-message overview derives a compact snapshot from the
  // same conversation/message/project stores; mirror the router's 422 validation
  // and both 404s (unknown conversation vs message absent from it) over the seeds.
  // This must precede the dynamic /conversations/{id} and /messages branches.
  if (/^\/conversations\/[^/]+\/messages\/[^/]+\/overview$/.test(path)) {
    const conversationIdValue = pathParts[2] ?? "";
    const messageIdValue = pathParts[4] ?? "";
    const limitRaw = params.get("recent_limit");
    const options: MessageOverviewOptions =
      limitRaw !== null ? { recentLimit: Number(limitRaw) } : {};
    try {
      validateMessageOverviewArgs(conversationIdValue, messageIdValue, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!CONVERSATIONS.some((c) => c.id === conversationIdValue)) return NOT_FOUND;
    if (!MESSAGES.some((m) => m.conversation_id === conversationIdValue && m.id === messageIdValue)) {
      return NOT_FOUND;
    }
    return deriveMessageOverview(
      conversationIdValue,
      messageIdValue,
      { conversations: CONVERSATIONS, messages: MESSAGES, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative message-domain overview combines the stats-shared whole-scope
  // totals/zero-filled breakdowns/average/recency with a bounded newest-first
  // message page, mirroring the literal `/messages/overview` router branch.
  // Reproduce its 422 validation, specific 404 codes and repository derivation
  // over the shared seeds so live and mock agree exactly (C560). This literal
  // path precedes the dynamic /conversations/{id} and /messages branches.
  if (path === "/messages/overview") {
    const conversationId = params.get("conversation_id") ?? undefined;
    const projectId = params.get("project_id") ?? undefined;
    const roleRaw = params.get("role");
    const recentLimitRaw = params.get("recent_limit");
    const options: MessageDomainOverviewOptions = {
      conversationId,
      projectId,
      role: roleRaw === null ? undefined : (roleRaw as MessageDomainOverviewOptions["role"]),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateMessageDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (
      conversationId &&
      !CONVERSATIONS.some((conversation) => conversation.id === conversationId)
    ) {
      return jsonResponse(
        { error: { code: "conversation_not_found", message: "conversation not found" } },
        404,
      );
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) {
      return jsonResponse({ error: { code: "project_not_found", message: "project not found" } }, 404);
    }
    return deriveMessageDomainOverview(
      { conversations: CONVERSATIONS, messages: MESSAGES, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative message calendar buckets the message-feed projection by UTC
  // creation day; reproduce the router's 422 validation and the feed's specific
  // 404 codes (`conversation_not_found` / `project_not_found`) over the shared
  // seeds so live and mock agree exactly (C414). This literal path must precede
  // the dynamic /messages branches.
  if (path === "/messages/calendar") {
    const conversationId = params.get("conversation_id") ?? undefined;
    const projectId = params.get("project_id") ?? undefined;
    const roleRaw = params.get("role");
    const options: MessageCalendarOptions = {
      conversationId,
      projectId,
      role: roleRaw === null ? undefined : (roleRaw as MessageCalendarOptions["role"]),
      limit: params.get("limit") === null ? undefined : Number(params.get("limit")),
    };
    try {
      validateMessageCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (
      conversationId &&
      !CONVERSATIONS.some((conversation) => conversation.id === conversationId)
    ) {
      return jsonResponse(
        { error: { code: "conversation_not_found", message: "conversation not found" } },
        404,
      );
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) {
      return jsonResponse({ error: { code: "project_not_found", message: "project not found" } }, 404);
    }
    return deriveMessageCalendar(
      { conversations: CONVERSATIONS, messages: MESSAGES, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative message feed derives newest-first from the message/conversation/
  // project stores; mirror the router's 422 validation and the specific 404 codes
  // (`conversation_not_found` / `project_not_found`) over the shared seeds. This
  // must precede the dynamic /conversations/{id} and /messages branches.
  if (path === "/messages/feed") {
    const conversationId = params.get("conversation_id") ?? undefined;
    const projectId = params.get("project_id") ?? undefined;
    const roleRaw = params.get("role");
    const options: MessageFeedOptions = {
      conversationId,
      projectId,
      role: roleRaw === null ? undefined : (roleRaw as MessageFeedOptions["role"]),
      limit: params.get("limit") === null ? undefined : Number(params.get("limit")),
    };
    try {
      validateMessageFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (
      conversationId &&
      !CONVERSATIONS.some((conversation) => conversation.id === conversationId)
    ) {
      return jsonResponse(
        { error: { code: "conversation_not_found", message: "conversation not found" } },
        404,
      );
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) {
      return jsonResponse({ error: { code: "project_not_found", message: "project not found" } }, 404);
    }
    return deriveMessageFeed(
      { conversations: CONVERSATIONS, messages: MESSAGES, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative message statistics derive zero-filled breakdowns from the
  // same message/conversation/project stores; mirror the router's 422 validation
  // and the specific 404 codes (`conversation_not_found` / `project_not_found`)
  // over the shared seeds. This must precede the dynamic /conversations/{id}
  // and /messages branches.
  if (path === "/messages/stats") {
    const conversationId = params.get("conversation_id") ?? undefined;
    const projectId = params.get("project_id") ?? undefined;
    const roleRaw = params.get("role");
    const statusRaw = params.get("status");
    const options: MessageStatsOptions = {
      conversationId,
      projectId,
      role: roleRaw === null ? undefined : (roleRaw as MessageStatsOptions["role"]),
      status: statusRaw === null ? undefined : (statusRaw as MessageStatsOptions["status"]),
    };
    try {
      validateMessageStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (
      conversationId &&
      !CONVERSATIONS.some((conversation) => conversation.id === conversationId)
    ) {
      return jsonResponse(
        { error: { code: "conversation_not_found", message: "conversation not found" } },
        404,
      );
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) {
      return jsonResponse({ error: { code: "project_not_found", message: "project not found" } }, 404);
    }
    return deriveMessageStats(
      { conversations: CONVERSATIONS, messages: MESSAGES, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
  }

  if (path === "/conversations") {
    return CONVERSATIONS.filter((c) => c.project_id === params.get("project_id"));
  }
  if (path.endsWith("/messages")) {
    const conversation = path.split("/")[2];
    const limit = Number(params.get("limit") ?? Number.MAX_SAFE_INTEGER);
    return MESSAGES.filter((m) => m.conversation_id === conversation).slice(-limit);
  }
  if (path.startsWith("/conversations/")) {
    return CONVERSATIONS.find((c) => c.id === id) ?? NOT_FOUND;
  }

  // Authoritative single-membership overview derives a compact snapshot from the
  // same auth/project/conversation/comment/presence stores on every call; mirror
  // the router's org/user/membership 404s, recent_limit 422 validation and
  // repository derivation over the shared seeds. This must precede the
  // /orgs/{id}/overview branch below (C266).
  if (/^\/orgs\/[^/]+\/members\/[^/]+\/overview$/.test(path)) {
    const orgIdValue = pathParts[2] ?? "";
    const userIdValue = pathParts[4] ?? "";
    const limitRaw = params.get("recent_limit");
    const options: MembershipOverviewOptions =
      limitRaw !== null ? { recentLimit: Number(limitRaw) } : {};
    try {
      validateMembershipOverviewArgs(orgIdValue, userIdValue, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!ORGANIZATIONS.some((org) => org.id === orgIdValue)) return NOT_FOUND;
    if (!USERS.some((user) => user.id === userIdValue)) return NOT_FOUND;
    if (
      !ORGANIZATION_MEMBERS.some(
        (member) => member.org_id === orgIdValue && member.user_id === userIdValue,
      )
    ) {
      return NOT_FOUND;
    }
    return deriveMembershipOverview(
      orgIdValue,
      userIdValue,
      {
        organizations: ORGANIZATIONS,
        users: USERS,
        members: ORGANIZATION_MEMBERS,
        projects: PROJECTS,
        conversations: CONVERSATIONS,
        comments: COMMENTS,
        presence: PRESENCE,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative single-organization overview derives a compact snapshot from
  // the same auth/project stores on every call; mirror the router's
  // unknown-organization 404, recent_limit 422 validation and repository
  // derivation over the shared seeds. This must precede the dynamic
  // /orgs/{id} branches below (C226).
  if (/^\/orgs\/[^/]+\/overview$/.test(path)) {
    const orgIdValue = pathParts[2] ?? "";
    const limitRaw = params.get("recent_limit");
    const options: OrganizationOverviewOptions =
      limitRaw !== null ? { recentLimit: Number(limitRaw) } : {};
    try {
      validateOrganizationOverviewArgs(orgIdValue, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!ORGANIZATIONS.some((org) => org.id === orgIdValue)) return NOT_FOUND;
    return deriveOrganizationOverview(
      orgIdValue,
      {
        organizations: ORGANIZATIONS,
        members: ORGANIZATION_MEMBERS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative single-user overview derives a compact profile from the same
  // auth/project/conversation/comment/presence stores on every call; mirror the
  // router's 422 id + recent_limit validation, unknown-user 404 and repository
  // derivation over the shared seeds so live and mock agree exactly (C262).
  if (/^\/users\/[^/]+\/overview$/.test(path)) {
    const userIdValue = pathParts[2] ?? "";
    const limitRaw = params.get("recent_limit");
    const options: UserOverviewOptions =
      limitRaw !== null ? { recentLimit: Number(limitRaw) } : {};
    try {
      validateUserOverviewArgs(userIdValue, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!USERS.some((user) => user.id === userIdValue)) return NOT_FOUND;
    return deriveUserOverview(
      userIdValue,
      {
        users: USERS,
        organizations: ORGANIZATIONS,
        members: ORGANIZATION_MEMBERS,
        projects: PROJECTS,
        conversations: CONVERSATIONS,
        comments: COMMENTS,
        presence: PRESENCE,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative organization feed derives the same newest-first organization
  // view as the `/orgs/feed` endpoint from the shared auth/project seeds; mirror
  // its 422 validation, page bound and repository derivation so live and mock
  // agree exactly.
  // Authoritative organization-domain overview combines the stats whole-scope
  // totals/breakdowns with a bounded /orgs/feed page over the same auth store;
  // mirror the router's 422 validation so both transports agree (C541). This
  // literal path precedes the dynamic /orgs/{org_id} branches below.
  if (path === "/orgs/overview") {
    const orgIdRaw = params.get("org_id");
    const recentLimitRaw = params.get("recent_limit");
    const options: OrganizationDomainOverviewOptions = {
      ...(orgIdRaw !== null ? { orgId: orgIdRaw } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateOrganizationDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveOrganizationDomainOverview(
      ORGANIZATIONS,
      ORGANIZATION_MEMBERS,
      USERS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    );
  }

  if (path === "/orgs/feed") {
    const limitRaw = params.get("limit");
    const options: OrganizationFeedOptions =
      limitRaw !== null ? { limit: Number(limitRaw) } : {};
    try {
      validateOrganizationFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveOrganizationFeed(ORGANIZATIONS, ORGANIZATION_MEMBERS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative organization calendar buckets the same organization
  // projection as the feed by UTC day; reproduce its 422 validation and
  // repository derivation so live and mock agree exactly.
  if (path === "/orgs/calendar") {
    const rawLimit = params.get("limit");
    const options: OrganizationCalendarOptions =
      rawLimit !== null ? { limit: Number(rawLimit) } : {};
    try {
      validateOrganizationCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveOrganizationCalendar(
      ORGANIZATIONS,
      ORGANIZATION_MEMBERS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative membership feed derives the same newest-first membership view
  // as `/memberships/feed` from the shared auth stores; mirror its 422 validation,
  // org/role scopes, page bound and repository derivation so live and mock agree
  // exactly.
  if (path === "/memberships/feed") {
    const orgId = params.get("org_id") ?? undefined;
    const role = params.get("role") ?? undefined;
    const limitRaw = params.get("limit");
    const options: MembershipFeedOptions = {
      ...(orgId !== undefined ? { orgId } : {}),
      ...(role !== undefined ? { role: role as MembershipFeedOptions["role"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateMembershipFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveMembershipFeed(
      {
        organizations: ORGANIZATIONS,
        users: USERS,
        members: ORGANIZATION_MEMBERS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative membership metrics derive a zero-filled snapshot fresh from
  // the shared auth stores, mirroring the router's 422 validation, org/role
  // scopes and repository derivation so live and mock agree exactly. An unknown
  // (well-formed) org yields a zero-filled 200, never a 404.
  if (path === "/memberships/stats") {
    const org = params.get("org_id") ?? undefined;
    const role = params.get("role") ?? undefined;
    const options: MembershipStatsOptions = {
      ...(org !== undefined ? { orgId: org } : {}),
      ...(role !== undefined ? { role: role as MembershipStatsOptions["role"] } : {}),
    };
    try {
      validateMembershipStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveMembershipStats(
      { organizations: ORGANIZATIONS, members: ORGANIZATION_MEMBERS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative membership-domain overview combines the same membership stats
  // and feed projections, mirroring the router's 422 validation so live and mock
  // agree exactly. An unknown (well-formed) org yields a zero-filled 200, never a
  // 404. Only `recent_memberships` is bounded by `recent_limit` (C564).
  if (path === "/memberships/overview") {
    const org = params.get("org_id") ?? undefined;
    const role = params.get("role") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: MembershipDomainOverviewOptions = {
      ...(org !== undefined ? { orgId: org } : {}),
      ...(role !== undefined ? { role: role as MembershipDomainOverviewOptions["role"] } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateMembershipDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveMembershipDomainOverview(
      {
        organizations: ORGANIZATIONS,
        users: USERS,
        members: ORGANIZATION_MEMBERS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative membership calendar buckets the same membership feed by UTC
  // day, mirroring the router's 422 validation and repository derivation over the
  // shared seeds so live and mock agree exactly (including unknown-org zero-fill).
  if (path === "/memberships/calendar") {
    const org = params.get("org_id") ?? undefined;
    const role = params.get("role") ?? undefined;
    const rawLimit = params.get("limit");
    const options: MembershipCalendarOptions = {
      ...(org !== undefined ? { orgId: org } : {}),
      ...(role !== undefined ? { role: role as MembershipCalendarOptions["role"] } : {}),
      ...(rawLimit !== null ? { limit: Number(rawLimit) } : {}),
    };
    try {
      validateMembershipCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveMembershipCalendar(
      {
        organizations: ORGANIZATIONS,
        users: USERS,
        members: ORGANIZATION_MEMBERS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative organization/membership stats are derived from the auth store
  // on every call; reproduce the router's 422 validation and the repository
  // derivation over the shared seeds so live and mock agree exactly. An unknown
  // (well-formed) org yields a zero-filled snapshot, never a 404.
  if (path === "/orgs/stats") {
    const org = params.get("org_id") ?? undefined;
    const options = org ? { orgId: org } : {};
    try {
      validateOrganizationStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveOrganizationStats(
      ORGANIZATIONS,
      ORGANIZATION_MEMBERS,
      USERS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative user-domain overview combines the same stats/feed projections
  // the live `/users/overview` endpoint reads; mirror the router's 422 validation
  // (shared org-id validation plus the tighter 1..50 page bound) so both
  // transports agree. The literal path precedes the nested /users/{id}/overview
  // branch (which needs an extra path segment and cannot match this).
  if (path === "/users/overview") {
    const org = params.get("org_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: UserDomainOverviewOptions = {
      ...(org ? { orgId: org } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateUserDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveUserDomainOverview(
      USERS,
      ORGANIZATIONS,
      ORGANIZATION_MEMBERS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative user/community stats are derived fresh from the auth store;
  // reproduce the router's 422 validation and the repository derivation over
  // the shared seeds. Only memberships are narrowed by org_id — user identity
  // metrics stay global, so an unknown-but-valid org zero-fills breakdowns
  // without a 404.
  if (path === "/users/stats") {
    const org = params.get("org_id") ?? undefined;
    const options: UserStatsOptions = org ? { orgId: org } : {};
    try {
      validateUserStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveUserStats(
      { users: USERS, organizations: ORGANIZATIONS, members: ORGANIZATION_MEMBERS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative account feed derives the same newest-first view as the
  // `/users/feed` endpoint from the shared auth seeds; reproduce the router's
  // 422 validation, page bound and repository derivation so live and mock
  // agree exactly. Only membership counts are narrowed by org_id — the account
  // list and total stay global, matching `/users/stats?org_id=`.
  if (path === "/users/feed") {
    const org = params.get("org_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: UserFeedOptions = {
      ...(org ? { orgId: org } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateUserFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveUserFeed(USERS, ORGANIZATIONS, ORGANIZATION_MEMBERS, REFERENCE_NOW, options);
  }

  // Authoritative user/account calendar buckets the same account projection as
  // `/users/feed` by UTC day, taking the in-scope membership total from the
  // `/users/stats` derivation so the three views cannot drift. Reproduce its 422
  // validation and repository derivation so live and mock agree exactly.
  if (path === "/users/calendar") {
    const org = params.get("org_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: UserCalendarOptions = {
      ...(org ? { orgId: org } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateUserCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveUserCalendar(USERS, ORGANIZATIONS, ORGANIZATION_MEMBERS, REFERENCE_NOW, options);
  }

  // Authoritative production-pipeline stats are derived from the three chain
  // stores on every call; reproduce the router's 422 validation, unknown-project
  // 404 and the repository derivation over the shared chain seeds so live and
  // mock agree exactly.
  if (path === "/pipelines/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validatePipelineStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return derivePipelineStats(PIPELINE_CHAINS, REFERENCE_NOW, options);
  }
  if (path === "/pipelines/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: PipelineCalendarOptions = {
      ...(projectId ? { projectId } : {}),
      ...(kindRaw !== null ? { kind: kindRaw as PipelineCalendarOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validatePipelineCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return derivePipelineCalendar(PIPELINE_CHAINS, PROJECTS, REFERENCE_NOW, options);
  }
  if (path === "/pipelines/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: PipelineFeedOptions = {
      ...(projectId ? { projectId } : {}),
      ...(kindRaw !== null ? { kind: kindRaw as PipelineFeedOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validatePipelineFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return derivePipelineFeed(PIPELINE_CHAINS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative pipeline-domain overview combines the same stats and feed
  // projections the dedicated endpoints use; mirror the router's 422 validation
  // and the feed's unknown-project 404 over the shared chain/project seeds.
  if (path === "/pipelines/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("recent_limit");
    const options: PipelineOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { recentLimit: Number(limitRaw) } : {}),
    };
    try {
      validatePipelineOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return derivePipelineOverview(PIPELINE_CHAINS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative single-chain overview derives a compact snapshot from the
  // same chain/job/asset/project stores on every call; mirror the router's 422
  // validation, unknown-chain 404 and repository derivation over the seeds.
  // This must precede any dynamic `/pipelines/{...}` detail branch.
  if (/^\/pipelines\/[^/]+\/overview$/.test(path)) {
    const chainId = pathParts[2] ?? "";
    const rawLimit = params.get("recent_limit");
    const options: ChainOverviewOptions = {
      ...(rawLimit !== null ? { recentLimit: Number(rawLimit) } : {}),
    };
    try {
      validateChainOverviewArgs(chainId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!PIPELINE_CHAINS.some((chain) => chain.id === chainId)) return NOT_FOUND;
    return deriveChainOverview(
      chainId,
      {
        chains: PIPELINE_CHAINS,
        jobs: JOBS,
        assets: ASSETS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    );
  }

  // Authoritative asset lineage feed derives the same newest-first typed
  // relationship view as the `/lineage/feed` endpoint from the shared
  // relationship/asset/project seeds; mirror its 422 validation, unknown-project
  // 404, page bound and repository derivation so live and mock agree exactly.
  if (path === "/lineage/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: LineageFeedOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateLineageFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveLineageFeed(ASSET_RELATIONSHIPS, ASSETS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative lineage calendar buckets the same typed-relationship feed by
  // UTC day; reproduce the router's 422 validation, unknown-project 404 and the
  // repository derivation over the shared seeds so live and mock agree exactly
  // (C430). This must precede the dynamic /lineage/{...} branch below.
  if (path === "/lineage/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const rawLimit = params.get("limit");
    const options: LineageCalendarOptions = {
      ...(projectId ? { projectId } : {}),
      ...(rawLimit !== null ? { limit: Number(rawLimit) } : {}),
    };
    try {
      validateLineageCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveLineageCalendar(
      ASSET_RELATIONSHIPS,
      ASSETS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative single-relationship overview derives the same canonical-set
  // counts and LineageFeedItem sibling page as the live
  // `/lineage/{id}/overview` endpoint; mirror the router's 422 id + recent_limit
  // validation, unknown-relationship 404 and repository derivation so live and
  // mock agree exactly (C258).
  if (/^\/lineage\/[^/]+\/overview$/.test(path)) {
    const relationshipId = pathParts[2] ?? "";
    const recentLimitRaw = params.get("recent_limit");
    const options =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : undefined;
    try {
      validateLineageOverviewArgs(relationshipId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    const canonical = ASSET_RELATIONSHIPS.filter((rel) =>
      ASSETS.some((asset) => asset.id === rel.from_asset_id && asset.status !== "deleted"),
    );
    if (!canonical.some((rel) => rel.id === relationshipId)) return NOT_FOUND;
    return deriveLineageOverview(
      relationshipId,
      { relationships: ASSET_RELATIONSHIPS, assets: ASSETS, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
  }

  // Authoritative asset-lineage stats are derived from the relationship + asset
  // stores on every call; reproduce the router's 422 validation, unknown-project
  // 404 and the repository derivation over the shared seeds so live and mock
  // agree exactly.
  if (path === "/lineage/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateLineageStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveLineageStats(ASSET_RELATIONSHIPS, ASSETS, REFERENCE_NOW, options);
  }

  // Authoritative lineage-domain overview combines the stats + feed projections
  // over the same relationship/asset/project stores; reproduce the router's 422
  // validation (project id / recent_limit 1..50), unknown-project 404 and
  // repository derivation so live and mock agree exactly (C525). The single-segment
  // path does not match the /lineage/{id}/overview branch above.
  if (path === "/lineage/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: LineageDomainOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateLineageDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveLineageDomainOverview(
      ASSET_RELATIONSHIPS,
      ASSETS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative single collaboration-signal overview derives a compact
  // snapshot from the same canonical feed as `/collaboration/feed` and
  // `/collaboration/stats`; mirror the router/repository 422 key + recent_limit
  // validation and the 404 envelope over the shared seeds so live and mock agree
  // exactly (C294). The live client percent-encodes the composite key, so decode
  // it before validating. This must precede the literal collaboration branches.
  if (/^\/collaboration\/[^/]+\/overview$/.test(path)) {
    const signalKey = decodeURIComponent(pathParts[2] ?? "");
    const recentLimitRaw = params.get("recent_limit");
    const options: CollaborationOverviewOptions =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {};
    try {
      validateCollaborationOverviewArgs(signalKey, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    try {
      return deriveCollaborationOverview(
        signalKey,
        {
          presences: PRESENCE,
          comments: COMMENTS,
          projects: PROJECTS,
          now: REFERENCE_NOW,
        },
        options,
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) return NOT_FOUND;
      throw cause;
    }
  }

  // Authoritative collaboration feed derives the presence + comment stores on
  // every call; mirror the router's 422 validation, unknown-project 404 and the
  // repository's newest-first signal projection over the shared seeds so live
  // and mock agree exactly.
  if (path === "/collaboration/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const rawSignal = params.get("signal");
    const rawLimit = params.get("limit");
    const options: CollaborationFeedOptions = {
      projectId,
      signal:
        rawSignal === "presence" || rawSignal === "comment"
          ? rawSignal
          : rawSignal === null
            ? undefined
            : (rawSignal as never),
      limit: rawLimit !== null ? Number(rawLimit) : undefined,
    };
    try {
      validateCollaborationFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveCollaborationFeed(PRESENCE, COMMENTS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative collaboration calendar buckets the same presence/comment
  // signal projection as the feed by UTC day; reproduce its 422 validation,
  // unknown-project 404 and derivation.
  if (path === "/collaboration/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const rawSignal = params.get("signal");
    const rawLimit = params.get("limit");
    const options: CollaborationCalendarOptions = {
      projectId,
      signal:
        rawSignal === "presence" || rawSignal === "comment"
          ? rawSignal
          : rawSignal === null
            ? undefined
            : (rawSignal as never),
      limit: rawLimit !== null ? Number(rawLimit) : undefined,
    };
    try {
      validateCollaborationCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveCollaborationCalendar(PRESENCE, COMMENTS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative collaboration stats are derived from the presence + comment
  // stores on every call; reproduce the router's 422 validation, unknown-project
  // 404 and the repository derivation over the shared seeds so live and mock
  // agree exactly.
  if (path === "/collaboration/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateCollaborationStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveCollaborationStats(PRESENCE, COMMENTS, REFERENCE_NOW, options);
  }

  // Authoritative collaboration-domain overview combines the stats + feed
  // projections over the same presence/comment/project stores; reproduce the
  // router's 422 validation (project id / recent_limit 1..50), unknown-project
  // 404 and repository derivation so live and mock agree exactly (C529). The
  // single-segment path does not match the /collaboration/{signal}/overview
  // branch above.
  if (path === "/collaboration/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: CollaborationDomainOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateCollaborationDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveCollaborationDomainOverview(
      PRESENCE,
      COMMENTS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative orchestration stats are derived from the plan + run stores
  // on every call; runs join back to their plan for project attribution. Mirror
  // the router's 422 validation, unknown-project 404 and repository derivation
  // over the shared seeds so live and mock agree exactly.
  if (path === "/orchestration/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateOrchestrationStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveOrchestrationStats(
      ORCHESTRATION_PLANS,
      ORCHESTRATION_RUNS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative orchestration calendar buckets the same plan/run feed by UTC
  // day; reproduce the router's 422 validation (project id / kind / limit),
  // unknown-project 404 and the repository derivation over the shared seeds so
  // live and mock agree exactly (C434). Must precede the dynamic
  // `/orchestration/...` detail branches below.
  if (path === "/orchestration/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: OrchestrationCalendarOptions = {
      ...(projectId ? { projectId } : {}),
      ...(kindRaw !== null ? { kind: kindRaw as OrchestrationCalendarOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateOrchestrationCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveOrchestrationCalendar(
      ORCHESTRATION_PLANS,
      ORCHESTRATION_RUNS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative orchestration feed derives the same newest-first plan/run view
  // as the `/orchestration/feed` endpoint from the shared stores: runs join back
  // to their plan for project attribution. Mirror the router's 422 validation
  // (project id / kind / limit) and unknown-project 404 so live and mock agree.
  if (path === "/orchestration/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const limitRaw = params.get("limit");
    const options: OrchestrationFeedOptions = {
      ...(projectId ? { projectId } : {}),
      ...(kindRaw !== null ? { kind: kindRaw as OrchestrationFeedOptions["kind"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateOrchestrationFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveOrchestrationFeed(
      ORCHESTRATION_PLANS,
      ORCHESTRATION_RUNS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative orchestration-domain overview combines the same stats and feed
  // projections the dedicated endpoints use; mirror the router's 422 validation
  // (project id / kind / recent limit) and the feed's unknown-project 404 over the
  // shared plan/run/project seeds.
  if (path === "/orchestration/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const kindRaw = params.get("kind");
    const limitRaw = params.get("recent_limit");
    const options: OrchestrationOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(kindRaw !== null ? { kind: kindRaw as OrchestrationOverviewOptions["kind"] } : {}),
      ...(limitRaw !== null ? { recentLimit: Number(limitRaw) } : {}),
    };
    try {
      validateOrchestrationOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveOrchestrationOverview(
      ORCHESTRATION_PLANS,
      ORCHESTRATION_RUNS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative single-plan overview derives a compact snapshot from the same
  // plan/run/project stores on every call; mirror the router's 422 validation,
  // unknown-plan 404 and repository derivation over the seeds. This must precede
  // any dynamic `/orchestration/...` detail branch.
  if (/^\/orchestration\/plans\/[^/]+\/overview$/.test(path)) {
    const planId = pathParts[3] ?? "";
    const rawLimit = params.get("recent_limit");
    const options: PlanOverviewOptions = {
      ...(rawLimit !== null ? { recentLimit: Number(rawLimit) } : {}),
    };
    try {
      validatePlanOverviewArgs(planId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!ORCHESTRATION_PLANS.some((plan) => plan.plan_id === planId)) return NOT_FOUND;
    return derivePlanOverview(
      planId,
      ORCHESTRATION_PLANS,
      ORCHESTRATION_RUNS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    );
  }

  // Authoritative single-run overview derives a compact snapshot from the same
  // run/plan/job/project stores on every call; mirror the router's 422 validation,
  // unknown-run 404 and repository derivation over the seeds. This must precede
  // the generic `/orchestration/runs/...` detail branch below.
  if (/^\/orchestration\/runs\/[^/]+\/overview$/.test(path)) {
    const runId = pathParts[3] ?? "";
    const rawLimit = params.get("recent_limit");
    const options: RunOverviewOptions = {
      ...(rawLimit !== null ? { recentLimit: Number(rawLimit) } : {}),
    };
    try {
      validateRunOverviewArgs(runId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!ORCHESTRATION_RUNS.some((run) => run.run_id === runId)) return NOT_FOUND;
    return deriveRunOverview(
      runId,
      ORCHESTRATION_RUNS,
      ORCHESTRATION_PLANS,
      JOBS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    );
  }

  if (path === "/auth/session") {
    return {
      user: CURRENT_USER,
      tokens: {
        access_token: "mock-access-1",
        refresh_token: "mock-refresh-1",
        token_type: "bearer",
        expires_in: 3_600,
      },
    };
  }
  if (path === "/auth/me") return CURRENT_USER;
  if (path === "/orgs") return ORGANIZATIONS;
  if (path.startsWith("/orchestration/runs/")) {
    return ORCHESTRATION_RUNS.find((r) => r.run_id === id) ?? NOT_FOUND;
  }
  if (path === "/presence") {
    return PRESENCE.filter((p) => p.project_id === params.get("project_id"));
  }
  // Authoritative comment-domain overview combines the same stats/feed
  // projections as the live `/comments/overview` endpoint from the shared
  // comment/project seeds; mirror its 422 validation, unknown-project 404 and
  // repository derivation so live and mock agree exactly. This literal path must
  // precede the `/comments/{id}/overview` and `/comments` branches (C500).
  if (path === "/comments/overview") {
    const projectId = params.get("project_id") ?? undefined;
    const recentLimitRaw = params.get("recent_limit");
    const options: CommentDomainOverviewOptions = {
      ...(projectId ? { projectId } : {}),
      ...(recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : {}),
    };
    try {
      validateCommentDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveCommentDomainOverview(COMMENTS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative comment statistics derive the same snapshot as the
  // `/comments/stats` endpoint from the shared comment seeds; mirror its 422
  // validation, unknown-project 404 and repository derivation so live and mock
  // agree exactly. This must precede the `/comments/feed` and `/comments` branches.
  if (path === "/comments/stats") {
    const projectId = params.get("project_id") ?? undefined;
    const options = projectId ? { projectId } : {};
    try {
      validateCommentStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveCommentStats(COMMENTS, REFERENCE_NOW, options);
  }

  // Authoritative comment calendar buckets the same comment-feed derivation by
  // UTC day; reproduce the router's 422 validation, unknown-project 404 and
  // repository derivation over the shared seeds so live and mock agree exactly
  // (C402). This literal path must precede any dynamic /comments/{...} branch.
  if (path === "/comments/calendar") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: CommentCalendarOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateCommentCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveCommentCalendar(COMMENTS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative comment feed derives the same newest-first view as the
  // `/comments/feed` endpoint from the shared comment/project seeds; mirror its
  // 422 validation, unknown-project 404, page bound and repository derivation so
  // live and mock agree exactly. This must precede the `/comments` branch below.
  if (path === "/comments/feed") {
    const projectId = params.get("project_id") ?? undefined;
    const limitRaw = params.get("limit");
    const options: CommentFeedOptions = {
      ...(projectId ? { projectId } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateCommentFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (projectId && !PROJECTS.some((project) => project.id === projectId)) return NOT_FOUND;
    return deriveCommentFeed(COMMENTS, PROJECTS, REFERENCE_NOW, options);
  }

  // Authoritative single-comment overview derives a compact snapshot from the
  // same comment/project stores as the live `/comments/{id}/overview` endpoint;
  // mirror the router's 422 id + recent_limit validation, unknown-comment 404
  // and repository derivation so live and mock agree exactly (C254). This must
  // precede the generic `/comments` branch below.
  if (/^\/comments\/[^/]+\/overview$/.test(path)) {
    const commentId = pathParts[2] ?? "";
    const recentLimitRaw = params.get("recent_limit");
    const options =
      recentLimitRaw !== null ? { recentLimit: Number(recentLimitRaw) } : undefined;
    try {
      validateCommentOverviewArgs(commentId, options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    if (!COMMENTS.some((comment) => comment.id === commentId)) return NOT_FOUND;
    return deriveCommentOverview(
      commentId,
      { comments: COMMENTS, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
  }

  if (path === "/comments") {
    const assetId = params.get("asset_id");
    return COMMENTS.filter(
      (c) => c.project_id === params.get("project_id") && (!assetId || c.asset_id === assetId),
    );
  }
  if (path === "/storage/stats") {
    return STORAGE_STATS.find((s) => s.project_id === params.get("project_id")) ?? NOT_FOUND;
  }
  // Authoritative extension registry/installation stats are derived from the
  // extension store on every call; reproduce the router's 422 validation and
  // repository derivation over the shared seeds so live and mock agree. This
  // must precede the dynamic /extensions/{id} detail branch below.
  if (path === "/extensions/stats") {
    const typeRaw = params.get("type");
    const statusRaw = params.get("status");
    const options: ExtensionStatsOptions = {
      ...(typeRaw !== null ? { type: typeRaw as ExtensionStatsOptions["type"] } : {}),
      ...(statusRaw !== null ? { status: statusRaw as ExtensionStatsOptions["status"] } : {}),
    };
    try {
      validateExtensionStatsArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveExtensionStats(EXTENSIONS, REFERENCE_NOW, options);
  }
  if (path === "/extensions/feed") {
    const typeRaw = params.get("type");
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: ExtensionFeedOptions = {
      ...(typeRaw !== null ? { type: typeRaw as ExtensionFeedOptions["type"] } : {}),
      ...(statusRaw !== null ? { status: statusRaw as ExtensionFeedOptions["status"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateExtensionFeedArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveExtensionFeed(EXTENSIONS, REFERENCE_NOW, options);
  }
  // Authoritative extension-domain overview combines the stats + feed projections
  // over the same extension store. Mirror the router's 422 validation (type /
  // status / limit) so live and mock agree; this must precede the dynamic
  // /extensions/{id} detail branch below.
  if (path === "/extensions/overview") {
    const typeRaw = params.get("type");
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: ExtensionDomainOverviewOptions = {
      ...(typeRaw !== null ? { type: typeRaw as ExtensionDomainOverviewOptions["type"] } : {}),
      ...(statusRaw !== null ? { status: statusRaw as ExtensionDomainOverviewOptions["status"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateExtensionDomainOverviewArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveExtensionDomainOverview(EXTENSIONS, REFERENCE_NOW, options);
  }
  if (path === "/extensions/calendar") {
    const typeRaw = params.get("type");
    const statusRaw = params.get("status");
    const limitRaw = params.get("limit");
    const options: ExtensionCalendarOptions = {
      ...(typeRaw !== null ? { type: typeRaw as ExtensionCalendarOptions["type"] } : {}),
      ...(statusRaw !== null ? { status: statusRaw as ExtensionCalendarOptions["status"] } : {}),
      ...(limitRaw !== null ? { limit: Number(limitRaw) } : {}),
    };
    try {
      validateExtensionCalendarArgs(options);
    } catch (cause) {
      if (cause instanceof ApiError) {
        return jsonResponse(
          { error: { code: cause.code, message: cause.message, details: cause.details } },
          422,
        );
      }
      throw cause;
    }
    return deriveExtensionCalendar({ extensions: EXTENSIONS, now: REFERENCE_NOW }, options);
  }

  // Authoritative single-extension overview derives a compact snapshot from the
  // same extension store on every call; mirror the router's unknown-extension
  // 404 and repository derivation over the seeds. This must precede the dynamic
  // /extensions/{id} detail branch below (C222).
  if (/^\/extensions\/[^/]+\/overview$/.test(path)) {
    const extensionIdValue = pathParts[2] ?? "";
    if (!EXTENSIONS.some((e) => computeExtensionId(e.manifest.id) === extensionIdValue)) {
      return NOT_FOUND;
    }
    return deriveExtensionOverview(extensionIdValue, EXTENSIONS, REFERENCE_NOW);
  }

  if (path === "/extensions") return EXTENSIONS;
  if (path.startsWith("/extensions/")) {
    return EXTENSIONS.find((e) => e.manifest.id === id) ?? NOT_FOUND;
  }

  return NOT_FOUND;
}

function seedFetch(): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = new URL(String(input), "http://local");
    const path = url.pathname.replace(API_PREFIX, "");
    const body = resolveSeed(path, url.searchParams);
    if (body === NOT_FOUND) {
      return jsonResponse({ error: { code: "not_found", message: "not found" } }, 404);
    }
    // Derived endpoints may return an already-built error Response (e.g. the
    // dashboard/search 422 envelopes); pass it through rather than re-wrapping.
    if (
      body &&
      typeof body === "object" &&
      "ok" in body &&
      "status" in body &&
      "text" in body
    ) {
      return body as Response;
    }
    return jsonResponse(body);
  }) as typeof fetch;
}

const filmId = PROJECTS.find((p) => p.name.startsWith("Moonshot"))?.id ?? "";
/** Stable composite keys for the single timeline-entry overview probes (C374). */
const timelineOverviewKey = `project:${filmId}`;
const missingTimelineEntryKey = `project:00000000-0000-4000-8000-000000000000`;
/** A published asset in the film project, used by the single-asset export probe (C14). */
const exportAssetId =
  ASSETS.find((a) => a.project_id === filmId && a.storage.key.includes("/Publish/"))?.id ?? "";
const orgId = PROJECTS[0]?.org_id ?? "";
const emptyId = PROJECTS.find((p) => p.name.startsWith("Blank Slate"))?.id ?? "";
const failedJobId = JOBS.find((j) => j.status === "failed")?.id ?? "";
/** A seeded job event (and its parent job) used by the single-event overview probes. */
const eventOverviewJobId = JOB_EVENTS[0]?.job_id ?? "";
const eventOverviewSeq = JOB_EVENTS[0]?.seq ?? 0;
const conversationId = CONVERSATIONS.find((c) => c.project_id === filmId)?.id ?? "";
/** A seeded message in the film conversation, used by the single-message overview probes. */
const messageId = MESSAGES.find((m) => m.conversation_id === conversationId)?.id ?? "";
/** A project with no seeded conversations, so the feed scope is genuinely empty. */
const noConversationsId = PROJECTS.find((p) => p.name.startsWith("Northlight"))?.id ?? "";
const runId = ORCHESTRATION_RUNS[0]?.run_id ?? "";
const chainId = PIPELINE_CHAINS[0]?.id ?? "";
const planId = ORCHESTRATION_PLANS[0]?.plan_id ?? "";
const extensionId = EXTENSIONS[0]?.manifest.id ?? "";
/** Moonshot concept asset whose descendants exercise the full impact chain. */
const impactRootId = "0b5c1e2a-2000-4000-8000-000000000011";
/** Seeded asset (with version records) used by the single-version overview probes. */
const versionOverviewAssetId = ASSETS[0]?.id ?? "";
/** Seeded published asset used by the single-publication overview probes (C278). */
const publishOverviewAssetId =
  ASSETS.find((asset) => asset.metadata?.["publish_receipt"] !== undefined)?.id ?? "";
/** A seeded tag carried by assets across two projects (used by tag-overview probes, C282). */
const tagOverviewTag = "lora";
/** A seeded retried job (present in the ledger and the job store) used by retry-overview probes (C286). */
const retryOverviewJobId =
  JOB_RETRIES.find((entry) => JOBS.some((job) => job.id === entry.job_id))?.job_id ?? "";
/** A seeded activity event (from the canonical feed) used by activity-overview probes (C290). */
const activityOverviewEventId =
  deriveActivityFeed(ASSETS, JOBS, COMMENTS, { limit: 1_000_000_000 }).events?.[0]?.id ?? "";
/** A seeded presence signal key used by collaboration-overview probes (C294). */
const collaborationOverviewKey = (() => {
  const film = PROJECTS.find((project) => project.name.startsWith("Moonshot"));
  const presence = PRESENCE.find((entry) => entry.project_id === film?.id);
  return buildCollaborationSignalKey("presence", film?.id ?? "", presence?.user_id ?? "");
})();
/** Shared authoritative stores the unified workspace calendar aggregates (C690). */
const workspaceCalendarSeeds: WorkspaceCalendarSeeds = {
  assets: ASSETS,
  projects: PROJECTS,
  conversations: CONVERSATIONS,
  messages: MESSAGES,
  comments: COMMENTS,
  organizations: ORGANIZATIONS,
  members: ORGANIZATION_MEMBERS,
  users: USERS,
  extensions: EXTENSIONS,
  pipelineChains: PIPELINE_CHAINS,
  relationships: ASSET_RELATIONSHIPS,
  presences: PRESENCE,
  plans: ORCHESTRATION_PLANS,
  runs: ORCHESTRATION_RUNS,
  jobs: JOBS,
  uploads: UPLOADS,
  events: JOB_EVENTS,
  retries: JOB_RETRIES,
  versions: ASSET_VERSIONS,
  now: REFERENCE_NOW,
};

type Queries = {
  [K in keyof ApiClient]: ApiClient[K] extends (...args: infer A) => unknown
    ? (...args: A) => Promise<unknown>
    : never;
};

describe("live vs mock transport parity", () => {
  const live: ApiClient = createHttpApiClient("http://localhost:8000", {
    fetchImpl: seedFetch(),
  });

  it("returns identical payloads for every populated query", async () => {
    const cases: Array<[string, (api: ApiClient) => Promise<unknown>]> = [
      ["getHealth", (api) => api.getHealth()],
      ["getVersion", (api) => api.getVersion()],
      ["getHomeSummary", (api) => api.getHomeSummary()],
      ["getActivity", (api) => api.getActivity()],
      ["getActivityCalendar", (api) => api.getActivityCalendar()],
      ["getActivityCalendar scoped", (api) => api.getActivityCalendar({ projectId: filmId })],
      ["getActivityCalendar limited", (api) => api.getActivityCalendar({ limit: 2 })],
      ["getJobCalendar", (api) => api.getJobCalendar()],
      ["getJobCalendar scoped", (api) => api.getJobCalendar({ projectId: filmId })],
      ["getJobCalendar status", (api) => api.getJobCalendar({ status: "failed" })],
      ["getJobCalendar limited", (api) => api.getJobCalendar({ limit: 2 })],
      ["getActivityStats", (api) => api.getActivityStats()],
      ["getActivityStats scoped", (api) => api.getActivityStats({ projectId: filmId })],
      ["getActivityDomainOverview", (api) => api.getActivityDomainOverview()],
      [
        "getActivityDomainOverview scoped",
        (api) => api.getActivityDomainOverview({ projectId: filmId }),
      ],
      [
        "getActivityDomainOverview limited",
        (api) => api.getActivityDomainOverview({ recentLimit: 1 }),
      ],
      [
        "getActivityDomainOverview scoped and limited",
        (api) => api.getActivityDomainOverview({ projectId: filmId, recentLimit: 2 }),
      ],
      ["getActivityOverview", (api) => api.getActivityOverview(activityOverviewEventId)],
      [
        "getActivityOverview limited",
        (api) => api.getActivityOverview(activityOverviewEventId, { recentLimit: 1 }),
      ],
      [
        "getActivityOverview missing",
        (api) => api.getActivityOverview("asset-00000000-0000-4000-8000-000000000000"),
      ],
      ["getCollaborationOverview", (api) => api.getCollaborationOverview(collaborationOverviewKey)],
      [
        "getCollaborationOverview limited",
        (api) => api.getCollaborationOverview(collaborationOverviewKey, { recentLimit: 1 }),
      ],
      ["getActivity scoped", (api) => api.getActivity({ projectId: filmId })],
      ["getActivity filtered", (api) => api.getActivity({ projectId: filmId, kind: "job", limit: 3 })],
      ["getTimeline", (api) => api.getTimeline()],
      ["getTimeline scoped", (api) => api.getTimeline({ projectId: filmId })],
      ["getTimeline filtered", (api) => api.getTimeline({ projectId: filmId, kind: "job", limit: 3 })],
      ["getTimelineCalendar", (api) => api.getTimelineCalendar()],
      ["getTimelineCalendar scoped", (api) => api.getTimelineCalendar({ projectId: filmId })],
      ["getTimelineCalendar limited", (api) => api.getTimelineCalendar({ limit: 2 })],
      ["getTimelineStats", (api) => api.getTimelineStats()],
      ["getTimelineStats scoped", (api) => api.getTimelineStats({ projectId: filmId })],
      ["getTimelineDomainOverview", (api) => api.getTimelineDomainOverview()],
      [
        "getTimelineDomainOverview scoped",
        (api) => api.getTimelineDomainOverview({ projectId: filmId }),
      ],
      [
        "getTimelineDomainOverview filtered",
        (api) => api.getTimelineDomainOverview({ kind: "asset" }),
      ],
      [
        "getTimelineDomainOverview limited",
        (api) => api.getTimelineDomainOverview({ recentLimit: 2 }),
      ],
      ["getTimelineOverview", (api) => api.getTimelineOverview(timelineOverviewKey)],
      [
        "getTimelineOverview limited",
        (api) => api.getTimelineOverview(timelineOverviewKey, { recentLimit: 1 }),
      ],
      ["getTimelineOverview missing", (api) => api.getTimelineOverview(missingTimelineEntryKey)],
      ["getDashboard", (api) => api.getDashboard()],
      ["getDashboard limited", (api) => api.getDashboard({ recentLimit: 3 })],
      ["getWorkspaceHealth", (api) => api.getWorkspaceHealth()],
      ["getWorkspaceHealth scoped", (api) => api.getWorkspaceHealth({ projectId: filmId })],
      ["getWorkspaceOverview", (api) => api.getWorkspaceOverview()],
      ["getWorkspaceOverview scoped", (api) => api.getWorkspaceOverview({ projectId: filmId })],
      [
        "getWorkspaceOverview limited",
        (api) => api.getWorkspaceOverview({ recentLimit: 2 }),
      ],
      [
        "getWorkspaceOverview scoped and limited",
        (api) => api.getWorkspaceOverview({ projectId: filmId, recentLimit: 3 }),
      ],
      ["getWorkspaceProjectBoard", (api) => api.getWorkspaceProjectBoard()],
      [
        "getWorkspaceProjectBoard archived",
        (api) => api.getWorkspaceProjectBoard({ status: "archived" }),
      ],
      ["getWorkspaceProjectBoard limited", (api) => api.getWorkspaceProjectBoard({ limit: 2 })],
      [
        "getWorkspaceProjectBoard archived and limited",
        (api) => api.getWorkspaceProjectBoard({ status: "archived", limit: 1 }),
      ],
      ["getWorkspaceAssetBoard", (api) => api.getWorkspaceAssetBoard()],
      ["getWorkspaceAssetBoard typed", (api) => api.getWorkspaceAssetBoard({ type: "lora" })],
      ["getWorkspaceAssetBoard status", (api) => api.getWorkspaceAssetBoard({ status: "ready" })],
      ["getWorkspaceAssetBoard scoped", (api) => api.getWorkspaceAssetBoard({ projectId: filmId })],
      ["getWorkspaceAssetBoard limited", (api) => api.getWorkspaceAssetBoard({ limit: 2 })],
      [
        "getWorkspaceAssetBoard typed, scoped and limited",
        (api) => api.getWorkspaceAssetBoard({ type: "image", status: "ready", projectId: filmId, limit: 1 }),
      ],
      ["getWorkspaceJobBoard", (api) => api.getWorkspaceJobBoard()],
      ["getWorkspaceJobBoard status", (api) => api.getWorkspaceJobBoard({ status: "running" })],
      ["getWorkspaceJobBoard scoped", (api) => api.getWorkspaceJobBoard({ projectId: filmId })],
      ["getWorkspaceJobBoard limited", (api) => api.getWorkspaceJobBoard({ limit: 2 })],
      [
        "getWorkspaceJobBoard status, scoped and limited",
        (api) => api.getWorkspaceJobBoard({ status: "queued", projectId: filmId, limit: 1 }),
      ],
      ["getWorkspaceConversationBoard", (api) => api.getWorkspaceConversationBoard()],
      [
        "getWorkspaceConversationBoard role",
        (api) => api.getWorkspaceConversationBoard({ role: "assistant" }),
      ],
      [
        "getWorkspaceConversationBoard scoped",
        (api) => api.getWorkspaceConversationBoard({ projectId: filmId }),
      ],
      [
        "getWorkspaceConversationBoard limited",
        (api) => api.getWorkspaceConversationBoard({ limit: 2 }),
      ],
      [
        "getWorkspaceConversationBoard role, scoped and limited",
        (api) => api.getWorkspaceConversationBoard({ role: "user", projectId: filmId, limit: 1 }),
      ],
      ["getWorkspaceCommentBoard", (api) => api.getWorkspaceCommentBoard()],
      [
        "getWorkspaceCommentBoard reference",
        (api) => api.getWorkspaceCommentBoard({ reference: "asset" }),
      ],
      [
        "getWorkspaceCommentBoard scoped",
        (api) => api.getWorkspaceCommentBoard({ projectId: filmId }),
      ],
      [
        "getWorkspaceCommentBoard limited",
        (api) => api.getWorkspaceCommentBoard({ limit: 1 }),
      ],
      [
        "getWorkspaceCommentBoard reference, scoped and limited",
        (api) => api.getWorkspaceCommentBoard({ reference: "project", projectId: filmId, limit: 1 }),
      ],
      ["getWorkspaceUploadBoard", (api) => api.getWorkspaceUploadBoard()],
      [
        "getWorkspaceUploadBoard status",
        (api) => api.getWorkspaceUploadBoard({ status: "complete" }),
      ],
      [
        "getWorkspaceUploadBoard scoped",
        (api) => api.getWorkspaceUploadBoard({ projectId: filmId }),
      ],
      [
        "getWorkspaceUploadBoard limited",
        (api) => api.getWorkspaceUploadBoard({ limit: 2 }),
      ],
      [
        "getWorkspaceUploadBoard status, scoped and limited",
        (api) => api.getWorkspaceUploadBoard({ status: "pending", projectId: filmId, limit: 1 }),
      ],
      ["getWorkspacePublishBoard", (api) => api.getWorkspacePublishBoard()],
      [
        "getWorkspacePublishBoard type",
        (api) => api.getWorkspacePublishBoard({ type: "image" }),
      ],
      [
        "getWorkspacePublishBoard scoped",
        (api) => api.getWorkspacePublishBoard({ projectId: filmId }),
      ],
      [
        "getWorkspacePublishBoard limited",
        (api) => api.getWorkspacePublishBoard({ limit: 2 }),
      ],
      [
        "getWorkspacePublishBoard type, scoped and limited",
        (api) => api.getWorkspacePublishBoard({ type: "image", projectId: filmId, limit: 1 }),
      ],
      ["getWorkspaceEvents", (api) => api.getWorkspaceEvents()],
      ["getWorkspaceEvents type", (api) => api.getWorkspaceEvents({ type: "status" })],
      [
        "getWorkspaceEvents scoped",
        (api) => api.getWorkspaceEvents({ projectId: filmId }),
      ],
      ["getWorkspaceEvents limited", (api) => api.getWorkspaceEvents({ limit: 2 })],
      [
        "getWorkspaceEvents type, scoped and limited",
        (api) => api.getWorkspaceEvents({ type: "log", projectId: filmId, limit: 1 }),
      ],
      ["getWorkspaceVersions", (api) => api.getWorkspaceVersions()],
      [
        "getWorkspaceVersions scoped",
        (api) => api.getWorkspaceVersions({ projectId: filmId }),
      ],
      ["getWorkspaceVersions limited", (api) => api.getWorkspaceVersions({ limit: 2 })],
      [
        "getWorkspaceVersions scoped and limited",
        (api) => api.getWorkspaceVersions({ projectId: filmId, limit: 1 }),
      ],
      ["getWorkspaceLineage", (api) => api.getWorkspaceLineage()],
      [
        "getWorkspaceLineage scoped",
        (api) => api.getWorkspaceLineage({ projectId: filmId }),
      ],
      ["getWorkspaceLineage limited", (api) => api.getWorkspaceLineage({ limit: 2 })],
      [
        "getWorkspaceLineage scoped and limited",
        (api) => api.getWorkspaceLineage({ projectId: filmId, limit: 1 }),
      ],
      ["getWorkspaceActivity", (api) => api.getWorkspaceActivity()],
      ["getWorkspaceActivity kind", (api) => api.getWorkspaceActivity({ kind: "job" })],
      [
        "getWorkspaceActivity scoped",
        (api) => api.getWorkspaceActivity({ projectId: filmId }),
      ],
      ["getWorkspaceActivity limited", (api) => api.getWorkspaceActivity({ limit: 2 })],
      [
        "getWorkspaceActivity kind, scoped and limited",
        (api) => api.getWorkspaceActivity({ kind: "comment", projectId: filmId, limit: 1 }),
      ],
      ["getWorkspaceMessages", (api) => api.getWorkspaceMessages()],
      ["getWorkspaceMessages role", (api) => api.getWorkspaceMessages({ role: "user" })],
      [
        "getWorkspaceMessages scoped",
        (api) => api.getWorkspaceMessages({ projectId: filmId }),
      ],
      ["getWorkspaceMessages limited", (api) => api.getWorkspaceMessages({ limit: 2 })],
      [
        "getWorkspaceMessages role, scoped and limited",
        (api) => api.getWorkspaceMessages({ role: "assistant", projectId: filmId, limit: 1 }),
      ],
      ["getWorkspaceRetries", (api) => api.getWorkspaceRetries()],
      ["getWorkspaceRetries status", (api) => api.getWorkspaceRetries({ status: "failed" })],
      [
        "getWorkspaceRetries scoped",
        (api) => api.getWorkspaceRetries({ projectId: filmId }),
      ],
      ["getWorkspaceRetries limited", (api) => api.getWorkspaceRetries({ limit: 2 })],
      [
        "getWorkspaceRetries status, scoped and limited",
        (api) => api.getWorkspaceRetries({ status: "running", projectId: filmId, limit: 1 }),
      ],
      ["getWorkspaceExtensions", (api) => api.getWorkspaceExtensions()],
      ["getWorkspaceExtensions type", (api) => api.getWorkspaceExtensions({ type: "provider" })],
      ["getWorkspaceExtensions status", (api) => api.getWorkspaceExtensions({ status: "enabled" })],
      ["getWorkspaceExtensions limited", (api) => api.getWorkspaceExtensions({ limit: 2 })],
      [
        "getWorkspaceExtensions type, status and limited",
        (api) => api.getWorkspaceExtensions({ type: "provider", status: "enabled", limit: 1 }),
      ],
      ["getWorkspaceCapabilities", (api) => api.getWorkspaceCapabilities()],
      [
        "getWorkspaceCapabilities location",
        (api) => api.getWorkspaceCapabilities({ location: "cloud" }),
      ],
      [
        "getWorkspaceCapabilities status",
        (api) => api.getWorkspaceCapabilities({ status: "available" }),
      ],
      ["getWorkspaceCapabilities limited", (api) => api.getWorkspaceCapabilities({ limit: 2 })],
      [
        "getWorkspaceCapabilities location, status and limited",
        (api) => api.getWorkspaceCapabilities({ location: "cloud", status: "degraded", limit: 1 }),
      ],
      ["getWorkspaceTags", (api) => api.getWorkspaceTags()],
      ["getWorkspaceTags scoped", (api) => api.getWorkspaceTags({ projectId: filmId })],
      ["getWorkspaceTags limited", (api) => api.getWorkspaceTags({ limit: 2 })],
      [
        "getWorkspaceTags scoped and limited",
        (api) => api.getWorkspaceTags({ projectId: filmId, limit: 2 }),
      ],
      ["getWorkspaceProviders", (api) => api.getWorkspaceProviders()],
      ["getWorkspaceProviders location", (api) => api.getWorkspaceProviders({ location: "cloud" })],
      ["getWorkspaceProviders status", (api) => api.getWorkspaceProviders({ status: "available" })],
      ["getWorkspaceProviders limited", (api) => api.getWorkspaceProviders({ limit: 2 })],
      [
        "getWorkspaceProviders location, status and limited",
        (api) => api.getWorkspaceProviders({ location: "cloud", status: "degraded", limit: 1 }),
      ],
      ["getWorkspaceUsers", (api) => api.getWorkspaceUsers()],
      [
        "getWorkspaceUsers scoped",
        (api) => api.getWorkspaceUsers({ orgId: "0b5c1e2a-0000-4000-8000-000000000001" }),
      ],
      ["getWorkspaceUsers limited", (api) => api.getWorkspaceUsers({ limit: 2 })],
      [
        "getWorkspaceUsers scoped and limited",
        (api) =>
          api.getWorkspaceUsers({ orgId: "0b5c1e2a-0000-4000-8000-000000000001", limit: 1 }),
      ],
      ["getWorkspaceOrganizations", (api) => api.getWorkspaceOrganizations()],
      [
        "getWorkspaceOrganizations scoped",
        (api) => api.getWorkspaceOrganizations({ orgId: "0b5c1e2a-0000-4000-8000-000000000001" }),
      ],
      ["getWorkspaceOrganizations limited", (api) => api.getWorkspaceOrganizations({ limit: 1 })],
      [
        "getWorkspaceOrganizations scoped and limited",
        (api) =>
          api.getWorkspaceOrganizations({ orgId: "0b5c1e2a-0000-4000-8000-000000000001", limit: 1 }),
      ],
      ["getWorkspaceOperations", (api) => api.getWorkspaceOperations()],
      ["getWorkspaceOperations streaming", (api) => api.getWorkspaceOperations({ streaming: true })],
      ["getWorkspaceOperations batch", (api) => api.getWorkspaceOperations({ streaming: false })],
      [
        "getWorkspaceOperations provider scoped",
        (api) => api.getWorkspaceOperations({ providerId: "prov_comfy" }),
      ],
      [
        "getWorkspaceOperations empty provider scope",
        (api) => api.getWorkspaceOperations({ providerId: "missing" }),
      ],
      ["getWorkspaceOperations limited", (api) => api.getWorkspaceOperations({ limit: 1 })],
      [
        "getWorkspaceOperations filtered and limited",
        (api) => api.getWorkspaceOperations({ streaming: true, providerId: "prov_comfy", limit: 1 }),
      ],
      ["getWorkspacePipelines", (api) => api.getWorkspacePipelines()],
      ["getWorkspacePipelines scoped", (api) => api.getWorkspacePipelines({ projectId: filmId })],
      ["getWorkspacePipelines limited", (api) => api.getWorkspacePipelines({ limit: 1 })],
      ["getWorkspaceMemberships", (api) => api.getWorkspaceMemberships()],
      ["getWorkspaceMemberships scoped", (api) => api.getWorkspaceMemberships({ orgId })],
      ["getWorkspaceMemberships role", (api) => api.getWorkspaceMemberships({ role: "owner" })],
      ["getWorkspaceMemberships limited", (api) => api.getWorkspaceMemberships({ limit: 1 })],
      ["getWorkspaceSearch", (api) => api.getWorkspaceSearch()],
      ["getWorkspaceSearch scoped", (api) => api.getWorkspaceSearch({ projectId: filmId })],
      ["getWorkspaceSearch kind", (api) => api.getWorkspaceSearch({ kind: "asset" })],
      ["getWorkspaceSearch limited", (api) => api.getWorkspaceSearch({ limit: 1 })],
      ["getWorkspaceCollaboration", (api) => api.getWorkspaceCollaboration()],
      ["getWorkspaceCollaboration scoped", (api) => api.getWorkspaceCollaboration({ projectId: filmId })],
      ["getWorkspaceCollaboration signal", (api) => api.getWorkspaceCollaboration({ signal: "comment" })],
      ["getWorkspaceCollaboration limited", (api) => api.getWorkspaceCollaboration({ limit: 1 })],
      ["getWorkspaceTimeline", (api) => api.getWorkspaceTimeline()],
      ["getWorkspaceTimeline scoped", (api) => api.getWorkspaceTimeline({ projectId: filmId })],
      ["getWorkspaceTimeline kind", (api) => api.getWorkspaceTimeline({ kind: "asset" })],
      ["getWorkspaceTimeline limited", (api) => api.getWorkspaceTimeline({ limit: 1 })],
      ["getWorkspaceOrchestration", (api) => api.getWorkspaceOrchestration()],
      [
        "getWorkspaceOrchestration scoped",
        (api) => api.getWorkspaceOrchestration({ projectId: filmId }),
      ],
      [
        "getWorkspaceOrchestration kind",
        (api) => api.getWorkspaceOrchestration({ kind: "plan" }),
      ],
      ["getWorkspaceOrchestration limited", (api) => api.getWorkspaceOrchestration({ limit: 1 })],
      ["getWorkspaceCalendar", (api) => api.getWorkspaceCalendar()],
      ["getWorkspaceCalendar scoped", (api) => api.getWorkspaceCalendar({ projectId: filmId })],
      ["getWorkspaceCalendar domain", (api) => api.getWorkspaceCalendar({ domain: "job" })],
      ["getWorkspaceCalendar limited", (api) => api.getWorkspaceCalendar({ days: 1 })],
      ["getWorkspaceStats", (api) => api.getWorkspaceStats()],
      ["getWorkspaceStats scoped", (api) => api.getWorkspaceStats({ projectId: filmId })],
      ["getWorkspaceStats domain", (api) => api.getWorkspaceStats({ domain: "job" })],
      ["getWorkspaceDomains", (api) => api.getWorkspaceDomains()],
      ["getWorkspaceDomains scoped", (api) => api.getWorkspaceDomains({ projectId: filmId })],
      ["getWorkspaceDomains domain", (api) => api.getWorkspaceDomains({ domain: "job" })],
      ["getWorkspaceFeeds", (api) => api.getWorkspaceFeeds()],
      ["getWorkspaceFeeds scoped", (api) => api.getWorkspaceFeeds({ projectId: filmId })],
      ["getWorkspaceFeeds domain", (api) => api.getWorkspaceFeeds({ domain: "job" })],
      ["getWorkspacePeaks", (api) => api.getWorkspacePeaks()],
      ["getWorkspacePeaks scoped", (api) => api.getWorkspacePeaks({ projectId: filmId })],
      ["getWorkspacePeaks domain", (api) => api.getWorkspacePeaks({ domain: "job" })],
      ["getWorkspaceTrends", (api) => api.getWorkspaceTrends()],
      ["getWorkspaceTrends scoped", (api) => api.getWorkspaceTrends({ projectId: filmId })],
      ["getWorkspaceTrends domain", (api) => api.getWorkspaceTrends({ domain: "job" })],
      ["getWorkspaceTrends window", (api) => api.getWorkspaceTrends({ window: 7 })],
      ["getWorkspaceStreaks", (api) => api.getWorkspaceStreaks()],
      ["getWorkspaceStreaks scoped", (api) => api.getWorkspaceStreaks({ projectId: filmId })],
      ["getWorkspaceStreaks domain", (api) => api.getWorkspaceStreaks({ domain: "job" })],
      ["getWorkspaceStreaks window", (api) => api.getWorkspaceStreaks({ window: 30 })],
      ["getWorkspaceWeekdays", (api) => api.getWorkspaceWeekdays()],
      ["getWorkspaceWeekdays scoped", (api) => api.getWorkspaceWeekdays({ projectId: filmId })],
      ["getWorkspaceWeekdays domain", (api) => api.getWorkspaceWeekdays({ domain: "job" })],
      ["getWorkspaceWeekdays window", (api) => api.getWorkspaceWeekdays({ window: 30 })],
      ["getJobStats", (api) => api.getJobStats()],
      ["getJobStats scoped", (api) => api.getJobStats({ projectId: filmId })],
      ["getJobQueue", (api) => api.getJobQueue()],
      ["getJobQueue scoped", (api) => api.getJobQueue({ projectId: filmId })],
      ["getJobQueue limited", (api) => api.getJobQueue({ limit: 3 })],
      ["getJobQueue scoped and limited", (api) => api.getJobQueue({ projectId: filmId, limit: 2 })],
      ["getJobFeed", (api) => api.getJobFeed()],
      ["getJobFeed scoped", (api) => api.getJobFeed({ projectId: filmId })],
      ["getJobFeed filtered", (api) => api.getJobFeed({ status: "running" })],
      ["getJobFeed limited", (api) => api.getJobFeed({ limit: 2 })],
      [
        "getJobFeed scoped, filtered and limited",
        (api) => api.getJobFeed({ projectId: filmId, status: "running", limit: 1 }),
      ],
      ["getJobDomainOverview", (api) => api.getJobDomainOverview()],
      [
        "getJobDomainOverview scoped",
        (api) => api.getJobDomainOverview({ projectId: filmId }),
      ],
      [
        "getJobDomainOverview limited",
        (api) => api.getJobDomainOverview({ recentLimit: 1 }),
      ],
      [
        "getJobDomainOverview scoped and limited",
        (api) => api.getJobDomainOverview({ projectId: filmId, recentLimit: 2 }),
      ],
      ["getAssetStats", (api) => api.getAssetStats()],
      ["getAssetStats scoped", (api) => api.getAssetStats({ projectId: filmId })],
      ["getAssetFeed", (api) => api.getAssetFeed()],
      ["getAssetFeed scoped", (api) => api.getAssetFeed({ projectId: filmId })],
      ["getAssetFeed limited", (api) => api.getAssetFeed({ limit: 2 })],
      ["getAssetFeed scoped and limited", (api) => api.getAssetFeed({ projectId: filmId, limit: 1 })],
      ["getAssetDomainOverview", (api) => api.getAssetDomainOverview()],
      [
        "getAssetDomainOverview scoped",
        (api) => api.getAssetDomainOverview({ projectId: filmId }),
      ],
      [
        "getAssetDomainOverview limited",
        (api) => api.getAssetDomainOverview({ recentLimit: 1 }),
      ],
      [
        "getAssetDomainOverview scoped and limited",
        (api) => api.getAssetDomainOverview({ projectId: filmId, recentLimit: 2 }),
      ],
      ["getAssetCalendar", (api) => api.getAssetCalendar()],
      ["getAssetCalendar scoped", (api) => api.getAssetCalendar({ projectId: filmId })],
      ["getAssetCalendar typed", (api) => api.getAssetCalendar({ type: "image" })],
      ["getAssetCalendar limited", (api) => api.getAssetCalendar({ limit: 2 })],
      ["getConversationStats", (api) => api.getConversationStats()],
      ["getConversationStats scoped", (api) => api.getConversationStats({ projectId: filmId })],
      ["getConversationDomainOverview", (api) => api.getConversationDomainOverview()],
      [
        "getConversationDomainOverview scoped",
        (api) => api.getConversationDomainOverview({ projectId: filmId }),
      ],
      [
        "getConversationDomainOverview limited",
        (api) => api.getConversationDomainOverview({ recentLimit: 1 }),
      ],
      [
        "getConversationDomainOverview scoped and limited",
        (api) => api.getConversationDomainOverview({ projectId: filmId, recentLimit: 2 }),
      ],
      ["getConversationFeed", (api) => api.getConversationFeed()],
      ["getConversationFeed scoped", (api) => api.getConversationFeed({ projectId: filmId })],
      ["getConversationFeed limited", (api) => api.getConversationFeed({ limit: 2 })],
      [
        "getConversationFeed scoped and limited",
        (api) => api.getConversationFeed({ projectId: filmId, limit: 1 }),
      ],
      ["getConversationCalendar", (api) => api.getConversationCalendar()],
      ["getConversationCalendar scoped", (api) => api.getConversationCalendar({ projectId: filmId })],
      ["getConversationCalendar limited", (api) => api.getConversationCalendar({ limit: 2 })],
      ["getCommentFeed", (api) => api.getCommentFeed()],
      ["getCommentFeed scoped", (api) => api.getCommentFeed({ projectId: filmId })],
      ["getCommentFeed limited", (api) => api.getCommentFeed({ limit: 2 })],
      [
        "getCommentFeed scoped and limited",
        (api) => api.getCommentFeed({ projectId: filmId, limit: 1 }),
      ],
      ["getCommentCalendar", (api) => api.getCommentCalendar()],
      ["getCommentCalendar scoped", (api) => api.getCommentCalendar({ projectId: filmId })],
      ["getCommentCalendar limited", (api) => api.getCommentCalendar({ limit: 2 })],
      ["getCommentStats", (api) => api.getCommentStats()],
      ["getCommentStats scoped", (api) => api.getCommentStats({ projectId: filmId })],
      ["getCommentDomainOverview", (api) => api.getCommentDomainOverview()],
      [
        "getCommentDomainOverview scoped",
        (api) => api.getCommentDomainOverview({ projectId: filmId }),
      ],
      [
        "getCommentDomainOverview limited",
        (api) => api.getCommentDomainOverview({ recentLimit: 1 }),
      ],
      [
        "getCommentDomainOverview scoped and limited",
        (api) => api.getCommentDomainOverview({ projectId: filmId, recentLimit: 2 }),
      ],
      ["getCommentOverview", (api) => api.getCommentOverview(COMMENTS[0]?.id ?? "")],
      [
        "getCommentOverview limited",
        (api) => api.getCommentOverview(COMMENTS[0]?.id ?? "", { recentLimit: 1 }),
      ],
      [
        "getCommentOverview missing",
        (api) => api.getCommentOverview("00000000-0000-4000-8000-000000000000"),
      ],
      ["getProjectStats", (api) => api.getProjectStats()],
      ["getProjectStats scoped", (api) => api.getProjectStats({ orgId })],
      ["getProjectDomainOverview", (api) => api.getProjectDomainOverview()],
      [
        "getProjectDomainOverview scoped",
        (api) => api.getProjectDomainOverview({ orgId }),
      ],
      [
        "getProjectDomainOverview limited",
        (api) => api.getProjectDomainOverview({ recentLimit: 1 }),
      ],
      [
        "getProjectDomainOverview scoped and limited",
        (api) => api.getProjectDomainOverview({ orgId, recentLimit: 2 }),
      ],
      ["getProjectCalendar", (api) => api.getProjectCalendar()],
      ["getProjectCalendar scoped", (api) => api.getProjectCalendar({ orgId })],
      ["getProjectCalendar filtered", (api) => api.getProjectCalendar({ lifecycle: "archived" })],
      ["getProjectCalendar limited", (api) => api.getProjectCalendar({ limit: 2 })],
      [
        "getProjectCalendar scoped, filtered and limited",
        (api) => api.getProjectCalendar({ orgId, lifecycle: "active", limit: 1 }),
      ],
      ["getProjectFeed", (api) => api.getProjectFeed()],
      ["getProjectFeed scoped", (api) => api.getProjectFeed({ orgId })],
      ["getProjectFeed filtered", (api) => api.getProjectFeed({ lifecycle: "archived" })],
      ["getProjectFeed limited", (api) => api.getProjectFeed({ limit: 2 })],
      [
        "getProjectFeed scoped, filtered and limited",
        (api) => api.getProjectFeed({ orgId, lifecycle: "active", limit: 1 }),
      ],
      ["getProjectOverview", (api) => api.getProjectOverview(filmId)],
      ["getProjectOverview limited", (api) => api.getProjectOverview(filmId, { recentLimit: 2 })],
      ["getAssetOverview", (api) => api.getAssetOverview(impactRootId)],
      ["getAssetOverview limited", (api) => api.getAssetOverview(impactRootId, { recentLimit: 2 })],
      ["getConversationOverview", (api) => api.getConversationOverview(conversationId)],
      [
        "getConversationOverview limited",
        (api) => api.getConversationOverview(conversationId, { recentLimit: 2 }),
      ],
      ["getMessageOverview", (api) => api.getMessageOverview(conversationId, messageId)],
      [
        "getMessageOverview limited",
        (api) => api.getMessageOverview(conversationId, messageId, { recentLimit: 2 }),
      ],
      [
        "getMessageOverview missing message",
        (api) => api.getMessageOverview(conversationId, "00000000-0000-4000-8000-000000000000"),
      ],
      ["getJobOverview", (api) => api.getJobOverview(failedJobId)],
      ["getJobOverview limited", (api) => api.getJobOverview(failedJobId, { recentLimit: 2 })],
      ["getEventOverview", (api) => api.getEventOverview(eventOverviewJobId, eventOverviewSeq)],
      [
        "getEventOverview limited",
        (api) => api.getEventOverview(eventOverviewJobId, eventOverviewSeq, { recentLimit: 2 }),
      ],
      ["getEventOverview missing sequence", (api) => api.getEventOverview(eventOverviewJobId, 999)],
      ["getProviderOverview", (api) => api.getProviderOverview("prov_local")],
      ["getCapabilityOverview", (api) => api.getCapabilityOverview("text-to-image")],
      ["getCapabilityStats", (api) => api.getCapabilityStats()],
      ["getCapabilityFeed", (api) => api.getCapabilityFeed()],
      ["getCapabilityFeed scoped", (api) => api.getCapabilityFeed({ location: "cloud" })],
      [
        "getCapabilityFeed filtered",
        (api) => api.getCapabilityFeed({ location: "cloud", status: "degraded" }),
      ],
      ["getCapabilityFeed limited", (api) => api.getCapabilityFeed({ limit: 2 })],
      ["getCapabilityDomainOverview", (api) => api.getCapabilityDomainOverview()],
      [
        "getCapabilityDomainOverview scoped",
        (api) => api.getCapabilityDomainOverview({ location: "cloud", status: "degraded" }),
      ],
      [
        "getCapabilityDomainOverview limited",
        (api) => api.getCapabilityDomainOverview({ limit: 2 }),
      ],
      ["getProviderStats", (api) => api.getProviderStats()],
      ["getProviderStats scoped", (api) => api.getProviderStats({ location: "cloud" })],
      ["getProviderStats filtered", (api) => api.getProviderStats({ location: "cloud", status: "degraded" })],
      ["getProviderFeed", (api) => api.getProviderFeed()],
      ["getProviderFeed scoped", (api) => api.getProviderFeed({ location: "cloud" })],
      ["getProviderFeed filtered", (api) => api.getProviderFeed({ location: "cloud", status: "degraded" })],
      ["getProviderFeed limited", (api) => api.getProviderFeed({ limit: 2 })],
      ["getProviderDomainOverview", (api) => api.getProviderDomainOverview()],
      [
        "getProviderDomainOverview filtered",
        (api) => api.getProviderDomainOverview({ location: "cloud", status: "degraded" }),
      ],
      [
        "getProviderDomainOverview limited",
        (api) => api.getProviderDomainOverview({ limit: 2 }),
      ],
      ["getExtensionStats", (api) => api.getExtensionStats()],
      ["getExtensionStats scoped", (api) => api.getExtensionStats({ type: "ui" })],
      ["getExtensionStats filtered", (api) => api.getExtensionStats({ type: "ui", status: "enabled" })],
      ["getExtensionFeed", (api) => api.getExtensionFeed()],
      ["getExtensionFeed scoped", (api) => api.getExtensionFeed({ type: "provider" })],
      ["getExtensionFeed filtered", (api) => api.getExtensionFeed({ status: "enabled" })],
      ["getExtensionFeed limited", (api) => api.getExtensionFeed({ limit: 2 })],
      [
        "getExtensionFeed filtered and limited",
        (api) => api.getExtensionFeed({ type: "ui", status: "disabled", limit: 1 }),
      ],
      ["getExtensionDomainOverview", (api) => api.getExtensionDomainOverview()],
      [
        "getExtensionDomainOverview filtered",
        (api) => api.getExtensionDomainOverview({ type: "ui", status: "enabled" }),
      ],
      ["getExtensionDomainOverview limited", (api) => api.getExtensionDomainOverview({ limit: 2 })],
      ["getExtensionCalendar", (api) => api.getExtensionCalendar()],
      ["getExtensionCalendar scoped", (api) => api.getExtensionCalendar({ type: "provider" })],
      [
        "getExtensionCalendar filtered",
        (api) => api.getExtensionCalendar({ status: "enabled" }),
      ],
      ["getExtensionCalendar limited", (api) => api.getExtensionCalendar({ limit: 1 })],
      [
        "getExtensionCalendar scoped, filtered and limited",
        (api) => api.getExtensionCalendar({ type: "ui", status: "disabled", limit: 1 }),
      ],
      [
        "getExtensionOverview",
        (api) => api.getExtensionOverview(computeExtensionId(EXTENSIONS[0]?.manifest.id ?? "")),
      ],
      ["getOrganizationFeed", (api) => api.getOrganizationFeed()],
      ["getOrganizationFeed limited", (api) => api.getOrganizationFeed({ limit: 1 })],
      ["getOrganizationCalendar", (api) => api.getOrganizationCalendar()],
      ["getOrganizationCalendar limited", (api) => api.getOrganizationCalendar({ limit: 1 })],
      ["getOrganizationStats", (api) => api.getOrganizationStats()],
      ["getOrganizationStats scoped", (api) => api.getOrganizationStats({ orgId })],
      ["getOrganizationStats unknown", (api) => api.getOrganizationStats({ orgId: "00000000-0000-4000-8000-000000000000" })],
      ["getOrganizationDomainOverview", (api) => api.getOrganizationDomainOverview()],
      [
        "getOrganizationDomainOverview scoped",
        (api) => api.getOrganizationDomainOverview({ orgId, recentLimit: 2 }),
      ],
      [
        "getOrganizationDomainOverview limited",
        (api) => api.getOrganizationDomainOverview({ recentLimit: 1 }),
      ],
      ["getUserStats", (api) => api.getUserStats()],
      ["getUserStats scoped", (api) => api.getUserStats({ orgId })],
      ["getUserStats unknown", (api) => api.getUserStats({ orgId: "00000000-0000-4000-8000-000000000000" })],
      ["getUserFeed", (api) => api.getUserFeed()],
      ["getUserFeed scoped", (api) => api.getUserFeed({ orgId })],
      ["getUserFeed limited", (api) => api.getUserFeed({ limit: 2 })],
      ["getUserFeed unknown", (api) => api.getUserFeed({ orgId: "00000000-0000-4000-8000-000000000000" })],
      ["getUserDomainOverview", (api) => api.getUserDomainOverview()],
      ["getUserDomainOverview scoped", (api) => api.getUserDomainOverview({ orgId })],
      ["getUserDomainOverview limited", (api) => api.getUserDomainOverview({ recentLimit: 1 })],
      ["getUserCalendar", (api) => api.getUserCalendar()],
      ["getUserCalendar scoped", (api) => api.getUserCalendar({ orgId })],
      ["getUserCalendar limited", (api) => api.getUserCalendar({ limit: 1 })],
      ["getUserCalendar unknown", (api) => api.getUserCalendar({ orgId: "00000000-0000-4000-8000-000000000000" })],
      ["getOrganizationOverview", (api) => api.getOrganizationOverview(orgId)],
      ["getOrganizationOverview limited", (api) => api.getOrganizationOverview(orgId, { recentLimit: 2 })],
      ["getUserOverview", (api) => api.getUserOverview(CURRENT_USER.id)],
      ["getUserOverview limited", (api) => api.getUserOverview(CURRENT_USER.id, { recentLimit: 2 })],
      ["getMembershipOverview", (api) => api.getMembershipOverview(orgId, CURRENT_USER.id)],
      [
        "getMembershipOverview limited",
        (api) => api.getMembershipOverview(orgId, CURRENT_USER.id, { recentLimit: 2 }),
      ],
      ["getMembershipFeed", (api) => api.getMembershipFeed()],
      ["getMembershipFeed scoped", (api) => api.getMembershipFeed({ orgId })],
      ["getMembershipFeed filtered", (api) => api.getMembershipFeed({ role: "owner" })],
      ["getMembershipFeed limited", (api) => api.getMembershipFeed({ limit: 2 })],
      [
        "getMembershipFeed unknown org",
        (api) => api.getMembershipFeed({ orgId: "00000000-0000-4000-8000-000000000000" }),
      ],
      ["getMembershipStats", (api) => api.getMembershipStats()],
      ["getMembershipStats scoped", (api) => api.getMembershipStats({ orgId })],
      ["getMembershipStats filtered", (api) => api.getMembershipStats({ role: "owner" })],
      [
        "getMembershipStats unknown org",
        (api) => api.getMembershipStats({ orgId: "00000000-0000-4000-8000-000000000000" }),
      ],
      ["getMembershipDomainOverview", (api) => api.getMembershipDomainOverview()],
      [
        "getMembershipDomainOverview scoped",
        (api) => api.getMembershipDomainOverview({ orgId }),
      ],
      [
        "getMembershipDomainOverview filtered",
        (api) => api.getMembershipDomainOverview({ role: "owner" }),
      ],
      [
        "getMembershipDomainOverview limited",
        (api) => api.getMembershipDomainOverview({ recentLimit: 2 }),
      ],
      [
        "getMembershipDomainOverview unknown org",
        (api) =>
          api.getMembershipDomainOverview({ orgId: "00000000-0000-4000-8000-000000000000" }),
      ],
      ["getMembershipCalendar", (api) => api.getMembershipCalendar()],
      ["getMembershipCalendar scoped", (api) => api.getMembershipCalendar({ orgId })],
      [
        "getMembershipCalendar filtered",
        (api) => api.getMembershipCalendar({ role: "owner" }),
      ],
      ["getMembershipCalendar limited", (api) => api.getMembershipCalendar({ limit: 2 })],
      [
        "getMembershipCalendar scoped, filtered and limited",
        (api) => api.getMembershipCalendar({ orgId, role: "owner", limit: 1 }),
      ],
      [
        "getMembershipCalendar unknown org",
        (api) =>
          api.getMembershipCalendar({ orgId: "00000000-0000-4000-8000-000000000000" }),
      ],
      ["getPipelineStats", (api) => api.getPipelineStats()],
      ["getPipelineStats scoped", (api) => api.getPipelineStats({ projectId: filmId })],
      ["getPipelineCalendar", (api) => api.getPipelineCalendar()],
      ["getPipelineCalendar scoped", (api) => api.getPipelineCalendar({ projectId: filmId })],
      ["getPipelineCalendar kind filtered", (api) => api.getPipelineCalendar({ kind: "shot" })],
      ["getPipelineCalendar limited", (api) => api.getPipelineCalendar({ limit: 2 })],
      [
        "getPipelineCalendar scoped, filtered and limited",
        (api) => api.getPipelineCalendar({ projectId: filmId, kind: "training", limit: 1 }),
      ],
      ["getPipelineFeed", (api) => api.getPipelineFeed()],
      ["getPipelineFeed scoped", (api) => api.getPipelineFeed({ projectId: filmId })],
      ["getPipelineFeed kind filtered", (api) => api.getPipelineFeed({ kind: "shot" })],
      ["getPipelineFeed limited", (api) => api.getPipelineFeed({ limit: 2 })],
      [
        "getPipelineFeed scoped, filtered and limited",
        (api) => api.getPipelineFeed({ projectId: filmId, kind: "training", limit: 1 }),
      ],
      ["getPipelineOverview", (api) => api.getPipelineOverview()],
      ["getPipelineOverview scoped", (api) => api.getPipelineOverview({ projectId: filmId })],
      ["getPipelineOverview limited", (api) => api.getPipelineOverview({ recentLimit: 1 })],
      [
        "getPipelineOverview scoped and limited",
        (api) => api.getPipelineOverview({ projectId: filmId, recentLimit: 2 }),
      ],
      ["getChainOverview", (api) => api.getChainOverview(chainId)],
      ["getChainOverview limited", (api) => api.getChainOverview(chainId, { recentLimit: 1 })],
      ["getChainOverview missing", (api) => api.getChainOverview("00000000-0000-4000-8000-000000000000")],
      ["getLineageStats", (api) => api.getLineageStats()],
      ["getLineageStats scoped", (api) => api.getLineageStats({ projectId: filmId })],
      ["getLineageFeed", (api) => api.getLineageFeed()],
      ["getLineageFeed scoped", (api) => api.getLineageFeed({ projectId: filmId })],
      ["getLineageFeed limited", (api) => api.getLineageFeed({ limit: 2 })],
      [
        "getLineageFeed scoped and limited",
        (api) => api.getLineageFeed({ projectId: filmId, limit: 1 }),
      ],
      ["getLineageDomainOverview", (api) => api.getLineageDomainOverview()],
      [
        "getLineageDomainOverview scoped",
        (api) => api.getLineageDomainOverview({ projectId: filmId }),
      ],
      ["getLineageDomainOverview limited", (api) => api.getLineageDomainOverview({ recentLimit: 2 })],
      ["getLineageCalendar", (api) => api.getLineageCalendar()],
      ["getLineageCalendar scoped", (api) => api.getLineageCalendar({ projectId: filmId })],
      ["getLineageCalendar limited", (api) => api.getLineageCalendar({ limit: 2 })],
      [
        "getLineageCalendar scoped and limited",
        (api) => api.getLineageCalendar({ projectId: filmId, limit: 1 }),
      ],
      ["getCollaborationStats", (api) => api.getCollaborationStats()],
      ["getCollaborationStats scoped", (api) => api.getCollaborationStats({ projectId: filmId })],
      ["getCollaborationFeed", (api) => api.getCollaborationFeed()],
      ["getCollaborationFeed scoped", (api) => api.getCollaborationFeed({ projectId: filmId })],
      ["getCollaborationFeed filtered", (api) => api.getCollaborationFeed({ signal: "comment" })],
      ["getCollaborationFeed limited", (api) => api.getCollaborationFeed({ limit: 2 })],
      ["getCollaborationDomainOverview", (api) => api.getCollaborationDomainOverview()],
      [
        "getCollaborationDomainOverview scoped",
        (api) => api.getCollaborationDomainOverview({ projectId: filmId }),
      ],
      [
        "getCollaborationDomainOverview limited",
        (api) => api.getCollaborationDomainOverview({ recentLimit: 2 }),
      ],
      [
        "getCollaborationFeed scoped, filtered and limited",
        (api) => api.getCollaborationFeed({ projectId: filmId, signal: "presence", limit: 1 }),
      ],
      ["getCollaborationCalendar", (api) => api.getCollaborationCalendar()],
      [
        "getCollaborationCalendar scoped",
        (api) => api.getCollaborationCalendar({ projectId: filmId }),
      ],
      [
        "getCollaborationCalendar filtered",
        (api) => api.getCollaborationCalendar({ signal: "comment" }),
      ],
      ["getCollaborationCalendar limited", (api) => api.getCollaborationCalendar({ limit: 2 })],
      [
        "getCollaborationCalendar scoped, filtered and limited",
        (api) =>
          api.getCollaborationCalendar({ projectId: filmId, signal: "presence", limit: 1 }),
      ],
      ["getOrchestrationStats", (api) => api.getOrchestrationStats()],
      ["getOrchestrationStats scoped", (api) => api.getOrchestrationStats({ projectId: filmId })],
      ["getOrchestrationFeed", (api) => api.getOrchestrationFeed()],
      ["getOrchestrationFeed scoped", (api) => api.getOrchestrationFeed({ projectId: filmId })],
      ["getOrchestrationFeed kind filtered", (api) => api.getOrchestrationFeed({ kind: "run" })],
      ["getOrchestrationFeed limited", (api) => api.getOrchestrationFeed({ limit: 2 })],
      [
        "getOrchestrationFeed scoped, filtered and limited",
        (api) => api.getOrchestrationFeed({ projectId: filmId, kind: "plan", limit: 1 }),
      ],
      ["getOrchestrationOverview", (api) => api.getOrchestrationOverview()],
      [
        "getOrchestrationOverview scoped",
        (api) => api.getOrchestrationOverview({ projectId: filmId }),
      ],
      [
        "getOrchestrationOverview kind filtered",
        (api) => api.getOrchestrationOverview({ kind: "run" }),
      ],
      [
        "getOrchestrationOverview limited",
        (api) => api.getOrchestrationOverview({ recentLimit: 1 }),
      ],
      [
        "getOrchestrationOverview scoped, filtered and limited",
        (api) =>
          api.getOrchestrationOverview({ projectId: filmId, kind: "plan", recentLimit: 2 }),
      ],
      ["getOrchestrationCalendar", (api) => api.getOrchestrationCalendar()],
      [
        "getOrchestrationCalendar scoped",
        (api) => api.getOrchestrationCalendar({ projectId: filmId }),
      ],
      [
        "getOrchestrationCalendar kind filtered",
        (api) => api.getOrchestrationCalendar({ kind: "run" }),
      ],
      ["getOrchestrationCalendar limited", (api) => api.getOrchestrationCalendar({ limit: 2 })],
      [
        "getOrchestrationCalendar scoped, filtered and limited",
        (api) => api.getOrchestrationCalendar({ projectId: filmId, kind: "plan", limit: 1 }),
      ],
      ["getPlanOverview", (api) => api.getPlanOverview(planId)],
      ["getPlanOverview limited", (api) => api.getPlanOverview(planId, { recentLimit: 1 })],
      ["getPlanOverview missing", (api) => api.getPlanOverview("00000000-0000-4000-8000-000000000000")],
      ["getRunOverview", (api) => api.getRunOverview(runId)],
      ["getRunOverview limited", (api) => api.getRunOverview(runId, { recentLimit: 1 })],
      ["getRunOverview missing", (api) => api.getRunOverview("00000000-0000-4000-8000-000000000000")],
      ["listProjects", (api) => api.listProjects()],
      ["getProject", (api) => api.getProject(filmId)],
      ["listAssets", (api) => api.listAssets()],
      ["getAsset", (api) => api.getAsset(ASSETS[0]?.id ?? "")],
      ["listRecentAssets", (api) => api.listRecentAssets(6)],
      ["listAssetsByProject", (api) => api.listAssetsByProject(filmId)],
      ["listJobs", (api) => api.listJobs()],
      ["listJobsByProject", (api) => api.listJobsByProject(filmId)],
      ["getJob", (api) => api.getJob(failedJobId)],
      ["getJobLogs", (api) => api.getJobLogs(failedJobId)],
      ["getJobLogs filtered", (api) => api.getJobLogs(failedJobId, { level: "error" })],
      ["getJobLogs paged", (api) => api.getJobLogs(failedJobId, { sinceSeq: 1, limit: 2 })],
      ["getJobEventFrame", (api) => api.getJobEventFrame(failedJobId)],
      ["getJobEventFrame resumed", (api) => api.getJobEventFrame(failedJobId, { since: 2 })],
      ["getJobEventFrame missing", (api) => api.getJobEventFrame("00000000-0000-4000-8000-000000000000")],
      ["getProjectDetail", (api) => api.getProjectDetail(filmId)],
      ["getProjectAudit", (api) => api.getProjectAudit(filmId)],
      ["listProviders", (api) => api.listProviders()],
      ["getProvider", (api) => api.getProvider("prov_local")],
      ["listWorkflowTemplates", (api) => api.listWorkflowTemplates()],
      ["getProjectExports", (api) => api.getProjectExports(filmId)],
      ["getAssetExports", (api) => api.getAssetExports(exportAssetId)],
      ["getAssetExports missing", (api) => api.getAssetExports("00000000-0000-4000-8000-000000000000")],
      ["getOperations", (api) => api.getOperations()],
      ["getOperationFeed", (api) => api.getOperationFeed()],
      ["getOperationFeed streaming", (api) => api.getOperationFeed({ streaming: true })],
      ["getOperationFeed non-streaming", (api) => api.getOperationFeed({ streaming: false })],
      ["getOperationFeed limited", (api) => api.getOperationFeed({ limit: 2 })],
      ["getOperationStats", (api) => api.getOperationStats()],
      ["getOperationDomainOverview", (api) => api.getOperationDomainOverview()],
      [
        "getOperationDomainOverview filtered",
        (api) => api.getOperationDomainOverview({ streaming: true, provider_id: "prov-a" }),
      ],
      [
        "getOperationDomainOverview limited",
        (api) => api.getOperationDomainOverview({ limit: 2 }),
      ],
      ["getOperationExecutionStats", (api) => api.getOperationExecutionStats("text-to-image")],
      [
        "getOperationExecutionStats scoped",
        (api) => api.getOperationExecutionStats("text-to-image", { projectId: filmId }),
      ],
      ["getOperationJobFeed", (api) => api.getOperationJobFeed("lora-train")],
      [
        "getOperationJobFeed scoped",
        (api) => api.getOperationJobFeed("lora-train", { projectId: filmId }),
      ],
      [
        "getOperationJobFeed filtered",
        (api) => api.getOperationJobFeed("lora-train", { status: "running" }),
      ],
      ["getOperationJobFeed limited", (api) => api.getOperationJobFeed("lora-train", { limit: 2 })],
      ["getOperationOverview", (api) => api.getOperationOverview("text-to-image")],
      ["listCapabilities", (api) => api.listCapabilities()],
      ["listConversations", (api) => api.listConversations(filmId)],
      ["getConversation", (api) => api.getConversation(conversationId)],
      ["listMessages", (api) => api.listMessages(conversationId)],
      ["getSession", (api) => api.getSession()],
      ["getCurrentUser", (api) => api.getCurrentUser()],
      ["listOrganizations", (api) => api.listOrganizations()],
      ["getOrchestrationRun", (api) => api.getOrchestrationRun(runId)],
      ["listPresence", (api) => api.listPresence(filmId)],
      ["listComments", (api) => api.listComments(filmId)],
      ["getStorageStats", (api) => api.getStorageStats(filmId)],
      ["listExtensions", (api) => api.listExtensions()],
      ["getExtension", (api) => api.getExtension(extensionId)],
      ["search", (api) => api.search("moon")],
      ["search filtered", (api) => api.search("moon", { kind: "asset", limit: 3 })],
      ["searchSuggest", (api) => api.searchSuggest("moon")],
      ["searchSuggest filtered", (api) => api.searchSuggest("moon", { kind: "conversation" })],
      ["searchSuggest limited", (api) => api.searchSuggest("moon", { limit: 2 })],
      [
        "searchSuggest filtered and limited",
        (api) => api.searchSuggest("moon", { kind: "asset", limit: 1 }),
      ],
      ["getSearchFeed", (api) => api.getSearchFeed()],
      ["getSearchFeed scoped", (api) => api.getSearchFeed({ projectId: filmId })],
      ["getSearchFeed kind filtered", (api) => api.getSearchFeed({ kind: "asset" })],
      ["getSearchFeed limited", (api) => api.getSearchFeed({ limit: 2 })],
      [
        "getSearchFeed scoped, filtered and limited",
        (api) => api.getSearchFeed({ projectId: filmId, kind: "conversation", limit: 1 }),
      ],
      ["getSearchCalendar", (api) => api.getSearchCalendar()],
      ["getSearchCalendar scoped", (api) => api.getSearchCalendar({ projectId: filmId })],
      ["getSearchCalendar kind filtered", (api) => api.getSearchCalendar({ kind: "asset" })],
      ["getSearchCalendar limited", (api) => api.getSearchCalendar({ limit: 2 })],
      [
        "getSearchCalendar scoped, filtered and limited",
        (api) => api.getSearchCalendar({ projectId: filmId, kind: "conversation", limit: 1 }),
      ],
      ["getSearchOverview project", (api) => api.getSearchOverview("project", filmId)],
      ["getSearchOverview asset", (api) => api.getSearchOverview("asset", ASSETS[0]?.id ?? "")],
      ["getSearchOverview conversation", (api) => api.getSearchOverview("conversation", conversationId)],
      [
        "getSearchOverview limited",
        (api) => api.getSearchOverview("project", filmId, { recentLimit: 1 }),
      ],
      [
        "getSearchOverview missing",
        (api) => api.getSearchOverview("asset", "00000000-0000-4000-8000-000000000000"),
      ],
      ["getSearchStats", (api) => api.getSearchStats()],
      ["getSearchStats scoped", (api) => api.getSearchStats({ projectId: filmId })],
      ["getSearchDomainOverview", (api) => api.getSearchDomainOverview()],
      [
        "getSearchDomainOverview scoped",
        (api) => api.getSearchDomainOverview({ projectId: filmId }),
      ],
      [
        "getSearchDomainOverview limited",
        (api) => api.getSearchDomainOverview({ recentLimit: 1 }),
      ],
      [
        "getSearchDomainOverview scoped and limited",
        (api) => api.getSearchDomainOverview({ projectId: filmId, recentLimit: 2 }),
      ],
      ["getUploadStats", (api) => api.getUploadStats()],
      ["getUploadStats scoped", (api) => api.getUploadStats({ projectId: filmId })],
      ["getUploadFeed", (api) => api.getUploadFeed()],
      ["getUploadFeed scoped", (api) => api.getUploadFeed({ projectId: filmId })],
      ["getUploadFeed limited", (api) => api.getUploadFeed({ limit: 3 })],
      [
        "getUploadFeed scoped and limited",
        (api) => api.getUploadFeed({ projectId: filmId, limit: 2 }),
      ],
      ["getUploadCalendar", (api) => api.getUploadCalendar()],
      ["getUploadCalendar scoped", (api) => api.getUploadCalendar({ projectId: filmId })],
      ["getUploadCalendar limited", (api) => api.getUploadCalendar({ limit: 2 })],
      ["getUploadDomainOverview", (api) => api.getUploadDomainOverview()],
      [
        "getUploadDomainOverview scoped",
        (api) => api.getUploadDomainOverview({ projectId: filmId }),
      ],
      [
        "getUploadDomainOverview limited",
        (api) => api.getUploadDomainOverview({ recentLimit: 1 }),
      ],
      [
        "getUploadDomainOverview scoped and limited",
        (api) => api.getUploadDomainOverview({ projectId: filmId, recentLimit: 2 }),
      ],
      ["getUploadOverview", (api) => api.getUploadOverview(UPLOADS[0]?.upload_id ?? "")],
      [
        "getUploadOverview missing",
        (api) => api.getUploadOverview("00000000-0000-4000-8000-000000000000"),
      ],
      ["getEventDomainOverview", (api) => api.getEventDomainOverview()],
      [
        "getEventDomainOverview scoped",
        (api) => api.getEventDomainOverview({ projectId: filmId }),
      ],
      [
        "getEventDomainOverview limited",
        (api) => api.getEventDomainOverview({ recentLimit: 2 }),
      ],
      ["getEventStats", (api) => api.getEventStats()],
      ["getEventStats scoped", (api) => api.getEventStats({ projectId: filmId })],
      ["getEventFeed", (api) => api.getEventFeed()],
      ["getEventFeed scoped", (api) => api.getEventFeed({ projectId: filmId })],
      ["getEventFeed filtered", (api) => api.getEventFeed({ type: "progress" })],
      ["getEventFeed limited", (api) => api.getEventFeed({ limit: 2 })],
      [
        "getEventFeed scoped, filtered and limited",
        (api) => api.getEventFeed({ projectId: filmId, type: "progress", limit: 1 }),
      ],
      ["getEventCalendar", (api) => api.getEventCalendar()],
      ["getEventCalendar scoped", (api) => api.getEventCalendar({ projectId: filmId })],
      ["getEventCalendar filtered", (api) => api.getEventCalendar({ type: "error" })],
      ["getEventCalendar limited", (api) => api.getEventCalendar({ limit: 2 })],
      [
        "getEventCalendar scoped, filtered and limited",
        (api) => api.getEventCalendar({ projectId: filmId, type: "error", limit: 1 }),
      ],
      ["getRetryStats", (api) => api.getRetryStats()],
      ["getRetryStats scoped", (api) => api.getRetryStats({ projectId: filmId })],
      ["getRetryFeed", (api) => api.getRetryFeed()],
      ["getRetryFeed scoped", (api) => api.getRetryFeed({ projectId: filmId })],
      ["getRetryFeed limited", (api) => api.getRetryFeed({ limit: 2 })],
      [
        "getRetryFeed scoped and limited",
        (api) => api.getRetryFeed({ projectId: filmId, limit: 1 }),
      ],
      ["getRetryCalendar", (api) => api.getRetryCalendar()],
      ["getRetryCalendar scoped", (api) => api.getRetryCalendar({ projectId: filmId })],
      ["getRetryCalendar limited", (api) => api.getRetryCalendar({ limit: 2 })],
      [
        "getRetryCalendar scoped and limited",
        (api) => api.getRetryCalendar({ projectId: filmId, limit: 1 }),
      ],
      ["getRetryDomainOverview", (api) => api.getRetryDomainOverview()],
      [
        "getRetryDomainOverview scoped",
        (api) => api.getRetryDomainOverview({ projectId: filmId }),
      ],
      [
        "getRetryDomainOverview limited",
        (api) => api.getRetryDomainOverview({ recentLimit: 1 }),
      ],
      [
        "getRetryDomainOverview scoped and limited",
        (api) => api.getRetryDomainOverview({ projectId: filmId, recentLimit: 2 }),
      ],
      ["getRetryOverview", (api) => api.getRetryOverview(retryOverviewJobId)],
      [
        "getRetryOverview limited",
        (api) => api.getRetryOverview(retryOverviewJobId, { recentLimit: 1 }),
      ],
      [
        "getRetryOverview missing",
        (api) => api.getRetryOverview("00000000-0000-4000-8000-000000000000"),
      ],
      ["getVersionStats", (api) => api.getVersionStats()],
      ["getVersionStats scoped", (api) => api.getVersionStats({ projectId: filmId })],
      ["getVersionFeed", (api) => api.getVersionFeed()],
      ["getVersionFeed scoped", (api) => api.getVersionFeed({ projectId: filmId })],
      ["getVersionFeed limited", (api) => api.getVersionFeed({ limit: 2 })],
      [
        "getVersionFeed scoped and limited",
        (api) => api.getVersionFeed({ projectId: filmId, limit: 1 }),
      ],
      ["getVersionCalendar", (api) => api.getVersionCalendar()],
      ["getVersionCalendar scoped", (api) => api.getVersionCalendar({ projectId: filmId })],
      ["getVersionCalendar limited", (api) => api.getVersionCalendar({ limit: 2 })],
      ["getVersionDomainOverview", (api) => api.getVersionDomainOverview()],
      [
        "getVersionDomainOverview scoped",
        (api) => api.getVersionDomainOverview({ projectId: filmId }),
      ],
      [
        "getVersionDomainOverview limited",
        (api) => api.getVersionDomainOverview({ recentLimit: 1 }),
      ],
      [
        "getVersionDomainOverview scoped and limited",
        (api) => api.getVersionDomainOverview({ projectId: filmId, recentLimit: 2 }),
      ],
      ["getPublishCalendar", (api) => api.getPublishCalendar()],
      ["getPublishCalendar scoped", (api) => api.getPublishCalendar({ projectId: filmId })],
      ["getPublishCalendar limited", (api) => api.getPublishCalendar({ limit: 2 })],
      ["getVersionOverview", (api) => api.getVersionOverview(versionOverviewAssetId, 1)],
      [
        "getVersionOverview limited",
        (api) => api.getVersionOverview(versionOverviewAssetId, 1, { recentLimit: 1 }),
      ],
      [
        "getVersionOverview missing",
        (api) => api.getVersionOverview("00000000-0000-4000-8000-000000000000", 1),
      ],
      ["getPublishStats", (api) => api.getPublishStats()],
      ["getPublishStats scoped", (api) => api.getPublishStats({ projectId: filmId })],
      ["getPublishDomainOverview", (api) => api.getPublishDomainOverview()],
      [
        "getPublishDomainOverview scoped",
        (api) => api.getPublishDomainOverview({ projectId: filmId }),
      ],
      ["getPublishDomainOverview limited", (api) => api.getPublishDomainOverview({ recentLimit: 1 })],
      [
        "getPublishDomainOverview scoped and limited",
        (api) => api.getPublishDomainOverview({ projectId: filmId, recentLimit: 2 }),
      ],
      ["getPublishFeed", (api) => api.getPublishFeed()],
      ["getPublishFeed scoped", (api) => api.getPublishFeed({ projectId: filmId })],
      ["getPublishFeed limited", (api) => api.getPublishFeed({ limit: 3 })],
      [
        "getPublishFeed scoped and limited",
        (api) => api.getPublishFeed({ projectId: filmId, limit: 2 }),
      ],
      ["getPublishOverview", (api) => api.getPublishOverview(publishOverviewAssetId)],
      [
        "getPublishOverview limited",
        (api) => api.getPublishOverview(publishOverviewAssetId, { recentLimit: 1 }),
      ],
      [
        "getPublishOverview missing",
        (api) => api.getPublishOverview("00000000-0000-4000-8000-000000000000"),
      ],
      ["getTags", (api) => api.getTags()],
      ["getTags scoped", (api) => api.getTags({ projectId: filmId })],
      ["getTags filtered", (api) => api.getTags({ projectId: filmId, prefix: "lora", limit: 3 })],
      ["getTagCalendar", (api) => api.getTagCalendar()],
      ["getTagCalendar scoped", (api) => api.getTagCalendar({ projectId: filmId })],
      ["getTagCalendar limited", (api) => api.getTagCalendar({ limit: 1 })],
      ["getTagCalendar scoped and limited", (api) => api.getTagCalendar({ projectId: filmId, limit: 2 })],
      ["getTagFeed", (api) => api.getTagFeed()],
      ["getTagFeed scoped", (api) => api.getTagFeed({ projectId: filmId })],
      ["getTagFeed limited", (api) => api.getTagFeed({ limit: 2 })],
      ["getTagFeed scoped and limited", (api) => api.getTagFeed({ projectId: filmId, limit: 1 })],
      ["getMessageCalendar", (api) => api.getMessageCalendar()],
      ["getMessageCalendar scoped", (api) => api.getMessageCalendar({ projectId: filmId })],
      ["getMessageCalendar by conversation", (api) => api.getMessageCalendar({ conversationId })],
      ["getMessageCalendar by role", (api) => api.getMessageCalendar({ role: "assistant" })],
      ["getMessageCalendar limited", (api) => api.getMessageCalendar({ limit: 2 })],
      ["getMessageFeed", (api) => api.getMessageFeed()],
      ["getMessageFeed scoped", (api) => api.getMessageFeed({ projectId: filmId })],
      ["getMessageFeed by conversation", (api) => api.getMessageFeed({ conversationId })],
      ["getMessageFeed by role", (api) => api.getMessageFeed({ role: "assistant" })],
      ["getMessageFeed limited", (api) => api.getMessageFeed({ limit: 2 })],
      ["getMessageStats", (api) => api.getMessageStats()],
      ["getMessageStats scoped", (api) => api.getMessageStats({ projectId: filmId })],
      ["getMessageStats by conversation", (api) => api.getMessageStats({ conversationId })],
      ["getMessageStats by role", (api) => api.getMessageStats({ role: "assistant" })],
      ["getMessageStats by status", (api) => api.getMessageStats({ status: "complete" })],
      ["getMessageDomainOverview", (api) => api.getMessageDomainOverview()],
      [
        "getMessageDomainOverview by conversation",
        (api) => api.getMessageDomainOverview({ conversationId }),
      ],
      [
        "getMessageDomainOverview scoped",
        (api) => api.getMessageDomainOverview({ projectId: filmId }),
      ],
      [
        "getMessageDomainOverview limited",
        (api) => api.getMessageDomainOverview({ recentLimit: 2 }),
      ],
      ["getTagStats", (api) => api.getTagStats()],
      ["getTagStats scoped", (api) => api.getTagStats({ projectId: filmId })],
      ["getTagDomainOverview", (api) => api.getTagDomainOverview()],
      [
        "getTagDomainOverview scoped",
        (api) => api.getTagDomainOverview({ projectId: filmId }),
      ],
      [
        "getTagDomainOverview limited",
        (api) => api.getTagDomainOverview({ recentLimit: 1 }),
      ],
      [
        "getTagDomainOverview scoped and limited",
        (api) => api.getTagDomainOverview({ projectId: filmId, recentLimit: 2 }),
      ],
      ["getTagOverview", (api) => api.getTagOverview(tagOverviewTag)],
      ["getTagOverview scoped", (api) => api.getTagOverview(tagOverviewTag, { projectId: filmId })],
      ["getTagOverview limited", (api) => api.getTagOverview(tagOverviewTag, { recentLimit: 1 })],
      ["getTagOverview missing", (api) => api.getTagOverview("no-such-tag-seed")],
      ["getAssetImpact", (api) => api.getAssetImpact(impactRootId)],
      ["getAssetImpact limited", (api) => api.getAssetImpact(impactRootId, { maxDepth: 2 })],
    ];

    for (const [name, run] of cases) {
      const [mockValue, liveValue] = await Promise.all([run(mockApiClient), run(live)]);
      expect(liveValue, `${name} differs between mock and live`).toEqual(mockValue);
    }
    // Each mock call carries 300ms simulated latency; the parity surface grows
    // with every newly wired transport (project- and conversation-domain overview
    // each added 4 more cases here), so keep the cap comfortably above the
    // sequential mock latency.
  }, 240_000);

  it("returns identical empty/not-found shapes for both transports", async () => {
    expect(await live.listAssetsByProject(emptyId)).toEqual(
      await mockApiClient.listAssetsByProject(emptyId),
    );
    expect(await live.listJobsByProject(emptyId)).toEqual(
      await mockApiClient.listJobsByProject(emptyId),
    );
    // An empty (but valid) project scope yields the same zero-filled snapshot.
    expect(await live.getJobStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getJobStats({ projectId: emptyId }),
    );
    expect(await live.getJobDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getJobDomainOverview({ projectId: emptyId }),
    );
    // An unknown-but-valid org yields the same zero-filled project snapshot.
    expect(
      await live.getProjectDomainOverview({ orgId: "00000000-0000-4000-8000-000000000000" }),
    ).toEqual(
      await mockApiClient.getProjectDomainOverview({
        orgId: "00000000-0000-4000-8000-000000000000",
      }),
    );
    expect(await live.getJobQueue({ projectId: emptyId })).toEqual(
      await mockApiClient.getJobQueue({ projectId: emptyId }),
    );
    expect(await live.getAssetStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getAssetStats({ projectId: emptyId }),
    );
    expect(await live.getAssetFeed({ projectId: emptyId })).toEqual(
      await mockApiClient.getAssetFeed({ projectId: emptyId }),
    );
    expect(await live.getAssetDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getAssetDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getAssetCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getAssetCalendar({ projectId: emptyId }),
    );
    expect(await live.getConversationStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getConversationStats({ projectId: emptyId }),
    );
    expect(await live.getConversationDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getConversationDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getPipelineStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getPipelineStats({ projectId: emptyId }),
    );
    expect(await live.getPipelineCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getPipelineCalendar({ projectId: emptyId }),
    );
    expect(await live.getPipelineFeed({ projectId: emptyId })).toEqual(
      await mockApiClient.getPipelineFeed({ projectId: emptyId }),
    );
    expect(await live.getPipelineOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getPipelineOverview({ projectId: emptyId }),
    );
    expect(await live.getLineageStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getLineageStats({ projectId: emptyId }),
    );
    expect(await live.getLineageFeed({ projectId: emptyId })).toEqual(
      await mockApiClient.getLineageFeed({ projectId: emptyId }),
    );
    expect(await live.getLineageDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getLineageDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getLineageCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getLineageCalendar({ projectId: emptyId }),
    );
    expect(await live.getCollaborationStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getCollaborationStats({ projectId: emptyId }),
    );
    expect(await live.getCollaborationFeed({ projectId: emptyId })).toEqual(
      await mockApiClient.getCollaborationFeed({ projectId: emptyId }),
    );
    expect(await live.getCollaborationDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getCollaborationDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getCollaborationCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getCollaborationCalendar({ projectId: emptyId }),
    );
    expect(await live.getOrchestrationStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getOrchestrationStats({ projectId: emptyId }),
    );
    expect(await live.getOrchestrationFeed({ projectId: emptyId })).toEqual(
      await mockApiClient.getOrchestrationFeed({ projectId: emptyId }),
    );
    expect(await live.getOrchestrationOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getOrchestrationOverview({ projectId: emptyId }),
    );
    expect(await live.listConversations(emptyId)).toEqual(
      await mockApiClient.listConversations(emptyId),
    );
    expect(await live.getConversationFeed({ projectId: noConversationsId })).toEqual(
      await mockApiClient.getConversationFeed({ projectId: noConversationsId }),
    );
    expect(await live.getCommentFeed({ projectId: emptyId })).toEqual(
      await mockApiClient.getCommentFeed({ projectId: emptyId }),
    );
    expect(await live.getCommentCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getCommentCalendar({ projectId: emptyId }),
    );
    expect(await live.getCommentStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getCommentStats({ projectId: emptyId }),
    );
    expect(await live.getCommentDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getCommentDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getActivity({ projectId: emptyId })).toEqual(
      await mockApiClient.getActivity({ projectId: emptyId }),
    );
    expect(await live.getActivityCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getActivityCalendar({ projectId: emptyId }),
    );
    expect(await live.getJobCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getJobCalendar({ projectId: emptyId }),
    );
    expect(await live.getActivityStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getActivityStats({ projectId: emptyId }),
    );
    expect(await live.getActivityDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getActivityDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getTimeline({ projectId: emptyId })).toEqual(
      await mockApiClient.getTimeline({ projectId: emptyId }),
    );
    expect(await live.getTimelineStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getTimelineStats({ projectId: emptyId }),
    );
    expect(await live.getTimelineDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getTimelineDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getTimelineCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getTimelineCalendar({ projectId: emptyId }),
    );
    expect(await live.getSearchFeed({ projectId: emptyId })).toEqual(
      await mockApiClient.getSearchFeed({ projectId: emptyId }),
    );
    expect(await live.getSearchCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getSearchCalendar({ projectId: emptyId }),
    );
    expect(await live.getSearchStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getSearchStats({ projectId: emptyId }),
    );
    expect(await live.getSearchDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getSearchDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getUploadStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getUploadStats({ projectId: emptyId }),
    );
    expect(await live.getUploadFeed({ projectId: emptyId })).toEqual(
      await mockApiClient.getUploadFeed({ projectId: emptyId }),
    );
    expect(await live.getUploadDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getUploadDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getTagDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getTagDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getEventDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getEventDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getEventStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getEventStats({ projectId: emptyId }),
    );
    expect(await live.getEventFeed({ projectId: emptyId })).toEqual(
      await mockApiClient.getEventFeed({ projectId: emptyId }),
    );
    expect(await live.getRetryStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getRetryStats({ projectId: emptyId }),
    );
    expect(await live.getRetryDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getRetryDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getRetryFeed({ projectId: emptyId })).toEqual(
      await mockApiClient.getRetryFeed({ projectId: emptyId }),
    );
    expect(await live.getRetryCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getRetryCalendar({ projectId: emptyId }),
    );
    expect(await live.getVersionStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getVersionStats({ projectId: emptyId }),
    );
    expect(await live.getVersionFeed({ projectId: emptyId })).toEqual(
      await mockApiClient.getVersionFeed({ projectId: emptyId }),
    );
    expect(await live.getVersionCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getVersionCalendar({ projectId: emptyId }),
    );
    expect(await live.getVersionDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getVersionDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getPublishCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getPublishCalendar({ projectId: emptyId }),
    );
    expect(await live.getPublishStats({ projectId: emptyId })).toEqual(
      await mockApiClient.getPublishStats({ projectId: emptyId }),
    );
    expect(await live.getPublishDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getPublishDomainOverview({ projectId: emptyId }),
    );
    expect(await live.getPublishFeed({ projectId: emptyId })).toEqual(
      await mockApiClient.getPublishFeed({ projectId: emptyId }),
    );
    // Both transports 404 identically for an unknown project scope.
    const missingId = "00000000-0000-4000-8000-000000000000";
    const [mock404, live404] = await Promise.all([
      mockApiClient.getActivity({ projectId: missingId }).catch((cause) => cause),
      live.getActivity({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mock404).toMatchObject({ status: 404, code: "not_found" });
    expect(live404).toMatchObject({ status: 404, code: "not_found" });
    const [mockActivityCalendar404, liveActivityCalendar404] = await Promise.all([
      mockApiClient.getActivityCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getActivityCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockActivityCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveActivityCalendar404).toMatchObject({ status: 404, code: "not_found" });
    const [mockJobCalendar404, liveJobCalendar404] = await Promise.all([
      mockApiClient.getJobCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getJobCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockJobCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveJobCalendar404).toMatchObject({ status: 404, code: "not_found" });
    const [mockTimeline404, liveTimeline404] = await Promise.all([
      mockApiClient.getTimeline({ projectId: missingId }).catch((cause) => cause),
      live.getTimeline({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockTimeline404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveTimeline404).toMatchObject({ status: 404, code: "not_found" });
    const [mockTimelineStats404, liveTimelineStats404] = await Promise.all([
      mockApiClient.getTimelineStats({ projectId: missingId }).catch((cause) => cause),
      live.getTimelineStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockTimelineStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveTimelineStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockTimelineCalendar404, liveTimelineCalendar404] = await Promise.all([
      mockApiClient.getTimelineCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getTimelineCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockTimelineCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveTimelineCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(await live.getProject("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(await mockApiClient.getProject("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(await live.getProjectAudit(emptyId)).toEqual(await mockApiClient.getProjectAudit(emptyId));
    expect(await live.getProjectAudit("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getProjectAudit("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The overview zero-fills an empty-but-valid project and resolves an unknown
    // project to undefined on both transports.
    expect(await live.getProjectOverview(emptyId)).toEqual(
      await mockApiClient.getProjectOverview(emptyId),
    );
    expect(await live.getProjectOverview("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getProjectOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The asset overview resolves an unknown asset to undefined on both
    // transports and returns a zero-filled snapshot for a seeded asset.
    expect(await live.getAssetOverview(impactRootId)).toEqual(
      await mockApiClient.getAssetOverview(impactRootId),
    );
    expect(await live.getAssetOverview("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getAssetOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The conversation overview resolves an unknown conversation to undefined
    // on both transports and returns a zero-filled snapshot for the empty seed.
    expect(await live.getConversationOverview(conversationId)).toEqual(
      await mockApiClient.getConversationOverview(conversationId),
    );
    expect(await live.getConversationOverview("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getConversationOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The message overview resolves an unknown conversation/message to undefined
    // on both transports; the page bound changes siblings but never the counts.
    expect(await live.getMessageOverview(conversationId, messageId)).toEqual(
      await mockApiClient.getMessageOverview(conversationId, messageId),
    );
    expect(await live.getMessageOverview(conversationId, messageId, { recentLimit: 2 })).toEqual(
      await mockApiClient.getMessageOverview(conversationId, messageId, { recentLimit: 2 }),
    );
    expect(await live.getMessageOverview("00000000-0000-4000-8000-000000000000", messageId)).toBeUndefined();
    expect(
      await mockApiClient.getMessageOverview("00000000-0000-4000-8000-000000000000", messageId),
    ).toBeUndefined();
    expect(await live.getMessageOverview(conversationId, "00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getMessageOverview(conversationId, "00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The job overview resolves an unknown job to undefined on both transports
    // and returns a derived snapshot (with event/retry counts) for a seeded job.
    expect(await live.getJobOverview(failedJobId)).toEqual(
      await mockApiClient.getJobOverview(failedJobId),
    );
    expect(await live.getJobOverview("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getJobOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The event overview resolves an unknown job or a sequence absent from it
    // to undefined on both transports; the page bound changes siblings, not counts.
    expect(await live.getEventOverview(eventOverviewJobId, eventOverviewSeq)).toEqual(
      await mockApiClient.getEventOverview(eventOverviewJobId, eventOverviewSeq),
    );
    expect(await live.getEventOverview(eventOverviewJobId, eventOverviewSeq, { recentLimit: 2 })).toEqual(
      await mockApiClient.getEventOverview(eventOverviewJobId, eventOverviewSeq, { recentLimit: 2 }),
    );
    expect(await live.getEventOverview("00000000-0000-4000-8000-000000000000", eventOverviewSeq)).toBeUndefined();
    expect(
      await mockApiClient.getEventOverview("00000000-0000-4000-8000-000000000000", eventOverviewSeq),
    ).toBeUndefined();
    expect(await live.getEventOverview(eventOverviewJobId, 999)).toBeUndefined();
    expect(await mockApiClient.getEventOverview(eventOverviewJobId, 999)).toBeUndefined();
    // The provider overview resolves an unknown provider to undefined on both
    // transports and returns a derived snapshot for a seeded provider.
    expect(await live.getProviderOverview("prov_local")).toEqual(
      await mockApiClient.getProviderOverview("prov_local"),
    );
    expect(await live.getProviderOverview("missing-provider")).toBeUndefined();
    expect(await mockApiClient.getProviderOverview("missing-provider")).toBeUndefined();
    // The capability overview resolves an unknown capability to undefined on both
    // transports and returns the same seed-derived snapshot for a known one.
    expect(await live.getCapabilityOverview("text-to-image")).toEqual(
      await mockApiClient.getCapabilityOverview("text-to-image"),
    );
    expect(await live.getCapabilityOverview("missing-capability")).toBeUndefined();
    expect(await mockApiClient.getCapabilityOverview("missing-capability")).toBeUndefined();
    // The operation overview resolves an unknown operation to undefined on both
    // transports and returns a derived snapshot for a seeded catalog operation.
    expect(await live.getOperationOverview("text-to-image")).toEqual(
      await mockApiClient.getOperationOverview("text-to-image"),
    );
    expect(await live.getOperationOverview("missing-operation")).toBeUndefined();
    expect(await mockApiClient.getOperationOverview("missing-operation")).toBeUndefined();
    // The chain overview resolves an unknown chain to undefined on both
    // transports and returns a derived snapshot for a seeded chain (bounded by
    // recent_limit, with counts never bounded).
    expect(await live.getChainOverview(chainId)).toEqual(
      await mockApiClient.getChainOverview(chainId),
    );
    expect(await live.getChainOverview(chainId, { recentLimit: 1 })).toEqual(
      await mockApiClient.getChainOverview(chainId, { recentLimit: 1 }),
    );
    expect(await live.getChainOverview("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getChainOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The plan overview resolves an unknown plan to undefined on both transports
    // and returns a derived snapshot for a seeded plan (bounded recent runs,
    // with counts and stage buckets never bounded).
    expect(await live.getPlanOverview(planId)).toEqual(
      await mockApiClient.getPlanOverview(planId),
    );
    expect(await live.getPlanOverview(planId, { recentLimit: 1 })).toEqual(
      await mockApiClient.getPlanOverview(planId, { recentLimit: 1 }),
    );
    expect(await live.getPlanOverview("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getPlanOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The run overview resolves an unknown run to undefined on both transports
    // and returns a derived snapshot for a seeded run (bounded recent jobs, with
    // counts and status buckets never bounded).
    expect(await live.getRunOverview(runId)).toEqual(
      await mockApiClient.getRunOverview(runId),
    );
    expect(await live.getRunOverview(runId, { recentLimit: 1 })).toEqual(
      await mockApiClient.getRunOverview(runId, { recentLimit: 1 }),
    );
    expect(await live.getRunOverview("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getRunOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The comment overview resolves an unknown comment to undefined on both
    // transports and returns an identity/count snapshot for a seeded comment.
    const seededCommentId = COMMENTS[0]?.id ?? "";
    expect(await live.getCommentOverview(seededCommentId)).toEqual(
      await mockApiClient.getCommentOverview(seededCommentId),
    );
    expect(await live.getCommentOverview(seededCommentId, { recentLimit: 1 })).toEqual(
      await mockApiClient.getCommentOverview(seededCommentId, { recentLimit: 1 }),
    );
    expect(
      await live.getCommentOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    expect(
      await mockApiClient.getCommentOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The publish overview returns an identity/count snapshot for a seeded
    // publication and resolves unknown/unpublished assets to undefined on both
    // transports (C278).
    expect(await live.getPublishOverview(publishOverviewAssetId)).toEqual(
      await mockApiClient.getPublishOverview(publishOverviewAssetId),
    );
    expect(await live.getPublishOverview(publishOverviewAssetId, { recentLimit: 1 })).toEqual(
      await mockApiClient.getPublishOverview(publishOverviewAssetId, { recentLimit: 1 }),
    );
    expect(
      await live.getPublishOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    expect(
      await mockApiClient.getPublishOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The tag overview returns identity/whole-scope counts and a newest-first
    // tagged-asset page for a seeded tag, and resolves unknown tags/projects to
    // undefined on both transports (C282).
    const seededTagOverview = await mockApiClient.getTagOverview(tagOverviewTag);
    expect(await live.getTagOverview(tagOverviewTag)).toEqual(seededTagOverview);
    expect(seededTagOverview).toMatchObject({
      tag: tagOverviewTag,
      project_id: null,
      project_name: null,
      counts: { tagged_assets: 4, tagged_projects: 2, scope_assets: expect.any(Number) },
    });
    expect(seededTagOverview?.recent_assets?.length).toBeGreaterThan(0);
    expect(await live.getTagOverview(tagOverviewTag, { recentLimit: 1 })).toEqual(
      await mockApiClient.getTagOverview(tagOverviewTag, { recentLimit: 1 }),
    );
    expect(await live.getTagOverview("no-such-tag-seed")).toBeUndefined();
    expect(await mockApiClient.getTagOverview("no-such-tag-seed")).toBeUndefined();
    // The tag calendar agrees across transports, including scoped/limited
    // variants and the 404 for an unknown project (C573).
    const seededTagCalendar = await mockApiClient.getTagCalendar();
    expect(await live.getTagCalendar()).toEqual(seededTagCalendar);
    expect(seededTagCalendar.total_tags).toBeGreaterThan(0);
    expect((seededTagCalendar.days ?? []).length).toBeGreaterThan(0);
    expect(await live.getTagCalendar({ projectId: filmId, limit: 1 })).toEqual(
      await mockApiClient.getTagCalendar({ projectId: filmId, limit: 1 }),
    );
    await expect(live.getTagCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(mockApiClient.getTagCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    // The tag feed agrees across transports, including scoped/limited variants
    // and the 404 for an unknown project (C325).
    const seededTagFeed = await mockApiClient.getTagFeed();
    expect(await live.getTagFeed()).toEqual(seededTagFeed);
    expect(seededTagFeed.total).toBeGreaterThan(0);
    expect(seededTagFeed.items?.length).toBeGreaterThan(0);
    expect(await live.getTagFeed({ projectId: filmId, limit: 1 })).toEqual(
      await mockApiClient.getTagFeed({ projectId: filmId, limit: 1 }),
    );
    await expect(live.getTagFeed({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(mockApiClient.getTagFeed({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    // The message calendar agrees across transports, including scoped/limited/
    // role variants and the feed's specific 404 codes for an unknown
    // conversation/project (C414).
    const seededMessageCalendar = await mockApiClient.getMessageCalendar();
    expect(await live.getMessageCalendar()).toEqual(seededMessageCalendar);
    expect(seededMessageCalendar.total).toBeGreaterThan(0);
    expect(seededMessageCalendar.total_messages).toBeGreaterThan(0);
    expect(
      seededMessageCalendar.by_role?.reduce((sum, bucket) => sum + bucket.count, 0),
    ).toBe(seededMessageCalendar.total_messages);
    expect(await live.getMessageCalendar({ conversationId, limit: 1 })).toEqual(
      await mockApiClient.getMessageCalendar({ conversationId, limit: 1 }),
    );
    expect(await live.getMessageCalendar({ projectId: filmId, role: "assistant" })).toEqual(
      await mockApiClient.getMessageCalendar({ projectId: filmId, role: "assistant" }),
    );
    await expect(live.getMessageCalendar({ conversationId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "conversation_not_found",
    });
    await expect(mockApiClient.getMessageCalendar({ conversationId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "conversation_not_found",
    });
    await expect(live.getMessageCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "project_not_found",
    });
    await expect(mockApiClient.getMessageCalendar({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "project_not_found",
    });
    // The message feed agrees across transports, including scoped/limited/role
    // variants and the specific 404 codes for an unknown conversation/project
    // (C329).
    const seededMessageFeed = await mockApiClient.getMessageFeed();
    expect(await live.getMessageFeed()).toEqual(seededMessageFeed);
    expect(seededMessageFeed.total).toBeGreaterThan(0);
    expect(seededMessageFeed.items?.length).toBeGreaterThan(0);
    expect(await live.getMessageFeed({ conversationId, limit: 1 })).toEqual(
      await mockApiClient.getMessageFeed({ conversationId, limit: 1 }),
    );
    expect(await live.getMessageFeed({ role: "assistant" })).toEqual(
      await mockApiClient.getMessageFeed({ role: "assistant" }),
    );
    await expect(live.getMessageFeed({ conversationId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "conversation_not_found",
    });
    await expect(mockApiClient.getMessageFeed({ conversationId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "conversation_not_found",
    });
    await expect(live.getMessageFeed({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "project_not_found",
    });
    await expect(mockApiClient.getMessageFeed({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "project_not_found",
    });
    // The message-stats snapshot agrees across transports, including scoped/
    // filtered variants and the specific 404 codes for an unknown conversation
    // or project (C333).
    const seededMessageStats = await mockApiClient.getMessageStats();
    expect(await live.getMessageStats()).toEqual(seededMessageStats);
    expect(seededMessageStats.total).toBeGreaterThan(0);
    expect(seededMessageStats.by_role?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      seededMessageStats.total,
    );
    expect(seededMessageStats.by_status?.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(
      seededMessageStats.total,
    );
    expect(await live.getMessageStats({ conversationId, status: "complete" })).toEqual(
      await mockApiClient.getMessageStats({ conversationId, status: "complete" }),
    );
    expect(await live.getMessageStats({ projectId: filmId, role: "assistant" })).toEqual(
      await mockApiClient.getMessageStats({ projectId: filmId, role: "assistant" }),
    );
    await expect(live.getMessageStats({ conversationId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "conversation_not_found",
    });
    await expect(mockApiClient.getMessageStats({ conversationId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "conversation_not_found",
    });
    await expect(live.getMessageStats({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "project_not_found",
    });
    await expect(mockApiClient.getMessageStats({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "project_not_found",
    });
    // The message-domain overview agrees across transports for the populated
    // scope and for an empty (unknown-but-valid) project scope; its whole-scope
    // signals never depend on the bounded recent page (C560).
    const seededMessageDomainOverview = await mockApiClient.getMessageDomainOverview();
    expect(await live.getMessageDomainOverview()).toEqual(seededMessageDomainOverview);
    expect(seededMessageDomainOverview.counts.total).toBeGreaterThan(0);
    expect(await live.getMessageDomainOverview({ projectId: emptyId })).toEqual(
      await mockApiClient.getMessageDomainOverview({ projectId: emptyId }),
    );
    expect(
      await live.getMessageDomainOverview({
        conversationId,
        projectId: filmId,
        role: "assistant",
      }),
    ).toEqual(
      await mockApiClient.getMessageDomainOverview({
        conversationId,
        projectId: filmId,
        role: "assistant",
      }),
    );
    // The membership-domain overview agrees across transports for the populated
    // scope and for an empty (unknown-but-valid) org; its whole-scope signals
    // never depend on the bounded recent page (C564).
    const seededMembershipDomainOverview = await mockApiClient.getMembershipDomainOverview();
    expect(await live.getMembershipDomainOverview()).toEqual(seededMembershipDomainOverview);
    expect(seededMembershipDomainOverview.counts.total_memberships).toBeGreaterThan(0);
    expect(await live.getMembershipDomainOverview({ orgId: missingId })).toEqual(
      await mockApiClient.getMembershipDomainOverview({ orgId: missingId }),
    );
    expect(
      await live.getMembershipDomainOverview({ orgId, role: "owner", recentLimit: 2 }),
    ).toEqual(
      await mockApiClient.getMembershipDomainOverview({ orgId, role: "owner", recentLimit: 2 }),
    );
    // The tag-stats snapshot agrees across transports, including its scoped
    // variant and the 404 for an unknown project (tag-stats follow-up).
    expect(await live.getTagStats()).toEqual(await mockApiClient.getTagStats());
    expect(await live.getTagStats({ projectId: filmId })).toEqual(
      await mockApiClient.getTagStats({ projectId: filmId }),
    );
    await expect(live.getTagStats({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    await expect(mockApiClient.getTagStats({ projectId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "not_found",
    });
    // The retry overview returns identity/whole-scope counts and a bounded
    // newest-first same-project sibling page for a seeded retried job, and
    // resolves unknown/unretriable jobs to undefined on both transports (C286).
    const seededRetryOverview = await mockApiClient.getRetryOverview(retryOverviewJobId);
    expect(seededRetryOverview).toBeDefined();
    expect(await live.getRetryOverview(retryOverviewJobId)).toEqual(seededRetryOverview);
    expect(seededRetryOverview).toMatchObject({
      job_id: retryOverviewJobId,
      counts: {
        project_retries: expect.any(Number),
        project_jobs: expect.any(Number),
        total_retries: expect.any(Number),
      },
    });
    expect(await live.getRetryOverview(retryOverviewJobId, { recentLimit: 1 })).toEqual(
      await mockApiClient.getRetryOverview(retryOverviewJobId, { recentLimit: 1 }),
    );
    expect(
      await live.getRetryOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    expect(
      await mockApiClient.getRetryOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The activity overview returns identity, a joined project name and a
    // project-scoped count block shared with `/activity/stats` for a seeded
    // event, and resolves a well-formed unknown id to undefined on both
    // transports (C290).
    const seededActivityOverview = await mockApiClient.getActivityOverview(activityOverviewEventId);
    expect(seededActivityOverview).toBeDefined();
    expect(await live.getActivityOverview(activityOverviewEventId)).toEqual(seededActivityOverview);
    expect(seededActivityOverview).toMatchObject({
      id: activityOverviewEventId,
      project_name: expect.any(String),
      counts: {
        total_events: expect.any(Number),
        total_participants: expect.any(Number),
        workspace_events: expect.any(Number),
        by_kind: expect.any(Array),
      },
    });
    expect(await live.getActivityOverview(activityOverviewEventId, { recentLimit: 1 })).toEqual(
      await mockApiClient.getActivityOverview(activityOverviewEventId, { recentLimit: 1 }),
    );
    expect(
      await live.getActivityOverview("asset-00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    expect(
      await mockApiClient.getActivityOverview("asset-00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The collaboration overview returns identity, a joined project name and a
    // project-scoped count block shared with `/collaboration/stats` for a seeded
    // signal, and resolves a well-formed unknown key to undefined on both
    // transports (C294).
    const seededCollaborationOverview = await mockApiClient.getCollaborationOverview(
      collaborationOverviewKey,
    );
    expect(seededCollaborationOverview).toBeDefined();
    expect(await live.getCollaborationOverview(collaborationOverviewKey)).toEqual(
      seededCollaborationOverview,
    );
    expect(seededCollaborationOverview).toMatchObject({
      signal: "presence",
      signal_id: expect.any(String),
      project_id: expect.any(String),
      project_name: expect.any(String),
      actor_id: expect.any(String),
      occurred_at: expect.any(String),
      counts: {
        project_signals: expect.any(Number),
        project_presence: expect.any(Number),
        project_comments: expect.any(Number),
        project_participants: expect.any(Number),
        workspace_signals: expect.any(Number),
        by_state: expect.any(Array),
      },
    });
    expect(
      await live.getCollaborationOverview(collaborationOverviewKey, { recentLimit: 1 }),
    ).toEqual(
      await mockApiClient.getCollaborationOverview(collaborationOverviewKey, { recentLimit: 1 }),
    );
    const missingCollaborationKey = buildCollaborationSignalKey(
      "presence",
      "0b5c1e2a-1000-4000-8000-000000000001",
      "00000000-0000-4000-8000-000000000000",
    );
    expect(await live.getCollaborationOverview(missingCollaborationKey)).toBeUndefined();
    expect(await mockApiClient.getCollaborationOverview(missingCollaborationKey)).toBeUndefined();
    // The lineage overview resolves an unknown relationship to undefined on
    // both transports and returns a canonical-set count snapshot for a seeded
    // relationship (C258).
    const seededRelationshipId = ASSET_RELATIONSHIPS[0]?.id ?? "";
    expect(await live.getLineageOverview(seededRelationshipId)).toEqual(
      await mockApiClient.getLineageOverview(seededRelationshipId),
    );
    expect(await live.getLineageOverview(seededRelationshipId, { recentLimit: 1 })).toEqual(
      await mockApiClient.getLineageOverview(seededRelationshipId, { recentLimit: 1 }),
    );
    expect(
      await live.getLineageOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    expect(
      await mockApiClient.getLineageOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The upload overview resolves an unknown ticket to undefined on both
    // transports and returns a byte/count snapshot for a seeded ticket.
    const seededUploadId = UPLOADS[0]?.upload_id ?? "";
    expect(await live.getUploadOverview(seededUploadId)).toEqual(
      await mockApiClient.getUploadOverview(seededUploadId),
    );
    expect(await live.getUploadOverview("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getUploadOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The version overview resolves an unknown asset/version to undefined on both
    // transports and returns a derived snapshot for a seeded asset version.
    expect(await live.getVersionOverview(versionOverviewAssetId, 1)).toEqual(
      await mockApiClient.getVersionOverview(versionOverviewAssetId, 1),
    );
    expect(await live.getVersionOverview(versionOverviewAssetId, 1, { recentLimit: 1 })).toEqual(
      await mockApiClient.getVersionOverview(versionOverviewAssetId, 1, { recentLimit: 1 }),
    );
    expect(await live.getVersionOverview("00000000-0000-4000-8000-000000000000", 1)).toBeUndefined();
    expect(
      await mockApiClient.getVersionOverview("00000000-0000-4000-8000-000000000000", 1),
    ).toBeUndefined();
    expect(await live.getVersionOverview(versionOverviewAssetId, 9999)).toBeUndefined();
    expect(await mockApiClient.getVersionOverview(versionOverviewAssetId, 9999)).toBeUndefined();
    // The extension overview resolves an unknown extension to undefined on both
    // transports and returns a derived snapshot for a seeded extension id.
    const seededExtensionId = computeExtensionId(EXTENSIONS[0]?.manifest.id ?? "");
    expect(await live.getExtensionOverview(seededExtensionId)).toEqual(
      await mockApiClient.getExtensionOverview(seededExtensionId),
    );
    expect(await live.getExtensionOverview("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getExtensionOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The organization overview resolves an unknown organization to undefined on
    // both transports and returns a derived snapshot for a seeded org id.
    expect(await live.getOrganizationOverview(orgId)).toEqual(
      await mockApiClient.getOrganizationOverview(orgId),
    );
    expect(await live.getOrganizationOverview("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getOrganizationOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The user overview resolves an unknown user to undefined on both transports
    // and returns an identical identity/membership/count snapshot for a seeded user (C262).
    expect(await live.getUserOverview(CURRENT_USER.id)).toEqual(
      await mockApiClient.getUserOverview(CURRENT_USER.id),
    );
    expect(await live.getUserOverview(CURRENT_USER.id, { recentLimit: 1 })).toEqual(
      await mockApiClient.getUserOverview(CURRENT_USER.id, { recentLimit: 1 }),
    );
    expect(await live.getUserOverview("00000000-0000-4000-8000-000000000000")).toBeUndefined();
    expect(
      await mockApiClient.getUserOverview("00000000-0000-4000-8000-000000000000"),
    ).toBeUndefined();
    // The membership overview resolves unknown org/user/membership to undefined
    // on both transports and returns an identical joined snapshot for a seeded
    // membership (C266).
    expect(await live.getMembershipOverview(orgId, CURRENT_USER.id)).toEqual(
      await mockApiClient.getMembershipOverview(orgId, CURRENT_USER.id),
    );
    expect(
      await live.getMembershipOverview(orgId, CURRENT_USER.id, { recentLimit: 1 }),
    ).toEqual(
      await mockApiClient.getMembershipOverview(orgId, CURRENT_USER.id, { recentLimit: 1 }),
    );
    expect(await live.getMembershipOverview(missingId, CURRENT_USER.id)).toBeUndefined();
    expect(
      await mockApiClient.getMembershipOverview(missingId, CURRENT_USER.id),
    ).toBeUndefined();
    expect(await live.getMembershipOverview(orgId, missingId)).toBeUndefined();
    expect(await mockApiClient.getMembershipOverview(orgId, missingId)).toBeUndefined();
    // An org/user that both exist but have no membership row also resolves to
    // undefined. The other seeded org has no membership for the current user.
    const otherOrgId = ORGANIZATIONS.find((org) => org.id !== orgId)?.id;
    if (otherOrgId) {
      expect(await live.getMembershipOverview(otherOrgId, CURRENT_USER.id)).toBeUndefined();
      expect(
        await mockApiClient.getMembershipOverview(otherOrgId, CURRENT_USER.id),
      ).toBeUndefined();
    }
    // Both resolve a job log for an unknown job to undefined and reject
    // malformed ids / out-of-range filters with the same 422 envelope.
    expect(await live.getJobLogs(missingId)).toBeUndefined();
    expect(await mockApiClient.getJobLogs(missingId)).toBeUndefined();
    const [mockLogs422, liveLogs422] = await Promise.all([
      mockApiClient.getJobLogs(failedJobId, { limit: 0 }).catch((cause) => cause),
      live.getJobLogs(failedJobId, { limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockLogs422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveLogs422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockLogId422, liveLogId422] = await Promise.all([
      mockApiClient.getJobLogs("not-a-uuid").catch((cause) => cause),
      live.getJobLogs("not-a-uuid").catch((cause) => cause),
    ]);
    expect(mockLogId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveLogId422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports resolve an unknown job's event frame to undefined and
    // reject a malformed job id / negative resume cursor with the same 422.
    expect(await live.getJobEventFrame(missingId)).toBeUndefined();
    expect(await mockApiClient.getJobEventFrame(missingId)).toBeUndefined();
    const [mockFrame422, liveFrame422] = await Promise.all([
      mockApiClient.getJobEventFrame(failedJobId, { since: -1 }).catch((cause) => cause),
      live.getJobEventFrame(failedJobId, { since: -1 }).catch((cause) => cause),
    ]);
    expect(mockFrame422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveFrame422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockFrameId422, liveFrameId422] = await Promise.all([
      mockApiClient.getJobEventFrame("not-a-uuid").catch((cause) => cause),
      live.getJobEventFrame("not-a-uuid").catch((cause) => cause),
    ]);
    expect(mockFrameId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveFrameId422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown dispatch-queue project
    // scope and reject a malformed id / out-of-range limit with the same 422.
    const [mockQueue404, liveQueue404] = await Promise.all([
      mockApiClient.getJobQueue({ projectId: missingId }).catch((cause) => cause),
      live.getJobQueue({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockQueue404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveQueue404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 201 }]) {
      const [mockQueue422, liveQueue422] = await Promise.all([
        mockApiClient.getJobQueue(bad).catch((cause) => cause),
        live.getJobQueue(bad).catch((cause) => cause),
      ]);
      expect(mockQueue422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveQueue422).toMatchObject({ status: 422, code: "validation_error" });
    }
    expect(await live.search("zzzz-no-such-thing")).toEqual(
      await mockApiClient.search("zzzz-no-such-thing"),
    );
    // Autocomplete shares the full-search ranking but has its own limit bound
    // (1..50) and a kind filter; both transports agree on empty and 422 cases.
    expect(await live.searchSuggest("zzzz-no-such-thing")).toEqual(
      await mockApiClient.searchSuggest("zzzz-no-such-thing"),
    );
    for (const bad of [
      { query: "", options: undefined },
      { query: "moon", options: { kind: "mystery" as never } },
      { query: "moon", options: { limit: 0 } },
      { query: "moon", options: { limit: 51 } },
    ]) {
      const [mockSuggest422, liveSuggest422] = await Promise.all([
        mockApiClient.searchSuggest(bad.query, bad.options).catch((cause) => cause),
        live.searchSuggest(bad.query, bad.options).catch((cause) => cause),
      ]);
      expect(mockSuggest422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveSuggest422).toMatchObject({ status: 422, code: "validation_error" });
    }
    // Both transports reject the same out-of-range dashboard limit identically.
    const [mockErr, liveErr] = await Promise.all([
      mockApiClient.getDashboard({ recentLimit: 0 }).catch((cause) => cause),
      live.getDashboard({ recentLimit: 0 }).catch((cause) => cause),
    ]);
    expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject the same out-of-range activity limit identically.
    const [mockActivityErr, liveActivityErr] = await Promise.all([
      mockApiClient.getActivity({ limit: 0 }).catch((cause) => cause),
      live.getActivity({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockActivityErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveActivityErr).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject the same out-of-range timeline limit / bad kind
    // identically.
    const [mockTimelineErr, liveTimelineErr] = await Promise.all([
      mockApiClient.getTimeline({ limit: 0 }).catch((cause) => cause),
      live.getTimeline({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockTimelineErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveTimelineErr).toMatchObject({ status: 422, code: "validation_error" });
    const [mockTimelineKindErr, liveTimelineKindErr] = await Promise.all([
      mockApiClient.getTimeline({ kind: "bogus" as never }).catch((cause) => cause),
      live.getTimeline({ kind: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockTimelineKindErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveTimelineKindErr).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown activity-stats project
    // scope and reject a malformed project id with the same 422 envelope.
    const [mockActivityStats404, liveActivityStats404] = await Promise.all([
      mockApiClient.getActivityStats({ projectId: missingId }).catch((cause) => cause),
      live.getActivityStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockActivityStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveActivityStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockActivityStats422, liveActivityStats422] = await Promise.all([
      mockApiClient.getActivityStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getActivityStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockActivityStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveActivityStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject a malformed timeline-stats project scope with the
    // same 422 envelope.
    const [mockTimelineStats422, liveTimelineStats422] = await Promise.all([
      mockApiClient.getTimelineStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getTimelineStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockTimelineStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveTimelineStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject a malformed timeline-calendar project scope and an
    // out-of-range day limit with the same 422 envelope.
    const [mockTimelineCalendar422, liveTimelineCalendar422] = await Promise.all([
      mockApiClient.getTimelineCalendar({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getTimelineCalendar({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockTimelineCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveTimelineCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockCalendarLimit422, liveCalendarLimit422] = await Promise.all([
      mockApiClient.getTimelineCalendar({ limit: 366 }).catch((cause) => cause),
      live.getTimelineCalendar({ limit: 366 }).catch((cause) => cause),
    ]);
    expect(mockCalendarLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveCalendarLimit422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject a malformed activity-calendar project scope and an
    // out-of-range day limit with the same 422 envelope.
    const [mockActivityCalendar422, liveActivityCalendar422] = await Promise.all([
      mockApiClient.getActivityCalendar({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getActivityCalendar({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockActivityCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveActivityCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockActivityCalendarLimit422, liveActivityCalendarLimit422] = await Promise.all([
      mockApiClient.getActivityCalendar({ limit: 366 }).catch((cause) => cause),
      live.getActivityCalendar({ limit: 366 }).catch((cause) => cause),
    ]);
    expect(mockActivityCalendarLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveActivityCalendarLimit422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject a malformed job-calendar project scope/status and
    // an out-of-range day limit with the same 422 envelope.
    for (const options of [
      { projectId: "not-a-uuid" },
      { status: "unknown" as never },
      { limit: 0 },
      { limit: 366 },
    ]) {
      const mockError = await mockApiClient.getJobCalendar(options).catch((cause) => cause);
      const liveError = await live.getJobCalendar(options).catch((cause) => cause);
      expect(mockError).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveError).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown search-feed project scope
    // and reject a malformed id, invalid kind and page bound with the same 422
    // envelope.
    const [mockSearchFeed404, liveSearchFeed404] = await Promise.all([
      mockApiClient.getSearchFeed({ projectId: missingId }).catch((cause) => cause),
      live.getSearchFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockSearchFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveSearchFeed404).toMatchObject({ status: 404, code: "not_found" });
    const [mockSearchFeed422, liveSearchFeed422] = await Promise.all([
      mockApiClient.getSearchFeed({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getSearchFeed({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockSearchFeed422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveSearchFeed422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockSearchFeedKind422, liveSearchFeedKind422] = await Promise.all([
      mockApiClient.getSearchFeed({ kind: "mystery" as never }).catch((cause) => cause),
      live.getSearchFeed({ kind: "mystery" as never }).catch((cause) => cause),
    ]);
    expect(mockSearchFeedKind422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveSearchFeedKind422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown search-calendar project
    // scope and reject an invalid kind, page bound and project id with the same
    // 422 envelope.
    const [mockSearchCal404, liveSearchCal404] = await Promise.all([
      mockApiClient.getSearchCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getSearchCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockSearchCal404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveSearchCal404).toMatchObject({ status: 404, code: "not_found" });
    const [mockSearchCal422, liveSearchCal422] = await Promise.all([
      mockApiClient.getSearchCalendar({ limit: 0 }).catch((cause) => cause),
      live.getSearchCalendar({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockSearchCal422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveSearchCal422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockSearchCalKind422, liveSearchCalKind422] = await Promise.all([
      mockApiClient.getSearchCalendar({ kind: "mystery" as never }).catch((cause) => cause),
      live.getSearchCalendar({ kind: "mystery" as never }).catch((cause) => cause),
    ]);
    expect(mockSearchCalKind422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveSearchCalKind422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports normalize an unknown search document to undefined and
    // reject an invalid kind, malformed id and out-of-range page with the same
    // 422 envelope.
    await expect(mockApiClient.getSearchOverview("asset", missingId)).resolves.toBeUndefined();
    await expect(live.getSearchOverview("asset", missingId)).resolves.toBeUndefined();
    const [mockSearchOverviewKind422, liveSearchOverviewKind422] = await Promise.all([
      mockApiClient.getSearchOverview("mystery" as never, filmId).catch((cause) => cause),
      live.getSearchOverview("mystery" as never, filmId).catch((cause) => cause),
    ]);
    expect(mockSearchOverviewKind422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveSearchOverviewKind422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockSearchOverviewId422, liveSearchOverviewId422] = await Promise.all([
      mockApiClient.getSearchOverview("asset", "not-a-uuid").catch((cause) => cause),
      live.getSearchOverview("asset", "not-a-uuid").catch((cause) => cause),
    ]);
    expect(mockSearchOverviewId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveSearchOverviewId422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockSearchOverviewLimit422, liveSearchOverviewLimit422] = await Promise.all([
      mockApiClient.getSearchOverview("project", filmId, { recentLimit: 0 }).catch((cause) => cause),
      live.getSearchOverview("project", filmId, { recentLimit: 0 }).catch((cause) => cause),
    ]);
    expect(mockSearchOverviewLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveSearchOverviewLimit422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown search-stats project scope
    // and reject a malformed project id with the same 422 envelope.
    const [mockSearchStats404, liveSearchStats404] = await Promise.all([
      mockApiClient.getSearchStats({ projectId: missingId }).catch((cause) => cause),
      live.getSearchStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockSearchStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveSearchStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockSearchStats422, liveSearchStats422] = await Promise.all([
      mockApiClient.getSearchStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getSearchStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockSearchStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveSearchStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown search-domain-overview
    // project scope and reject a malformed id / out-of-range recent limit with
    // the same 422 envelope (C555).
    const [mockSearchDomainOverview404, liveSearchDomainOverview404] = await Promise.all([
      mockApiClient.getSearchDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getSearchDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockSearchDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveSearchDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getSearchDomainOverview(bad).catch((cause) => cause),
        live.getSearchDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown upload-stats project scope
    // and reject a malformed project id with the same 422 envelope.
    const [mockUploadStats404, liveUploadStats404] = await Promise.all([
      mockApiClient.getUploadStats({ projectId: missingId }).catch((cause) => cause),
      live.getUploadStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockUploadStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveUploadStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockUploadStats422, liveUploadStats422] = await Promise.all([
      mockApiClient.getUploadStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getUploadStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockUploadStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveUploadStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown upload-feed project scope
    // and reject a malformed id / out-of-range limit with the same 422 envelope.
    const [mockUploadFeed404, liveUploadFeed404] = await Promise.all([
      mockApiClient.getUploadFeed({ projectId: missingId }).catch((cause) => cause),
      live.getUploadFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockUploadFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveUploadFeed404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 201 }]) {
      const [mockUploadFeed422, liveUploadFeed422] = await Promise.all([
        mockApiClient.getUploadFeed(bad).catch((cause) => cause),
        live.getUploadFeed(bad).catch((cause) => cause),
      ]);
      expect(mockUploadFeed422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveUploadFeed422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown upload-domain-overview
    // project scope and reject a malformed id / out-of-range recent limit with
    // the same 422 envelope (C504).
    const [mockUploadDomainOverview404, liveUploadDomainOverview404] = await Promise.all([
      mockApiClient.getUploadDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getUploadDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockUploadDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveUploadDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockUploadDomainOverview422, liveUploadDomainOverview422] = await Promise.all([
        mockApiClient.getUploadDomainOverview(bad).catch((cause) => cause),
        live.getUploadDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockUploadDomainOverview422).toMatchObject({
        status: 422,
        code: "validation_error",
      });
      expect(liveUploadDomainOverview422).toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }

    // Both transports 404 identically for an unknown conversation-feed project
    // scope and reject a malformed id / out-of-range limit with the same 422.
    const [mockConversationFeed404, liveConversationFeed404] = await Promise.all([
      mockApiClient.getConversationFeed({ projectId: missingId }).catch((cause) => cause),
      live.getConversationFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockConversationFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveConversationFeed404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 201 }]) {
      const [mockConversationFeed422, liveConversationFeed422] = await Promise.all([
        mockApiClient.getConversationFeed(bad).catch((cause) => cause),
        live.getConversationFeed(bad).catch((cause) => cause),
      ]);
      expect(mockConversationFeed422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveConversationFeed422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown conversation-calendar project
    // scope and reject a malformed id / out-of-range limit with the same 422.
    const [mockConversationCalendar404, liveConversationCalendar404] = await Promise.all([
      mockApiClient.getConversationCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getConversationCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockConversationCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveConversationCalendar404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 366 }]) {
      const [mockCalendar422, liveCalendar422] = await Promise.all([
        mockApiClient.getConversationCalendar(bad).catch((cause) => cause),
        live.getConversationCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockCalendar422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown comment-feed project scope
    // and reject a malformed id / out-of-range limit with the same 422 envelope.
    const [mockCommentFeed404, liveCommentFeed404] = await Promise.all([
      mockApiClient.getCommentFeed({ projectId: missingId }).catch((cause) => cause),
      live.getCommentFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockCommentFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveCommentFeed404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 201 }]) {
      const [mockCommentFeed422, liveCommentFeed422] = await Promise.all([
        mockApiClient.getCommentFeed(bad).catch((cause) => cause),
        live.getCommentFeed(bad).catch((cause) => cause),
      ]);
      expect(mockCommentFeed422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveCommentFeed422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown comment-calendar project
    // scope and reject a malformed id / out-of-range limit with the same 422
    // envelope (C402).
    const [mockCommentCalendar404, liveCommentCalendar404] = await Promise.all([
      mockApiClient.getCommentCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getCommentCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockCommentCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveCommentCalendar404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 366 }]) {
      const [mockCommentCalendar422, liveCommentCalendar422] = await Promise.all([
        mockApiClient.getCommentCalendar(bad).catch((cause) => cause),
        live.getCommentCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockCommentCalendar422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveCommentCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown comment-stats project
    // scope and reject a malformed project id with the same 422 envelope.
    const [mockCommentStats404, liveCommentStats404] = await Promise.all([
      mockApiClient.getCommentStats({ projectId: missingId }).catch((cause) => cause),
      live.getCommentStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockCommentStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveCommentStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockCommentStats422, liveCommentStats422] = await Promise.all([
      mockApiClient.getCommentStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getCommentStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockCommentStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveCommentStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown comment-domain-overview
    // project scope and reject a malformed id / out-of-range recent limit with
    // the same 422 envelope (C500).
    const [mockCommentDomainOverview404, liveCommentDomainOverview404] = await Promise.all([
      mockApiClient.getCommentDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getCommentDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockCommentDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveCommentDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockCommentDomainOverview422, liveCommentDomainOverview422] = await Promise.all([
        mockApiClient.getCommentDomainOverview(bad).catch((cause) => cause),
        live.getCommentDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockCommentDomainOverview422).toMatchObject({
        status: 422,
        code: "validation_error",
      });
      expect(liveCommentDomainOverview422).toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }

    // Both transports 404 identically for an unknown event-domain-overview project
    // scope and reject a malformed project id / out-of-range recent limit with the
    // same 422 envelope (C534). Only the recent page is bounded.
    const [mockEventDomain404, liveEventDomain404] = await Promise.all([
      mockApiClient.getEventDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getEventDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockEventDomain404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveEventDomain404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockEventDomain422, liveEventDomain422] = await Promise.all([
        mockApiClient.getEventDomainOverview(bad).catch((cause) => cause),
        live.getEventDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockEventDomain422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveEventDomain422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown event-stats project scope
    // and reject a malformed project id with the same 422 envelope.
    const [mockEventStats404, liveEventStats404] = await Promise.all([
      mockApiClient.getEventStats({ projectId: missingId }).catch((cause) => cause),
      live.getEventStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockEventStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveEventStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockEventStats422, liveEventStats422] = await Promise.all([
      mockApiClient.getEventStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getEventStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockEventStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveEventStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown event-feed project scope
    // and reject a malformed project id / unknown type / invalid limit with the
    // same 422 envelope.
    const [mockEventFeed404, liveEventFeed404] = await Promise.all([
      mockApiClient.getEventFeed({ projectId: missingId }).catch((cause) => cause),
      live.getEventFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockEventFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveEventFeed404).toMatchObject({ status: 404, code: "not_found" });
    const badEventFeedOptions = [
      { projectId: "not-a-uuid" },
      { type: "bogus" as never },
      { limit: 0 },
    ];
    for (const bad of badEventFeedOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getEventFeed(bad).catch((cause) => cause),
        live.getEventFeed(bad).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // The event calendar agrees across transports, including scoped/filtered/
    // limited variants and the feed's 404 for an unknown project (C418). Its
    // zero-filled type breakdowns partition the whole-scope event total.
    const seededEventCalendar = await mockApiClient.getEventCalendar();
    expect(await live.getEventCalendar()).toEqual(seededEventCalendar);
    expect(seededEventCalendar.total).toBeGreaterThan(0);
    expect(seededEventCalendar.total_events).toBeGreaterThan(0);
    expect(
      seededEventCalendar.by_type?.reduce((sum, bucket) => sum + bucket.count, 0),
    ).toBe(seededEventCalendar.total_events);
    expect(await live.getEventCalendar({ projectId: filmId, type: "error" })).toEqual(
      await mockApiClient.getEventCalendar({ projectId: filmId, type: "error" }),
    );
    expect(await live.getEventCalendar({ limit: 1 })).toEqual(
      await mockApiClient.getEventCalendar({ limit: 1 }),
    );
    const [mockEventCalendar404, liveEventCalendar404] = await Promise.all([
      mockApiClient.getEventCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getEventCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockEventCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveEventCalendar404).toMatchObject({ status: 404, code: "not_found" });

    // Both transports 404 identically for an unknown retry-stats project scope
    // and reject a malformed project id with the same 422 envelope.
    const [mockRetryStats404, liveRetryStats404] = await Promise.all([
      mockApiClient.getRetryStats({ projectId: missingId }).catch((cause) => cause),
      live.getRetryStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockRetryStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveRetryStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockRetryStats422, liveRetryStats422] = await Promise.all([
      mockApiClient.getRetryStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getRetryStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockRetryStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveRetryStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown retry-domain-overview
    // project scope and reject a malformed id / out-of-range recent limit with
    // the same 422 envelope (C552).
    const [mockRetryDomainOverview404, liveRetryDomainOverview404] = await Promise.all([
      mockApiClient.getRetryDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getRetryDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockRetryDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveRetryDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getRetryDomainOverview(bad).catch((cause) => cause),
        live.getRetryDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown retry-feed project scope
    // and reject a malformed project id / invalid limit with the same 422 envelope.
    const [mockRetryFeed404, liveRetryFeed404] = await Promise.all([
      mockApiClient.getRetryFeed({ projectId: missingId }).catch((cause) => cause),
      live.getRetryFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockRetryFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveRetryFeed404).toMatchObject({ status: 404, code: "not_found" });
    const badRetryFeedOptions = [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 201 }];
    for (const bad of badRetryFeedOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getRetryFeed(bad).catch((cause) => cause),
        live.getRetryFeed(bad).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown retry-calendar project scope
    // and reject a malformed project id / out-of-range limit with the same envelope.
    const [mockRetryCalendar404, liveRetryCalendar404] = await Promise.all([
      mockApiClient.getRetryCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getRetryCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockRetryCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveRetryCalendar404).toMatchObject({ status: 404, code: "not_found" });
    const badRetryCalendarOptions = [
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 366 },
      { limit: 1.5 },
    ];
    for (const bad of badRetryCalendarOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getRetryCalendar(bad).catch((cause) => cause),
        live.getRetryCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown version-stats project scope
    // and reject a malformed project id with the same 422 envelope.
    const [mockVersionStats404, liveVersionStats404] = await Promise.all([
      mockApiClient.getVersionStats({ projectId: missingId }).catch((cause) => cause),
      live.getVersionStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockVersionStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveVersionStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockVersionStats422, liveVersionStats422] = await Promise.all([
      mockApiClient.getVersionStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getVersionStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockVersionStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveVersionStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown version-feed project scope
    // and reject a malformed id / out-of-range limit with the same 422 envelope.
    const [mockVersionFeed404, liveVersionFeed404] = await Promise.all([
      mockApiClient.getVersionFeed({ projectId: missingId }).catch((cause) => cause),
      live.getVersionFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockVersionFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveVersionFeed404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 201 }]) {
      const [mockVersionFeed422, liveVersionFeed422] = await Promise.all([
        mockApiClient.getVersionFeed(bad).catch((cause) => cause),
        live.getVersionFeed(bad).catch((cause) => cause),
      ]);
      expect(mockVersionFeed422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveVersionFeed422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown version-calendar project
    // scope and reject a malformed id / out-of-range day limit with the same
    // 422 envelope (C394).
    const [mockVersionCalendar404, liveVersionCalendar404] = await Promise.all([
      mockApiClient.getVersionCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getVersionCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockVersionCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveVersionCalendar404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 366 }]) {
      const [mockVersionCalendar422, liveVersionCalendar422] = await Promise.all([
        mockApiClient.getVersionCalendar(bad).catch((cause) => cause),
        live.getVersionCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockVersionCalendar422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveVersionCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown version-domain-overview
    // project scope and reject a malformed id / out-of-range recent limit with
    // the same 422 envelope (C496).
    const [mockVersionDomainOverview404, liveVersionDomainOverview404] = await Promise.all([
      mockApiClient.getVersionDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getVersionDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockVersionDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveVersionDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockVersionDomainOverview422, liveVersionDomainOverview422] = await Promise.all([
        mockApiClient.getVersionDomainOverview(bad).catch((cause) => cause),
        live.getVersionDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockVersionDomainOverview422).toMatchObject({
        status: 422,
        code: "validation_error",
      });
      expect(liveVersionDomainOverview422).toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }

    // Both transports 404 identically for an unknown publish-calendar project
    // scope and reject a malformed id / out-of-range day limit with the same 422
    // envelope (C398).
    const [mockPublishCalendar404, livePublishCalendar404] = await Promise.all([
      mockApiClient.getPublishCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getPublishCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockPublishCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(livePublishCalendar404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 366 }]) {
      const [mockPublishCalendar422, livePublishCalendar422] = await Promise.all([
        mockApiClient.getPublishCalendar(bad).catch((cause) => cause),
        live.getPublishCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockPublishCalendar422).toMatchObject({ status: 422, code: "validation_error" });
      expect(livePublishCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports resolve an unknown asset/version to undefined for the
    // single-version overview and reject a malformed id/version/limit with the
    // same 422 envelope (C250).
    expect(await live.getVersionOverview(missingId, 1)).toBeUndefined();
    expect(await mockApiClient.getVersionOverview(missingId, 1)).toBeUndefined();
    expect(await live.getVersionOverview(versionOverviewAssetId, 9999)).toBeUndefined();
    expect(await mockApiClient.getVersionOverview(versionOverviewAssetId, 9999)).toBeUndefined();
    for (const bad of [
      ["not-a-uuid", 1, {}],
      [versionOverviewAssetId, 0, {}],
      [versionOverviewAssetId, 1.5, {}],
      [versionOverviewAssetId, 1, { recentLimit: 0 }],
      [versionOverviewAssetId, 1, { recentLimit: 51 }],
    ] as const) {
      const [mockVersionOverview422, liveVersionOverview422] = await Promise.all([
        mockApiClient.getVersionOverview(bad[0], bad[1], bad[2]).catch((cause) => cause),
        live.getVersionOverview(bad[0], bad[1], bad[2]).catch((cause) => cause),
      ]);
      expect(mockVersionOverview422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveVersionOverview422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown publish-stats project scope
    // and reject a malformed project id with the same 422 envelope.
    const [mockPublishStats404, livePublishStats404] = await Promise.all([
      mockApiClient.getPublishStats({ projectId: missingId }).catch((cause) => cause),
      live.getPublishStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockPublishStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(livePublishStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockPublishStats422, livePublishStats422] = await Promise.all([
      mockApiClient.getPublishStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getPublishStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockPublishStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(livePublishStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown publish-domain-overview
    // project scope and reject a malformed id / out-of-range recent limit with
    // the same 422 envelope (C492).
    const [mockPublishDomainOverview404, livePublishDomainOverview404] = await Promise.all([
      mockApiClient.getPublishDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getPublishDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockPublishDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    expect(livePublishDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockPublishDomainOverview422, livePublishDomainOverview422] = await Promise.all([
        mockApiClient.getPublishDomainOverview(bad).catch((cause) => cause),
        live.getPublishDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockPublishDomainOverview422).toMatchObject({
        status: 422,
        code: "validation_error",
      });
      expect(livePublishDomainOverview422).toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }

    // Both transports 404 identically for an unknown publish-feed project scope
    // and reject a malformed id / out-of-range limit with the same 422 envelope.
    const [mockFeed404, liveFeed404] = await Promise.all([
      mockApiClient.getPublishFeed({ projectId: missingId }).catch((cause) => cause),
      live.getPublishFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveFeed404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 201 }]) {
      const [mockFeed422, liveFeed422] = await Promise.all([
        mockApiClient.getPublishFeed(bad).catch((cause) => cause),
        live.getPublishFeed(bad).catch((cause) => cause),
      ]);
      expect(mockFeed422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveFeed422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown project tag scope.
    const [mockTags404, liveTags404] = await Promise.all([
      mockApiClient.getTags({ projectId: missingId }).catch((cause) => cause),
      live.getTags({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockTags404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveTags404).toMatchObject({ status: 404, code: "not_found" });

    // Both transports 404 identically for an unknown job-stats project scope
    // and reject a malformed project id with the same 422 envelope.
    const [mockStats404, liveStats404] = await Promise.all([
      mockApiClient.getJobStats({ projectId: missingId }).catch((cause) => cause),
      live.getJobStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockStats422, liveStats422] = await Promise.all([
      mockApiClient.getJobStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getJobStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown operation-execution-stats
    // operation/project scope and reject a malformed project id with a 422.
    const [mockOpExec404, liveOpExec404] = await Promise.all([
      mockApiClient.getOperationExecutionStats("missing-operation").catch((cause) => cause),
      live.getOperationExecutionStats("missing-operation").catch((cause) => cause),
    ]);
    expect(mockOpExec404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveOpExec404).toMatchObject({ status: 404, code: "not_found" });
    const [mockOpExecProj404, liveOpExecProj404] = await Promise.all([
      mockApiClient.getOperationExecutionStats("text-to-image", { projectId: missingId }).catch((cause) => cause),
      live.getOperationExecutionStats("text-to-image", { projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockOpExecProj404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveOpExecProj404).toMatchObject({ status: 404, code: "not_found" });
    const [mockOpExec422, liveOpExec422] = await Promise.all([
      mockApiClient.getOperationExecutionStats("text-to-image", { projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getOperationExecutionStats("text-to-image", { projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockOpExec422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOpExec422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown operation-job-feed
    // operation/project scope and reject malformed scopes/limits with a 422.
    const [mockOpJobs404, liveOpJobs404] = await Promise.all([
      mockApiClient.getOperationJobFeed("missing-operation").catch((cause) => cause),
      live.getOperationJobFeed("missing-operation").catch((cause) => cause),
    ]);
    expect(mockOpJobs404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveOpJobs404).toMatchObject({ status: 404, code: "not_found" });
    const [mockOpJobsProj404, liveOpJobsProj404] = await Promise.all([
      mockApiClient.getOperationJobFeed("lora-train", { projectId: missingId }).catch((cause) => cause),
      live.getOperationJobFeed("lora-train", { projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockOpJobsProj404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveOpJobsProj404).toMatchObject({ status: 404, code: "not_found" });
    const [mockOpJobs422, liveOpJobs422] = await Promise.all([
      mockApiClient.getOperationJobFeed("lora-train", { projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getOperationJobFeed("lora-train", { projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockOpJobs422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOpJobs422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockOpJobsLimit422, liveOpJobsLimit422] = await Promise.all([
      mockApiClient.getOperationJobFeed("lora-train", { limit: 0 }).catch((cause) => cause),
      live.getOperationJobFeed("lora-train", { limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockOpJobsLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOpJobsLimit422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown conversation-stats project
    // scope and reject a malformed project id with the same 422 envelope.
    const [mockConvStats404, liveConvStats404] = await Promise.all([
      mockApiClient.getConversationStats({ projectId: missingId }).catch((cause) => cause),
      live.getConversationStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockConvStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveConvStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockConvStats422, liveConvStats422] = await Promise.all([
      mockApiClient.getConversationStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getConversationStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockConvStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveConvStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown asset-stats project scope
    // and reject a malformed project id with the same 422 envelope.
    const [mockAssetStats404, liveAssetStats404] = await Promise.all([
      mockApiClient.getAssetStats({ projectId: missingId }).catch((cause) => cause),
      live.getAssetStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockAssetStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveAssetStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockAssetStats422, liveAssetStats422] = await Promise.all([
      mockApiClient.getAssetStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getAssetStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockAssetStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveAssetStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown asset-feed project scope
    // and reject a malformed id / out-of-range limit with the same 422 envelope.
    const [mockAssetFeed404, liveAssetFeed404] = await Promise.all([
      mockApiClient.getAssetFeed({ projectId: missingId }).catch((cause) => cause),
      live.getAssetFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockAssetFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveAssetFeed404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 201 }]) {
      const [mockAssetFeed422, liveAssetFeed422] = await Promise.all([
        mockApiClient.getAssetFeed(bad).catch((cause) => cause),
        live.getAssetFeed(bad).catch((cause) => cause),
      ]);
      expect(mockAssetFeed422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveAssetFeed422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown asset-domain-overview project
    // scope and reject a malformed id / out-of-range recent limit with the same
    // 422 envelope (C474).
    const [mockAssetDomainOverview404, liveAssetDomainOverview404] = await Promise.all([
      mockApiClient.getAssetDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getAssetDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockAssetDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveAssetDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockAssetDomainOverview422, liveAssetDomainOverview422] = await Promise.all([
        mockApiClient.getAssetDomainOverview(bad).catch((cause) => cause),
        live.getAssetDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockAssetDomainOverview422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveAssetDomainOverview422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown asset-calendar project scope
    // and reject a malformed id / invalid type / out-of-range day limit with the
    // same 422 envelope (C390).
    const [mockAssetCalendar404, liveAssetCalendar404] = await Promise.all([
      mockApiClient.getAssetCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getAssetCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockAssetCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveAssetCalendar404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [
      { projectId: "not-a-uuid" },
      { type: "unknown" as never },
      { limit: 0 },
      { limit: 366 },
    ]) {
      const [mockAssetCalendar422, liveAssetCalendar422] = await Promise.all([
        mockApiClient.getAssetCalendar(bad).catch((cause) => cause),
        live.getAssetCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockAssetCalendar422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveAssetCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown job-domain-overview project
    // scope and reject a malformed id / out-of-range recent limit with the same
    // 422 envelope (C479).
    const [mockJobDomainOverview404, liveJobDomainOverview404] = await Promise.all([
      mockApiClient.getJobDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getJobDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockJobDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveJobDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockJobDomainOverview422, liveJobDomainOverview422] = await Promise.all([
        mockApiClient.getJobDomainOverview(bad).catch((cause) => cause),
        live.getJobDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockJobDomainOverview422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveJobDomainOverview422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed org id / out-of-range recent limit with
    // the same 422 envelope for the project-domain overview (C483); an unknown
    // but well-formed org is a zero-filled 200, covered in the shape matrix above.
    for (const bad of [{ orgId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockProjectDomainOverview422, liveProjectDomainOverview422] = await Promise.all([
        mockApiClient.getProjectDomainOverview(bad).catch((cause) => cause),
        live.getProjectDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockProjectDomainOverview422).toMatchObject({
        status: 422,
        code: "validation_error",
      });
      expect(liveProjectDomainOverview422).toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }

    // Both transports 404 identically for an unknown conversation-domain-overview
    // project scope and reject a malformed id / out-of-range recent limit with the
    // same 422 envelope (C488).
    const [mockConversationDomainOverview404, liveConversationDomainOverview404] = await Promise.all([
      mockApiClient.getConversationDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getConversationDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockConversationDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveConversationDomainOverview404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockConversationDomainOverview422, liveConversationDomainOverview422] =
        await Promise.all([
          mockApiClient.getConversationDomainOverview(bad).catch((cause) => cause),
          live.getConversationDomainOverview(bad).catch((cause) => cause),
        ]);
      expect(mockConversationDomainOverview422).toMatchObject({
        status: 422,
        code: "validation_error",
      });
      expect(liveConversationDomainOverview422).toMatchObject({
        status: 422,
        code: "validation_error",
      });
    }

    // Both transports 404 identically for an unknown job-feed project scope and
    // reject a malformed id, unknown status or out-of-range limit with the same
    // 422 envelope.
    const [mockJobFeed404, liveJobFeed404] = await Promise.all([
      mockApiClient.getJobFeed({ projectId: missingId }).catch((cause) => cause),
      live.getJobFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockJobFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveJobFeed404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [
      { projectId: "not-a-uuid" },
      { status: "paused" as never },
      { limit: 0 },
      { limit: 201 },
    ]) {
      const [mockJobFeed422, liveJobFeed422] = await Promise.all([
        mockApiClient.getJobFeed(bad).catch((cause) => cause),
        live.getJobFeed(bad).catch((cause) => cause),
      ]);
      expect(mockJobFeed422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveJobFeed422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown pipeline-stats project
    // scope and reject a malformed project id with the same 422 envelope.
    const [mockPipeStats404, livePipeStats404] = await Promise.all([
      mockApiClient.getPipelineStats({ projectId: missingId }).catch((cause) => cause),
      live.getPipelineStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockPipeStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(livePipeStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockPipeStats422, livePipeStats422] = await Promise.all([
      mockApiClient.getPipelineStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getPipelineStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockPipeStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(livePipeStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown pipeline-feed project
    // scope and reject an invalid kind, page bound and project id with the same
    // 422 envelope.
    const [mockPipeFeed404, livePipeFeed404] = await Promise.all([
      mockApiClient.getPipelineFeed({ projectId: missingId }).catch((cause) => cause),
      live.getPipelineFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockPipeFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(livePipeFeed404).toMatchObject({ status: 404, code: "not_found" });
    const [mockPipeFeed422, livePipeFeed422] = await Promise.all([
      mockApiClient.getPipelineFeed({ limit: 0 }).catch((cause) => cause),
      live.getPipelineFeed({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockPipeFeed422).toMatchObject({ status: 422, code: "validation_error" });
    expect(livePipeFeed422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockPipeFeedKind422, livePipeFeedKind422] = await Promise.all([
      mockApiClient.getPipelineFeed({ kind: "mystery" as never }).catch((cause) => cause),
      live.getPipelineFeed({ kind: "mystery" as never }).catch((cause) => cause),
    ]);
    expect(mockPipeFeedKind422).toMatchObject({ status: 422, code: "validation_error" });
    expect(livePipeFeedKind422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown pipeline-calendar project
    // scope and reject an invalid kind, page bound and project id with the same
    // 422 envelope.
    const [mockPipeCal404, livePipeCal404] = await Promise.all([
      mockApiClient.getPipelineCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getPipelineCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockPipeCal404).toMatchObject({ status: 404, code: "not_found" });
    expect(livePipeCal404).toMatchObject({ status: 404, code: "not_found" });
    const [mockPipeCal422, livePipeCal422] = await Promise.all([
      mockApiClient.getPipelineCalendar({ limit: 0 }).catch((cause) => cause),
      live.getPipelineCalendar({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockPipeCal422).toMatchObject({ status: 422, code: "validation_error" });
    expect(livePipeCal422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockPipeCalKind422, livePipeCalKind422] = await Promise.all([
      mockApiClient.getPipelineCalendar({ kind: "mystery" as never }).catch((cause) => cause),
      live.getPipelineCalendar({ kind: "mystery" as never }).catch((cause) => cause),
    ]);
    expect(mockPipeCalKind422).toMatchObject({ status: 422, code: "validation_error" });
    expect(livePipeCalKind422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown pipeline-overview project
    // scope and reject a malformed id / out-of-range recent limit with the same
    // 422 envelope.
    const [mockPipeOv404, livePipeOv404] = await Promise.all([
      mockApiClient.getPipelineOverview({ projectId: missingId }).catch((cause) => cause),
      live.getPipelineOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockPipeOv404).toMatchObject({ status: 404, code: "not_found" });
    expect(livePipeOv404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ recentLimit: 0 }, { recentLimit: 51 }, { projectId: "not-a-uuid" }]) {
      const [mockPipeOv422, livePipeOv422] = await Promise.all([
        mockApiClient.getPipelineOverview(bad).catch((cause) => cause),
        live.getPipelineOverview(bad).catch((cause) => cause),
      ]);
      expect(mockPipeOv422).toMatchObject({ status: 422, code: "validation_error" });
      expect(livePipeOv422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown lineage-stats project
    // scope and reject a malformed project id with the same 422 envelope.
    const [mockLineage404, liveLineage404] = await Promise.all([
      mockApiClient.getLineageStats({ projectId: missingId }).catch((cause) => cause),
      live.getLineageStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockLineage404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveLineage404).toMatchObject({ status: 404, code: "not_found" });
    const [mockLineage422, liveLineage422] = await Promise.all([
      mockApiClient.getLineageStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getLineageStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockLineage422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveLineage422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown lineage-feed project scope
    // and reject a malformed project id / limit with the same 422 envelope.
    const [mockLineageFeed404, liveLineageFeed404] = await Promise.all([
      mockApiClient.getLineageFeed({ projectId: missingId }).catch((cause) => cause),
      live.getLineageFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockLineageFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveLineageFeed404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 201 }]) {
      const [mockLineageFeed422, liveLineageFeed422] = await Promise.all([
        mockApiClient.getLineageFeed(bad).catch((cause) => cause),
        live.getLineageFeed(bad).catch((cause) => cause),
      ]);
      expect(mockLineageFeed422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveLineageFeed422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown lineage-domain-overview
    // project scope and reject a malformed project id / out-of-range recent limit
    // with the same 422 envelope (C525). Only the recent page is bounded.
    const [mockLineageDomain404, liveLineageDomain404] = await Promise.all([
      mockApiClient.getLineageDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getLineageDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockLineageDomain404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveLineageDomain404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockLineageDomain422, liveLineageDomain422] = await Promise.all([
        mockApiClient.getLineageDomainOverview(bad).catch((cause) => cause),
        live.getLineageDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockLineageDomain422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveLineageDomain422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown lineage-calendar project
    // scope and reject a malformed project id / out-of-range limit with the same
    // envelope (C430).
    const [mockLineageCalendar404, liveLineageCalendar404] = await Promise.all([
      mockApiClient.getLineageCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getLineageCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockLineageCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveLineageCalendar404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 366 }, { limit: 1.5 }]) {
      const [mockLineageCalendar422, liveLineageCalendar422] = await Promise.all([
        mockApiClient.getLineageCalendar(bad).catch((cause) => cause),
        live.getLineageCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockLineageCalendar422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveLineageCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown collaboration-stats project
    // scope and reject a malformed project id with the same 422 envelope.
    const [mockCollab404, liveCollab404] = await Promise.all([
      mockApiClient.getCollaborationStats({ projectId: missingId }).catch((cause) => cause),
      live.getCollaborationStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockCollab404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveCollab404).toMatchObject({ status: 404, code: "not_found" });
    const [mockCollab422, liveCollab422] = await Promise.all([
      mockApiClient.getCollaborationStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getCollaborationStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockCollab422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveCollab422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown collaboration-feed project
    // scope and reject a malformed id, signal or limit with the same 422 envelope.
    const [mockCollabFeed404, liveCollabFeed404] = await Promise.all([
      mockApiClient.getCollaborationFeed({ projectId: missingId }).catch((cause) => cause),
      live.getCollaborationFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockCollabFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveCollabFeed404).toMatchObject({ status: 404, code: "not_found" });
    const badCollaborationFeedOptions = [
      { projectId: "not-a-uuid" },
      { signal: "bogus" },
      { limit: 0 },
      { limit: 201 },
    ];
    for (const bad of badCollaborationFeedOptions) {
      const [mockCause, liveCause] = await Promise.all([
        mockApiClient.getCollaborationFeed(bad as never).catch((cause) => cause),
        live.getCollaborationFeed(bad as never).catch((cause) => cause),
      ]);
      expect(mockCause).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveCause).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown collaboration-domain-overview
    // project scope and reject a malformed project id / out-of-range recent limit
    // with the same 422 envelope (C529). Only the recent page is bounded.
    const [mockCollabDomain404, liveCollabDomain404] = await Promise.all([
      mockApiClient.getCollaborationDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getCollaborationDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockCollabDomain404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveCollabDomain404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockCollabDomain422, liveCollabDomain422] = await Promise.all([
        mockApiClient.getCollaborationDomainOverview(bad).catch((cause) => cause),
        live.getCollaborationDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockCollabDomain422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveCollabDomain422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown collaboration-calendar
    // project scope and reject a malformed id, signal or out-of-range limit with
    // the same 422 envelope.
    const [mockCollabCal404, liveCollabCal404] = await Promise.all([
      mockApiClient.getCollaborationCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getCollaborationCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockCollabCal404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveCollabCal404).toMatchObject({ status: 404, code: "not_found" });
    const badCollaborationCalendarOptions = [
      { projectId: "not-a-uuid" },
      { signal: "bogus" },
      { limit: 0 },
      { limit: 366 },
    ];
    for (const bad of badCollaborationCalendarOptions) {
      const [mockCause, liveCause] = await Promise.all([
        mockApiClient.getCollaborationCalendar(bad as never).catch((cause) => cause),
        live.getCollaborationCalendar(bad as never).catch((cause) => cause),
      ]);
      expect(mockCause).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveCause).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown orchestration-stats project
    // scope and reject a malformed project id with the same 422 envelope.
    const [mockOrch404, liveOrch404] = await Promise.all([
      mockApiClient.getOrchestrationStats({ projectId: missingId }).catch((cause) => cause),
      live.getOrchestrationStats({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockOrch404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveOrch404).toMatchObject({ status: 404, code: "not_found" });
    const [mockOrch422, liveOrch422] = await Promise.all([
      mockApiClient.getOrchestrationStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getOrchestrationStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockOrch422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOrch422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown orchestration-feed project
    // scope and reject an invalid kind, page bound and project id with the same
    // 422 envelope.
    const [mockOrchFeed404, liveOrchFeed404] = await Promise.all([
      mockApiClient.getOrchestrationFeed({ projectId: missingId }).catch((cause) => cause),
      live.getOrchestrationFeed({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockOrchFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveOrchFeed404).toMatchObject({ status: 404, code: "not_found" });
    const [mockOrchFeed422, liveOrchFeed422] = await Promise.all([
      mockApiClient.getOrchestrationFeed({ limit: 0 }).catch((cause) => cause),
      live.getOrchestrationFeed({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockOrchFeed422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOrchFeed422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockOrchFeedKind422, liveOrchFeedKind422] = await Promise.all([
      mockApiClient.getOrchestrationFeed({ kind: "mystery" as never }).catch((cause) => cause),
      live.getOrchestrationFeed({ kind: "mystery" as never }).catch((cause) => cause),
    ]);
    expect(mockOrchFeedKind422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOrchFeedKind422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports 404 identically for an unknown orchestration-overview
    // project scope and reject an invalid kind, recent bound and project id with
    // the same 422 envelope.
    const [mockOrchOv404, liveOrchOv404] = await Promise.all([
      mockApiClient.getOrchestrationOverview({ projectId: missingId }).catch((cause) => cause),
      live.getOrchestrationOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockOrchOv404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveOrchOv404).toMatchObject({ status: 404, code: "not_found" });
    for (const bad of [
      { recentLimit: 0 },
      { recentLimit: 51 },
      { kind: "mystery" as never },
      { projectId: "not-a-uuid" },
    ]) {
      const [mockOrchOv422, liveOrchOv422] = await Promise.all([
        mockApiClient.getOrchestrationOverview(bad).catch((cause) => cause),
        live.getOrchestrationOverview(bad).catch((cause) => cause),
      ]);
      expect(mockOrchOv422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveOrchOv422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports 404 identically for an unknown orchestration-calendar
    // project scope and reject an invalid kind, page bound and project id with
    // the same 422 envelope.
    const [mockOrchCal404, liveOrchCal404] = await Promise.all([
      mockApiClient.getOrchestrationCalendar({ projectId: missingId }).catch((cause) => cause),
      live.getOrchestrationCalendar({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockOrchCal404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveOrchCal404).toMatchObject({ status: 404, code: "not_found" });
    const [mockOrchCal422, liveOrchCal422] = await Promise.all([
      mockApiClient.getOrchestrationCalendar({ limit: 0 }).catch((cause) => cause),
      live.getOrchestrationCalendar({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockOrchCal422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOrchCal422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockOrchCalKind422, liveOrchCalKind422] = await Promise.all([
      mockApiClient.getOrchestrationCalendar({ kind: "mystery" as never }).catch((cause) => cause),
      live.getOrchestrationCalendar({ kind: "mystery" as never }).catch((cause) => cause),
    ]);
    expect(mockOrchCalKind422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOrchCalKind422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports zero-fill for an unknown (well-formed) org scope and
    // reject a malformed org id with the same 422 envelope.
    expect(await live.getProjectStats({ orgId: missingId })).toEqual(
      await mockApiClient.getProjectStats({ orgId: missingId }),
    );
    const [mockProjectStats422, liveProjectStats422] = await Promise.all([
      mockApiClient.getProjectStats({ orgId: "not-a-uuid" }).catch((cause) => cause),
      live.getProjectStats({ orgId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockProjectStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveProjectStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject a malformed project id or an out-of-range
    // recent_limit with the same 422 envelope for the single-project overview.
    const badOverviewOptions: Array<[string, string, ProjectOverviewOptions | undefined]> = [
      ["not-a-uuid", "not-a-uuid", undefined],
      [filmId, filmId, { recentLimit: 0 }],
      [filmId, filmId, { recentLimit: 51 }],
    ];
    for (const [mockId, liveId, options] of badOverviewOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getProjectOverview(mockId, options).catch((cause) => cause),
        live.getProjectOverview(liveId, options).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed org id or an out-of-range
    // recent_limit with the same 422 envelope for the single-org overview.
    const badOrgOverviewOptions: Array<[string, string, OrganizationOverviewOptions | undefined]> = [
      ["not-a-uuid", "not-a-uuid", undefined],
      [orgId, orgId, { recentLimit: 0 }],
      [orgId, orgId, { recentLimit: 51 }],
    ];
    for (const [mockId, liveId, options] of badOrgOverviewOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getOrganizationOverview(mockId, options).catch((cause) => cause),
        live.getOrganizationOverview(liveId, options).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed user id or an out-of-range recent_limit
    // with the same 422 envelope for the single-user overview (C262).
    const badUserOverviewOptions: Array<[string, string, UserOverviewOptions | undefined]> = [
      ["not-a-uuid", "not-a-uuid", undefined],
      [CURRENT_USER.id, CURRENT_USER.id, { recentLimit: 0 }],
      [CURRENT_USER.id, CURRENT_USER.id, { recentLimit: 51 }],
    ];
    for (const [mockId, liveId, options] of badUserOverviewOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getUserOverview(mockId, options).catch((cause) => cause),
        live.getUserOverview(liveId, options).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed org/user id or an out-of-range
    // recent_limit with the same 422 envelope for the single-membership overview.
    const badMembershipOverviewOptions: Array<
      [string, string, string, string, MembershipOverviewOptions | undefined]
    > = [
      ["not-a-uuid", CURRENT_USER.id, "not-a-uuid", CURRENT_USER.id, undefined],
      [orgId, CURRENT_USER.id, orgId, CURRENT_USER.id, { recentLimit: 0 }],
      [orgId, CURRENT_USER.id, orgId, CURRENT_USER.id, { recentLimit: 51 }],
    ];
    for (const [mockOrg, mockUser, liveOrg, liveUser, options] of badMembershipOverviewOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getMembershipOverview(mockOrg, mockUser, options).catch((cause) => cause),
        live.getMembershipOverview(liveOrg, liveUser, options).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed asset id or an out-of-range
    // recent_limit with the same 422 envelope for the single-asset overview.
    const badAssetOverviewOptions: Array<[string, string, AssetOverviewOptions | undefined]> = [
      ["not-a-uuid", "not-a-uuid", undefined],
      [impactRootId, impactRootId, { recentLimit: 0 }],
      [impactRootId, impactRootId, { recentLimit: 51 }],
    ];
    for (const [mockId, liveId, options] of badAssetOverviewOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getAssetOverview(mockId, options).catch((cause) => cause),
        live.getAssetOverview(liveId, options).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed conversation id or an out-of-range
    // recent_limit with the same 422 envelope for the conversation overview.
    const badConversationOverviewOptions: Array<
      [string, string, ConversationOverviewOptions | undefined]
    > = [
      ["not-a-uuid", "not-a-uuid", undefined],
      [conversationId, conversationId, { recentLimit: 0 }],
      [conversationId, conversationId, { recentLimit: 51 }],
    ];
    for (const [mockId, liveId, options] of badConversationOverviewOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getConversationOverview(mockId, options).catch((cause) => cause),
        live.getConversationOverview(liveId, options).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed conversation/message id or an
    // out-of-range recent_limit with the same 422 envelope for the message overview.
    const badMessageOverviewOptions: Array<
      [string, string, string, string, MessageOverviewOptions | undefined]
    > = [
      ["not-a-uuid", "not-a-uuid", "not-a-uuid", "not-a-uuid", undefined],
      [conversationId, "not-a-uuid", conversationId, "not-a-uuid", undefined],
      [conversationId, messageId, conversationId, messageId, { recentLimit: 0 }],
      [conversationId, messageId, conversationId, messageId, { recentLimit: 51 }],
    ];
    for (const [mockConversation, mockMessage, liveConversation, liveMessage, options] of badMessageOverviewOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getMessageOverview(mockConversation, mockMessage, options).catch((cause) => cause),
        live.getMessageOverview(liveConversation, liveMessage, options).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed job id or an out-of-range
    // recent_limit with the same 422 envelope for the single-job overview.
    const badJobOverviewOptions: Array<[string, string, JobOverviewOptions | undefined]> = [
      ["not-a-uuid", "not-a-uuid", undefined],
      [failedJobId, failedJobId, { recentLimit: 0 }],
      [failedJobId, failedJobId, { recentLimit: 51 }],
    ];
    for (const [mockId, liveId, options] of badJobOverviewOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getJobOverview(mockId, options).catch((cause) => cause),
        live.getJobOverview(liveId, options).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed job id, a negative sequence or an
    // out-of-range recent_limit with the same 422 envelope for the event overview.
    const badEventOverviewOptions: Array<
      [string, string, number, number, EventOverviewOptions | undefined]
    > = [
      ["not-a-uuid", "not-a-uuid", 0, 0, undefined],
      [eventOverviewJobId, eventOverviewJobId, -1, -1, undefined],
      [eventOverviewJobId, eventOverviewJobId, eventOverviewSeq, eventOverviewSeq, { recentLimit: 0 }],
      [eventOverviewJobId, eventOverviewJobId, eventOverviewSeq, eventOverviewSeq, { recentLimit: 51 }],
    ];
    for (const [mockJob, liveJob, mockSeqValue, liveSeqValue, options] of badEventOverviewOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getEventOverview(mockJob, mockSeqValue, options).catch((cause) => cause),
        live.getEventOverview(liveJob, liveSeqValue, options).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed chain id or an out-of-range
    // recent_limit with the same 422 envelope for the single-chain overview.
    const badChainOverviewOptions: Array<[string, string, ChainOverviewOptions | undefined]> = [
      ["not-a-uuid", "not-a-uuid", undefined],
      [chainId, chainId, { recentLimit: 0 }],
      [chainId, chainId, { recentLimit: 51 }],
    ];
    for (const [mockId, liveId, options] of badChainOverviewOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getChainOverview(mockId, options).catch((cause) => cause),
        live.getChainOverview(liveId, options).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed plan id or an out-of-range recent_limit
    // with the same 422 envelope for the single-plan overview.
    const badPlanOverviewOptions: Array<[string, string, PlanOverviewOptions | undefined]> = [
      ["not-a-uuid", "not-a-uuid", undefined],
      [planId, planId, { recentLimit: 0 }],
      [planId, planId, { recentLimit: 51 }],
    ];
    for (const [mockId, liveId, options] of badPlanOverviewOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getPlanOverview(mockId, options).catch((cause) => cause),
        live.getPlanOverview(liveId, options).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed run id or an out-of-range recent_limit
    // with the same 422 envelope for the single-run overview.
    const badRunOverviewOptions: Array<[string, string, RunOverviewOptions | undefined]> = [
      ["not-a-uuid", "not-a-uuid", undefined],
      [runId, runId, { recentLimit: 0 }],
      [runId, runId, { recentLimit: 51 }],
    ];
    for (const [mockId, liveId, options] of badRunOverviewOptions) {
      const [mockErr, liveErr] = await Promise.all([
        mockApiClient.getRunOverview(mockId, options).catch((cause) => cause),
        live.getRunOverview(liveId, options).catch((cause) => cause),
      ]);
      expect(mockErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveErr).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed upload id with the same 422 envelope
    // for the single-upload-ticket overview (C246).
    const [badUploadMockErr, badUploadLiveErr] = await Promise.all([
      mockApiClient.getUploadOverview("not-a-uuid").catch((cause) => cause),
      live.getUploadOverview("not-a-uuid").catch((cause) => cause),
    ]);
    expect(badUploadMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badUploadLiveErr).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject a malformed comment id and out-of-range recent
    // limit with the same 422 envelope for the single-comment overview (C254).
    const [badCommentMockErr, badCommentLiveErr] = await Promise.all([
      mockApiClient.getCommentOverview("not-a-uuid").catch((cause) => cause),
      live.getCommentOverview("not-a-uuid").catch((cause) => cause),
    ]);
    expect(badCommentMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badCommentLiveErr).toMatchObject({ status: 422, code: "validation_error" });
    const [badCommentLimitMockErr, badCommentLimitLiveErr] = await Promise.all([
      mockApiClient.getCommentOverview(seededCommentId, { recentLimit: 0 }).catch((cause) => cause),
      live.getCommentOverview(seededCommentId, { recentLimit: 0 }).catch((cause) => cause),
    ]);
    expect(badCommentLimitMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badCommentLimitLiveErr).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject a malformed asset id and out-of-range recent limit
    // with the same 422 envelope for the single-publication overview (C278).
    const [badPublishMockErr, badPublishLiveErr] = await Promise.all([
      mockApiClient.getPublishOverview("not-a-uuid").catch((cause) => cause),
      live.getPublishOverview("not-a-uuid").catch((cause) => cause),
    ]);
    expect(badPublishMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badPublishLiveErr).toMatchObject({ status: 422, code: "validation_error" });
    const [badPublishLimitMockErr, badPublishLimitLiveErr] = await Promise.all([
      mockApiClient
        .getPublishOverview(publishOverviewAssetId, { recentLimit: 0 })
        .catch((cause) => cause),
      live.getPublishOverview(publishOverviewAssetId, { recentLimit: 0 }).catch((cause) => cause),
    ]);
    expect(badPublishLimitMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badPublishLimitLiveErr).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject a malformed job id and out-of-range recent limit
    // with the same 422 envelope for the single-retried-job overview (C286).
    const [badRetryMockErr, badRetryLiveErr] = await Promise.all([
      mockApiClient.getRetryOverview("not-a-uuid").catch((cause) => cause),
      live.getRetryOverview("not-a-uuid").catch((cause) => cause),
    ]);
    expect(badRetryMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badRetryLiveErr).toMatchObject({ status: 422, code: "validation_error" });
    const [badRetryLimitMockErr, badRetryLimitLiveErr] = await Promise.all([
      mockApiClient
        .getRetryOverview(retryOverviewJobId, { recentLimit: 0 })
        .catch((cause) => cause),
      live.getRetryOverview(retryOverviewJobId, { recentLimit: 0 }).catch((cause) => cause),
    ]);
    expect(badRetryLimitMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badRetryLimitLiveErr).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject a malformed event id and out-of-range recent limit
    // with the same 422 envelope for the single activity-event overview (C290).
    const [badActivityMockErr, badActivityLiveErr] = await Promise.all([
      mockApiClient.getActivityOverview("not-a-uuid").catch((cause) => cause),
      live.getActivityOverview("not-a-uuid").catch((cause) => cause),
    ]);
    expect(badActivityMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badActivityLiveErr).toMatchObject({ status: 422, code: "validation_error" });
    const [badActivityLimitMockErr, badActivityLimitLiveErr] = await Promise.all([
      mockApiClient
        .getActivityOverview(activityOverviewEventId, { recentLimit: 0 })
        .catch((cause) => cause),
      live
        .getActivityOverview(activityOverviewEventId, { recentLimit: 0 })
        .catch((cause) => cause),
    ]);
    expect(badActivityLimitMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badActivityLimitLiveErr).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject a malformed composite key and out-of-range recent
    // limit with the same 422 envelope for the single collaboration-signal
    // overview (C294).
    const [badCollabMockErr, badCollabLiveErr] = await Promise.all([
      mockApiClient.getCollaborationOverview("not-a-key").catch((cause) => cause),
      live.getCollaborationOverview("not-a-key").catch((cause) => cause),
    ]);
    expect(badCollabMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badCollabLiveErr).toMatchObject({ status: 422, code: "validation_error" });
    const [badCollabLimitMockErr, badCollabLimitLiveErr] = await Promise.all([
      mockApiClient
        .getCollaborationOverview(collaborationOverviewKey, { recentLimit: 0 })
        .catch((cause) => cause),
      live
        .getCollaborationOverview(collaborationOverviewKey, { recentLimit: 0 })
        .catch((cause) => cause),
    ]);
    expect(badCollabLimitMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badCollabLimitLiveErr).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports reject a malformed relationship id and out-of-range
    // recent limit with the same 422 envelope for the single-relationship
    // overview (C258).
    const [badLineageMockErr, badLineageLiveErr] = await Promise.all([
      mockApiClient.getLineageOverview("not-a-uuid").catch((cause) => cause),
      live.getLineageOverview("not-a-uuid").catch((cause) => cause),
    ]);
    expect(badLineageMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badLineageLiveErr).toMatchObject({ status: 422, code: "validation_error" });
    const [badLineageLimitMockErr, badLineageLimitLiveErr] = await Promise.all([
      mockApiClient.getLineageOverview(seededRelationshipId, { recentLimit: 0 }).catch((cause) => cause),
      live.getLineageOverview(seededRelationshipId, { recentLimit: 0 }).catch((cause) => cause),
    ]);
    expect(badLineageLimitMockErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(badLineageLimitLiveErr).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports zero-fill an unknown (well-formed) org scope for the
    // project feed and reject a malformed org id, invalid lifecycle or invalid
    // limit with the same 422 envelope.
    expect(await live.getProjectFeed({ orgId: missingId })).toEqual(
      await mockApiClient.getProjectFeed({ orgId: missingId }),
    );
    for (const bad of [
      { orgId: "not-a-uuid" },
      { lifecycle: "paused" as never },
      { limit: 0 },
      { limit: 201 },
    ]) {
      const [mockProjectFeed422, liveProjectFeed422] = await Promise.all([
        mockApiClient.getProjectFeed(bad).catch((cause) => cause),
        live.getProjectFeed(bad).catch((cause) => cause),
      ]);
      expect(mockProjectFeed422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveProjectFeed422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject an out-of-range organization-feed limit with the
    // same 422 envelope.
    for (const bad of [{ limit: 0 }, { limit: 201 }]) {
      const [mockOrgFeed422, liveOrgFeed422] = await Promise.all([
        mockApiClient.getOrganizationFeed(bad).catch((cause) => cause),
        live.getOrganizationFeed(bad).catch((cause) => cause),
      ]);
      expect(mockOrgFeed422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveOrgFeed422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject an out-of-range organization-calendar limit with
    // the same 422 envelope.
    for (const bad of [{ limit: 0 }, { limit: 366 }]) {
      const [mockOrgCalendar422, liveOrgCalendar422] = await Promise.all([
        mockApiClient.getOrganizationCalendar(bad).catch((cause) => cause),
        live.getOrganizationCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockOrgCalendar422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveOrgCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed org id or an out-of-range user-calendar
    // limit with the same 422 envelope.
    for (const bad of [{ orgId: "not-a-uuid" }, { limit: 0 }, { limit: 366 }]) {
      const [mockUserCalendar422, liveUserCalendar422] = await Promise.all([
        mockApiClient.getUserCalendar(bad).catch((cause) => cause),
        live.getUserCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockUserCalendar422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveUserCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed org id, invalid role or out-of-range
    // limit on the membership feed with the same 422 envelope.
    for (const bad of [
      { orgId: "not-a-uuid" },
      { role: "superuser" as never },
      { limit: 0 },
      { limit: 201 },
    ]) {
      const [mockMembershipFeed422, liveMembershipFeed422] = await Promise.all([
        mockApiClient.getMembershipFeed(bad).catch((cause) => cause),
        live.getMembershipFeed(bad).catch((cause) => cause),
      ]);
      expect(mockMembershipFeed422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveMembershipFeed422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed org id or invalid role on the
    // membership stats snapshot with the same 422 envelope.
    for (const bad of [{ orgId: "not-a-uuid" }, { role: "superuser" as never }]) {
      const [mockMembershipStats422, liveMembershipStats422] = await Promise.all([
        mockApiClient.getMembershipStats(bad).catch((cause) => cause),
        live.getMembershipStats(bad).catch((cause) => cause),
      ]);
      expect(mockMembershipStats422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveMembershipStats422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports reject a malformed org id, invalid role or out-of-range
    // limit on the membership calendar with the same 422 envelope.
    for (const bad of [
      { orgId: "not-a-uuid" },
      { role: "superuser" as never },
      { limit: 0 },
      { limit: 366 },
    ]) {
      const [mockMembershipCalendar422, liveMembershipCalendar422] = await Promise.all([
        mockApiClient.getMembershipCalendar(bad).catch((cause) => cause),
        live.getMembershipCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockMembershipCalendar422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveMembershipCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both transports zero-fill an unknown (well-formed) org scope and reject a
    // malformed org id with the same 422 envelope.
    expect(await live.getOrganizationStats({ orgId: missingId })).toEqual(
      await mockApiClient.getOrganizationStats({ orgId: missingId }),
    );
    const [mockOrgStats422, liveOrgStats422] = await Promise.all([
      mockApiClient.getOrganizationStats({ orgId: "not-a-uuid" }).catch((cause) => cause),
      live.getOrganizationStats({ orgId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockOrgStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOrgStats422).toMatchObject({ status: 422, code: "validation_error" });

    // The organization-domain overview narrows the whole snapshot identically
    // on both transports and rejects invalid scopes/page bounds with the same 422.
    expect(await live.getOrganizationDomainOverview({ orgId })).toEqual(
      await mockApiClient.getOrganizationDomainOverview({ orgId }),
    );
    expect(await live.getOrganizationDomainOverview({ orgId: missingId })).toEqual(
      await mockApiClient.getOrganizationDomainOverview({ orgId: missingId }),
    );
    const [mockOrgOverview422, liveOrgOverview422] = await Promise.all([
      mockApiClient
        .getOrganizationDomainOverview({ orgId: "not-a-uuid" })
        .catch((cause) => cause),
      live.getOrganizationDomainOverview({ orgId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockOrgOverview422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOrgOverview422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockOrgOverviewLimit422, liveOrgOverviewLimit422] = await Promise.all([
      mockApiClient
        .getOrganizationDomainOverview({ recentLimit: 51 })
        .catch((cause) => cause),
      live.getOrganizationDomainOverview({ recentLimit: 51 }).catch((cause) => cause),
    ]);
    expect(mockOrgOverviewLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOrgOverviewLimit422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports derive the same user/community snapshot, including the
    // org-scoped membership breakdowns and the zero-filled unknown-org case,
    // while user identity totals stay global (C337).
    const seededUserStats = await mockApiClient.getUserStats();
    expect(await live.getUserStats()).toEqual(seededUserStats);
    expect(seededUserStats.total_users).toBeGreaterThan(0);
    expect(seededUserStats.with_avatar).toBeGreaterThan(0);
    expect(seededUserStats.by_role?.reduce((sum, bucket) => sum + bucket.members, 0)).toBe(
      seededUserStats.total_memberships,
    );
    expect(await live.getUserStats({ orgId })).toEqual(await mockApiClient.getUserStats({ orgId }));
    expect(await live.getUserStats({ orgId: missingId })).toEqual(
      await mockApiClient.getUserStats({ orgId: missingId }),
    );
    const [mockUserStats422, liveUserStats422] = await Promise.all([
      mockApiClient.getUserStats({ orgId: "not-a-uuid" }).catch((cause) => cause),
      live.getUserStats({ orgId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockUserStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveUserStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both transports derive the same newest-first account feed, narrowing only
    // membership counts under an org scope and zero-filling them for an unknown
    // org while the account list and total stay global (C341).
    const seededUserFeed = await mockApiClient.getUserFeed();
    expect(await live.getUserFeed()).toEqual(seededUserFeed);
    expect(seededUserFeed.total).toBeGreaterThan(0);
    expect(seededUserFeed.items?.length).toBe(seededUserFeed.total);
    expect(
      seededUserFeed.items?.every((item) => item.membership_count >= 0),
    ).toBe(true);
    expect(await live.getUserFeed({ orgId })).toEqual(await mockApiClient.getUserFeed({ orgId }));
    expect(await live.getUserFeed({ limit: 1 })).toEqual(await mockApiClient.getUserFeed({ limit: 1 }));
    expect(await live.getUserFeed({ orgId: missingId })).toEqual(
      await mockApiClient.getUserFeed({ orgId: missingId }),
    );
    const [mockUserFeed422, liveUserFeed422] = await Promise.all([
      mockApiClient.getUserFeed({ orgId: "not-a-uuid" }).catch((cause) => cause),
      live.getUserFeed({ orgId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockUserFeed422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveUserFeed422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockUserFeedLimit422, liveUserFeedLimit422] = await Promise.all([
      mockApiClient.getUserFeed({ limit: 0 }).catch((cause) => cause),
      live.getUserFeed({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockUserFeedLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveUserFeedLimit422).toMatchObject({ status: 422, code: "validation_error" });

    // The user-domain overview narrows its whole snapshot identically on both
    // transports and rejects invalid scopes/page bounds with the same 422.
    const seededUserDomainOverview = await mockApiClient.getUserDomainOverview();
    expect(await live.getUserDomainOverview()).toEqual(seededUserDomainOverview);
    expect(seededUserDomainOverview.counts.total_users).toBeGreaterThan(0);
    expect(seededUserDomainOverview.recent_users?.length).toBeGreaterThan(0);
    expect(await live.getUserDomainOverview({ orgId, recentLimit: 2 })).toEqual(
      await mockApiClient.getUserDomainOverview({ orgId, recentLimit: 2 }),
    );
    expect(await live.getUserDomainOverview({ orgId: missingId })).toEqual(
      await mockApiClient.getUserDomainOverview({ orgId: missingId }),
    );
    const [mockUserDomain422, liveUserDomain422] = await Promise.all([
      mockApiClient.getUserDomainOverview({ orgId: "not-a-uuid" }).catch((cause) => cause),
      live.getUserDomainOverview({ orgId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockUserDomain422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveUserDomain422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockUserDomainLimit422, liveUserDomainLimit422] = await Promise.all([
      mockApiClient.getUserDomainOverview({ recentLimit: 51 }).catch((cause) => cause),
      live.getUserDomainOverview({ recentLimit: 51 }).catch((cause) => cause),
    ]);
    expect(mockUserDomainLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveUserDomainLimit422).toMatchObject({ status: 422, code: "validation_error" });

    // Both zero-fill an empty provider-stats filter and reject invalid filters
    // with the same 422 envelope.
    expect(await live.getProviderStats({ location: "studio" })).toEqual(
      await mockApiClient.getProviderStats({ location: "studio" }),
    );
    const [mockProviderStats422, liveProviderStats422] = await Promise.all([
      mockApiClient.getProviderStats({ status: "busy" as never }).catch((cause) => cause),
      live.getProviderStats({ status: "busy" as never }).catch((cause) => cause),
    ]);
    expect(mockProviderStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveProviderStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both narrow the provider feed to an empty page and reject invalid filters
    // and page bounds with the same 422 envelope.
    expect(await live.getProviderFeed({ location: "local", status: "degraded" })).toEqual(
      await mockApiClient.getProviderFeed({ location: "local", status: "degraded" }),
    );
    const [mockProviderFeed422, liveProviderFeed422] = await Promise.all([
      mockApiClient.getProviderFeed({ status: "busy" as never }).catch((cause) => cause),
      live.getProviderFeed({ status: "busy" as never }).catch((cause) => cause),
    ]);
    expect(mockProviderFeed422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveProviderFeed422).toMatchObject({ status: 422, code: "validation_error" });

    // Both narrow the provider-domain snapshot identically to stats/feed and
    // reject invalid filters/page bounds with the same 422 envelope.
    expect(
      await live.getProviderDomainOverview({ location: "local", status: "degraded" }),
    ).toEqual(
      await mockApiClient.getProviderDomainOverview({ location: "local", status: "degraded" }),
    );
    const [mockProviderDomainOverview422, liveProviderDomainOverview422] = await Promise.all([
      mockApiClient.getProviderDomainOverview({ status: "busy" as never }).catch((cause) => cause),
      live.getProviderDomainOverview({ status: "busy" as never }).catch((cause) => cause),
    ]);
    expect(mockProviderDomainOverview422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveProviderDomainOverview422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockProviderDomainLimit422, liveProviderDomainLimit422] = await Promise.all([
      mockApiClient.getProviderDomainOverview({ limit: 51 }).catch((cause) => cause),
      live.getProviderDomainOverview({ limit: 51 }).catch((cause) => cause),
    ]);
    expect(mockProviderDomainLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveProviderDomainLimit422).toMatchObject({ status: 422, code: "validation_error" });

    // Both narrow the extension-domain snapshot identically to stats/feed and
    // reject invalid filters/page bounds with the same 422 envelope.
    expect(
      await live.getExtensionDomainOverview({ type: "ui", status: "enabled" }),
    ).toEqual(
      await mockApiClient.getExtensionDomainOverview({ type: "ui", status: "enabled" }),
    );
    const [mockExtensionDomainType422, liveExtensionDomainType422] = await Promise.all([
      mockApiClient.getExtensionDomainOverview({ type: "mystery" as never }).catch((cause) => cause),
      live.getExtensionDomainOverview({ type: "mystery" as never }).catch((cause) => cause),
    ]);
    expect(mockExtensionDomainType422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveExtensionDomainType422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockExtensionDomainLimit422, liveExtensionDomainLimit422] = await Promise.all([
      mockApiClient.getExtensionDomainOverview({ limit: 201 }).catch((cause) => cause),
      live.getExtensionDomainOverview({ limit: 201 }).catch((cause) => cause),
    ]);
    expect(mockExtensionDomainLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveExtensionDomainLimit422).toMatchObject({ status: 422, code: "validation_error" });

    // Both narrow the capability feed to an empty page and reject invalid
    // filters and page bounds with the same 422 envelope.
    expect(
      await live.getCapabilityFeed({ location: "local", status: "degraded" }),
    ).toEqual(
      await mockApiClient.getCapabilityFeed({ location: "local", status: "degraded" }),
    );
    const [mockCapabilityFeed422, liveCapabilityFeed422] = await Promise.all([
      mockApiClient.getCapabilityFeed({ status: "busy" as never }).catch((cause) => cause),
      live.getCapabilityFeed({ status: "busy" as never }).catch((cause) => cause),
    ]);
    expect(mockCapabilityFeed422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveCapabilityFeed422).toMatchObject({ status: 422, code: "validation_error" });

    // The capability-domain overview narrows its whole snapshot identically on
    // both transports and rejects invalid scopes/page bounds with the same 422.
    expect(
      await live.getCapabilityDomainOverview({ location: "cloud", status: "degraded", limit: 2 }),
    ).toEqual(
      await mockApiClient.getCapabilityDomainOverview({
        location: "cloud",
        status: "degraded",
        limit: 2,
      }),
    );
    const [mockCapabilityDomain422, liveCapabilityDomain422] = await Promise.all([
      mockApiClient
        .getCapabilityDomainOverview({ location: "moon" as never })
        .catch((cause) => cause),
      live.getCapabilityDomainOverview({ location: "moon" as never }).catch((cause) => cause),
    ]);
    expect(mockCapabilityDomain422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveCapabilityDomain422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockCapabilityDomainLimit422, liveCapabilityDomainLimit422] = await Promise.all([
      mockApiClient.getCapabilityDomainOverview({ limit: 51 }).catch((cause) => cause),
      live.getCapabilityDomainOverview({ limit: 51 }).catch((cause) => cause),
    ]);
    expect(mockCapabilityDomainLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveCapabilityDomainLimit422).toMatchObject({ status: 422, code: "validation_error" });

    // Both narrow the operation feed and reject invalid streaming filters and
    // page bounds with the same 422 envelope (empty provider scopes stay empty).
    expect(await live.getOperationFeed({ streaming: true })).toEqual(
      await mockApiClient.getOperationFeed({ streaming: true }),
    );
    expect(await live.getOperationFeed({ provider_id: "missing" })).toEqual(
      await mockApiClient.getOperationFeed({ provider_id: "missing" }),
    );
    const [mockOperationFeed422, liveOperationFeed422] = await Promise.all([
      mockApiClient.getOperationFeed({ streaming: "yes" as never }).catch((cause) => cause),
      live.getOperationFeed({ streaming: "yes" as never }).catch((cause) => cause),
    ]);
    expect(mockOperationFeed422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOperationFeed422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace operation board narrows rows/total/breakdowns identically on
    // both transports and rejects invalid filters/page bounds with the same 422.
    expect(await live.getWorkspaceOperations({ streaming: true })).toEqual(
      await mockApiClient.getWorkspaceOperations({ streaming: true }),
    );
    expect(await live.getWorkspaceOperations({ providerId: "missing" })).toEqual(
      await mockApiClient.getWorkspaceOperations({ providerId: "missing" }),
    );
    const [mockOperationBoard422, liveOperationBoard422] = await Promise.all([
      mockApiClient.getWorkspaceOperations({ limit: 0 }).catch((cause) => cause),
      live.getWorkspaceOperations({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockOperationBoard422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOperationBoard422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockOperationBoardFilter422, liveOperationBoardFilter422] = await Promise.all([
      mockApiClient.getWorkspaceOperations({ streaming: "yes" as never }).catch((cause) => cause),
      live.getWorkspaceOperations({ streaming: "yes" as never }).catch((cause) => cause),
    ]);
    expect(mockOperationBoardFilter422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOperationBoardFilter422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace pipeline board narrows rows/total/breakdowns identically on
    // both transports and rejects an invalid scope/page with the same 422/404.
    expect(await live.getWorkspacePipelines()).toEqual(
      await mockApiClient.getWorkspacePipelines(),
    );
    expect(await live.getWorkspacePipelines({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspacePipelines({ projectId: filmId }),
    );
    const unknownProject = "0b5c1e2a-1000-4000-8000-000000000099";
    const [mockPipelineBoard404, livePipelineBoard404] = await Promise.all([
      mockApiClient.getWorkspacePipelines({ projectId: unknownProject }).catch((cause) => cause),
      live.getWorkspacePipelines({ projectId: unknownProject }).catch((cause) => cause),
    ]);
    expect(mockPipelineBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(livePipelineBoard404).toMatchObject({ status: 404, code: "not_found" });
    const [mockPipelineBoard422, livePipelineBoard422] = await Promise.all([
      mockApiClient.getWorkspacePipelines({ limit: 0 }).catch((cause) => cause),
      live.getWorkspacePipelines({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockPipelineBoard422).toMatchObject({ status: 422, code: "validation_error" });
    expect(livePipelineBoard422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockPipelineBoardId422, livePipelineBoardId422] = await Promise.all([
      mockApiClient.getWorkspacePipelines({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspacePipelines({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockPipelineBoardId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(livePipelineBoardId422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace membership board narrows rows/total/breakdowns identically
    // on both transports, zero-fills an unknown org, and rejects an invalid
    // scope/page with the same 422 (C671).
    expect(await live.getWorkspaceMemberships()).toEqual(
      await mockApiClient.getWorkspaceMemberships(),
    );
    expect(await live.getWorkspaceMemberships({ orgId })).toEqual(
      await mockApiClient.getWorkspaceMemberships({ orgId }),
    );
    expect(await live.getWorkspaceMemberships({ role: "owner" })).toEqual(
      await mockApiClient.getWorkspaceMemberships({ role: "owner" }),
    );
    const unknownOrg = "0b5c1e2a-1000-4000-8000-000000000099";
    expect(await live.getWorkspaceMemberships({ orgId: unknownOrg })).toEqual(
      await mockApiClient.getWorkspaceMemberships({ orgId: unknownOrg }),
    );
    const [mockMembershipBoardLimit422, liveMembershipBoardLimit422] = await Promise.all([
      mockApiClient.getWorkspaceMemberships({ limit: 0 }).catch((cause) => cause),
      live.getWorkspaceMemberships({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockMembershipBoardLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveMembershipBoardLimit422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockMembershipBoardRole422, liveMembershipBoardRole422] = await Promise.all([
      mockApiClient.getWorkspaceMemberships({ role: "superuser" as never }).catch((cause) => cause),
      live.getWorkspaceMemberships({ role: "superuser" as never }).catch((cause) => cause),
    ]);
    expect(mockMembershipBoardRole422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveMembershipBoardRole422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockMembershipBoardId422, liveMembershipBoardId422] = await Promise.all([
      mockApiClient.getWorkspaceMemberships({ orgId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceMemberships({ orgId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockMembershipBoardId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveMembershipBoardId422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace search board narrows rows/total identically on both
    // transports, keeps by_kind whole-scope for a kind filter, 404s an unknown
    // project and rejects an invalid scope/page with the same 422 (C675).
    expect(await live.getWorkspaceSearch()).toEqual(await mockApiClient.getWorkspaceSearch());
    expect(await live.getWorkspaceSearch({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceSearch({ projectId: filmId }),
    );
    expect(await live.getWorkspaceSearch({ kind: "asset" })).toEqual(
      await mockApiClient.getWorkspaceSearch({ kind: "asset" }),
    );
    expect(await live.getWorkspaceSearch({ limit: 1 })).toEqual(
      await mockApiClient.getWorkspaceSearch({ limit: 1 }),
    );
    const missingSearchProject = "00000000-0000-4000-8000-000000000000";
    const [mockSearchBoard404, liveSearchBoard404] = await Promise.all([
      mockApiClient.getWorkspaceSearch({ projectId: missingSearchProject }).catch((cause) => cause),
      live.getWorkspaceSearch({ projectId: missingSearchProject }).catch((cause) => cause),
    ]);
    expect(mockSearchBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveSearchBoard404).toMatchObject({ status: 404, code: "not_found" });
    const [mockSearchBoardKind422, liveSearchBoardKind422] = await Promise.all([
      mockApiClient.getWorkspaceSearch({ kind: "bogus" as never }).catch((cause) => cause),
      live.getWorkspaceSearch({ kind: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockSearchBoardKind422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveSearchBoardKind422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockSearchBoardLimit422, liveSearchBoardLimit422] = await Promise.all([
      mockApiClient.getWorkspaceSearch({ limit: 0 }).catch((cause) => cause),
      live.getWorkspaceSearch({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockSearchBoardLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveSearchBoardLimit422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockSearchBoardId422, liveSearchBoardId422] = await Promise.all([
      mockApiClient.getWorkspaceSearch({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceSearch({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockSearchBoardId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveSearchBoardId422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace collaboration board narrows rows/total identically on both
    // transports, keeps by_state whole-scope for a signal filter, 404s an unknown
    // project and rejects an invalid scope/page with the same 422 (C680).
    expect(await live.getWorkspaceCollaboration()).toEqual(
      await mockApiClient.getWorkspaceCollaboration(),
    );
    expect(await live.getWorkspaceCollaboration({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceCollaboration({ projectId: filmId }),
    );
    expect(await live.getWorkspaceCollaboration({ signal: "comment" })).toEqual(
      await mockApiClient.getWorkspaceCollaboration({ signal: "comment" }),
    );
    expect(await live.getWorkspaceCollaboration({ limit: 1 })).toEqual(
      await mockApiClient.getWorkspaceCollaboration({ limit: 1 }),
    );
    const missingCollabProject = "00000000-0000-4000-8000-000000000000";
    const [mockCollabBoard404, liveCollabBoard404] = await Promise.all([
      mockApiClient.getWorkspaceCollaboration({ projectId: missingCollabProject }).catch((cause) => cause),
      live.getWorkspaceCollaboration({ projectId: missingCollabProject }).catch((cause) => cause),
    ]);
    expect(mockCollabBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveCollabBoard404).toMatchObject({ status: 404, code: "not_found" });
    const [mockCollabBoardSignal422, liveCollabBoardSignal422] = await Promise.all([
      mockApiClient.getWorkspaceCollaboration({ signal: "bogus" as never }).catch((cause) => cause),
      live.getWorkspaceCollaboration({ signal: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockCollabBoardSignal422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveCollabBoardSignal422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockCollabBoardLimit422, liveCollabBoardLimit422] = await Promise.all([
      mockApiClient.getWorkspaceCollaboration({ limit: 0 }).catch((cause) => cause),
      live.getWorkspaceCollaboration({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockCollabBoardLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveCollabBoardLimit422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockCollabBoardId422, liveCollabBoardId422] = await Promise.all([
      mockApiClient.getWorkspaceCollaboration({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceCollaboration({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockCollabBoardId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveCollabBoardId422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace timeline board narrows rows/total identically on both
    // transports, keeps by_kind whole-scope for a kind filter, 404s an unknown
    // project and rejects an invalid scope/page with the same 422 (C683).
    expect(await live.getWorkspaceTimeline()).toEqual(
      await mockApiClient.getWorkspaceTimeline(),
    );
    expect(await live.getWorkspaceTimeline({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceTimeline({ projectId: filmId }),
    );
    expect(await live.getWorkspaceTimeline({ kind: "asset" })).toEqual(
      await mockApiClient.getWorkspaceTimeline({ kind: "asset" }),
    );
    expect(await live.getWorkspaceTimeline({ limit: 1 })).toEqual(
      await mockApiClient.getWorkspaceTimeline({ limit: 1 }),
    );
    const missingTimelineProject = "00000000-0000-4000-8000-000000000000";
    const [mockTimelineBoard404, liveTimelineBoard404] = await Promise.all([
      mockApiClient.getWorkspaceTimeline({ projectId: missingTimelineProject }).catch((cause) => cause),
      live.getWorkspaceTimeline({ projectId: missingTimelineProject }).catch((cause) => cause),
    ]);
    expect(mockTimelineBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveTimelineBoard404).toMatchObject({ status: 404, code: "not_found" });
    const [mockTimelineBoardKind422, liveTimelineBoardKind422] = await Promise.all([
      mockApiClient.getWorkspaceTimeline({ kind: "bogus" as never }).catch((cause) => cause),
      live.getWorkspaceTimeline({ kind: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockTimelineBoardKind422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveTimelineBoardKind422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockTimelineBoardLimit422, liveTimelineBoardLimit422] = await Promise.all([
      mockApiClient.getWorkspaceTimeline({ limit: 0 }).catch((cause) => cause),
      live.getWorkspaceTimeline({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockTimelineBoardLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveTimelineBoardLimit422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockTimelineBoardId422, liveTimelineBoardId422] = await Promise.all([
      mockApiClient.getWorkspaceTimeline({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceTimeline({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockTimelineBoardId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveTimelineBoardId422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace orchestration board narrows rows/total identically on both
    // transports, keeps by_stage whole-scope for a kind filter, 404s an unknown
    // project and rejects an invalid scope/page with the same 422 (C686).
    expect(await live.getWorkspaceOrchestration()).toEqual(
      await mockApiClient.getWorkspaceOrchestration(),
    );
    expect(await live.getWorkspaceOrchestration({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceOrchestration({ projectId: filmId }),
    );
    expect(await live.getWorkspaceOrchestration({ kind: "plan" })).toEqual(
      await mockApiClient.getWorkspaceOrchestration({ kind: "plan" }),
    );
    expect(await live.getWorkspaceOrchestration({ limit: 1 })).toEqual(
      await mockApiClient.getWorkspaceOrchestration({ limit: 1 }),
    );
    const missingOrchestrationProject = "00000000-0000-4000-8000-000000000000";
    const [mockOrchestrationBoard404, liveOrchestrationBoard404] = await Promise.all([
      mockApiClient
        .getWorkspaceOrchestration({ projectId: missingOrchestrationProject })
        .catch((cause) => cause),
      live.getWorkspaceOrchestration({ projectId: missingOrchestrationProject }).catch((cause) => cause),
    ]);
    expect(mockOrchestrationBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveOrchestrationBoard404).toMatchObject({ status: 404, code: "not_found" });
    const [mockOrchestrationBoardKind422, liveOrchestrationBoardKind422] = await Promise.all([
      mockApiClient.getWorkspaceOrchestration({ kind: "bogus" as never }).catch((cause) => cause),
      live.getWorkspaceOrchestration({ kind: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockOrchestrationBoardKind422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOrchestrationBoardKind422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockOrchestrationBoardLimit422, liveOrchestrationBoardLimit422] = await Promise.all([
      mockApiClient.getWorkspaceOrchestration({ limit: 101 }).catch((cause) => cause),
      live.getWorkspaceOrchestration({ limit: 101 }).catch((cause) => cause),
    ]);
    expect(mockOrchestrationBoardLimit422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOrchestrationBoardLimit422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockOrchestrationBoardId422, liveOrchestrationBoardId422] = await Promise.all([
      mockApiClient.getWorkspaceOrchestration({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceOrchestration({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockOrchestrationBoardId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOrchestrationBoardId422).toMatchObject({ status: 422, code: "validation_error" });

    // The unified workspace calendar narrows days/breakdowns identically on both
    // transports, 404s an unknown project and rejects an invalid scope/page with
    // the same 422 (C690).
    expect(await live.getWorkspaceCalendar()).toEqual(await mockApiClient.getWorkspaceCalendar());
    expect(await live.getWorkspaceCalendar({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceCalendar({ projectId: filmId }),
    );
    expect(await live.getWorkspaceCalendar({ domain: "job" })).toEqual(
      await mockApiClient.getWorkspaceCalendar({ domain: "job" }),
    );
    expect(await live.getWorkspaceCalendar({ days: 1 })).toEqual(
      await mockApiClient.getWorkspaceCalendar({ days: 1 }),
    );
    const missingCalendarProject = "00000000-0000-4000-8000-000000000000";
    const [mockCalendar404, liveCalendar404] = await Promise.all([
      mockApiClient.getWorkspaceCalendar({ projectId: missingCalendarProject }).catch((cause) => cause),
      live.getWorkspaceCalendar({ projectId: missingCalendarProject }).catch((cause) => cause),
    ]);
    expect(mockCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveCalendar404).toMatchObject({ status: 404, code: "not_found" });
    const [mockCalendarDomain422, liveCalendarDomain422] = await Promise.all([
      mockApiClient.getWorkspaceCalendar({ domain: "bogus" as never }).catch((cause) => cause),
      live.getWorkspaceCalendar({ domain: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockCalendarDomain422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveCalendarDomain422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockCalendarDays422, liveCalendarDays422] = await Promise.all([
      mockApiClient.getWorkspaceCalendar({ days: 0 }).catch((cause) => cause),
      live.getWorkspaceCalendar({ days: 0 }).catch((cause) => cause),
    ]);
    expect(mockCalendarDays422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveCalendarDays422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockCalendarId422, liveCalendarId422] = await Promise.all([
      mockApiClient.getWorkspaceCalendar({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceCalendar({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockCalendarId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveCalendarId422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace stats rollup reads each headline from its own domain's
    // stats derivation on both transports, narrows identically and rejects an
    // invalid scope/domain with the same 404/422 envelopes (C698).
    expect(await live.getWorkspaceStats()).toEqual(await mockApiClient.getWorkspaceStats());
    expect(await live.getWorkspaceStats({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceStats({ projectId: filmId }),
    );
    expect(await live.getWorkspaceStats({ domain: "asset" })).toEqual(
      await mockApiClient.getWorkspaceStats({ domain: "asset" }),
    );
    expect(await live.getWorkspaceStats({ domain: "user", projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceStats({ domain: "user", projectId: filmId }),
    );
    const missingStatsProject = "00000000-0000-4000-8000-000000000000";
    const [mockWorkspaceStats404, liveWorkspaceStats404] = await Promise.all([
      mockApiClient.getWorkspaceStats({ projectId: missingStatsProject }).catch((cause) => cause),
      live.getWorkspaceStats({ projectId: missingStatsProject }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceStats404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveWorkspaceStats404).toMatchObject({ status: 404, code: "not_found" });
    const [mockWorkspaceStatsDomain422, liveWorkspaceStatsDomain422] = await Promise.all([
      mockApiClient.getWorkspaceStats({ domain: "bogus" as never }).catch((cause) => cause),
      live.getWorkspaceStats({ domain: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceStatsDomain422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceStatsDomain422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockWorkspaceStatsId422, liveWorkspaceStatsId422] = await Promise.all([
      mockApiClient.getWorkspaceStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceStatsId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceStatsId422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace domain directory reads each record/active-day count from
    // its own domain's stats/calendar derivations on both transports, narrows
    // identically and rejects an invalid scope/domain with the same 404/422.
    expect(await live.getWorkspaceDomains()).toEqual(await mockApiClient.getWorkspaceDomains());
    expect(await live.getWorkspaceDomains({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceDomains({ projectId: filmId }),
    );
    expect(await live.getWorkspaceDomains({ domain: "asset" })).toEqual(
      await mockApiClient.getWorkspaceDomains({ domain: "asset" }),
    );
    expect(await live.getWorkspaceDomains({ domain: "user", projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceDomains({ domain: "user", projectId: filmId }),
    );
    const missingDomainsProject = "00000000-0000-4000-8000-000000000000";
    const [mockWorkspaceDomains404, liveWorkspaceDomains404] = await Promise.all([
      mockApiClient.getWorkspaceDomains({ projectId: missingDomainsProject }).catch((cause) => cause),
      live.getWorkspaceDomains({ projectId: missingDomainsProject }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceDomains404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveWorkspaceDomains404).toMatchObject({ status: 404, code: "not_found" });
    const [mockWorkspaceDomainsDomain422, liveWorkspaceDomainsDomain422] = await Promise.all([
      mockApiClient.getWorkspaceDomains({ domain: "bogus" as never }).catch((cause) => cause),
      live.getWorkspaceDomains({ domain: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceDomainsDomain422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceDomainsDomain422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockWorkspaceDomainsId422, liveWorkspaceDomainsId422] = await Promise.all([
      mockApiClient.getWorkspaceDomains({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceDomains({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceDomainsId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceDomainsId422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace feed directory reads each total/newest-day from its own
    // domain's feed/calendar derivations on both transports, narrows identically
    // and rejects an invalid scope/domain with the same 404/422 envelope.
    expect(await live.getWorkspaceFeeds()).toEqual(await mockApiClient.getWorkspaceFeeds());
    expect(await live.getWorkspaceFeeds({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceFeeds({ projectId: filmId }),
    );
    expect(await live.getWorkspaceFeeds({ domain: "asset" })).toEqual(
      await mockApiClient.getWorkspaceFeeds({ domain: "asset" }),
    );
    expect(await live.getWorkspaceFeeds({ domain: "user", projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceFeeds({ domain: "user", projectId: filmId }),
    );
    const missingFeedsProject = "00000000-0000-4000-8000-000000000000";
    const [mockWorkspaceFeeds404, liveWorkspaceFeeds404] = await Promise.all([
      mockApiClient.getWorkspaceFeeds({ projectId: missingFeedsProject }).catch((cause) => cause),
      live.getWorkspaceFeeds({ projectId: missingFeedsProject }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceFeeds404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveWorkspaceFeeds404).toMatchObject({ status: 404, code: "not_found" });
    const [mockWorkspaceFeedsDomain422, liveWorkspaceFeedsDomain422] = await Promise.all([
      mockApiClient.getWorkspaceFeeds({ domain: "bogus" as never }).catch((cause) => cause),
      live.getWorkspaceFeeds({ domain: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceFeedsDomain422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceFeedsDomain422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockWorkspaceFeedsId422, liveWorkspaceFeedsId422] = await Promise.all([
      mockApiClient.getWorkspaceFeeds({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceFeeds({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceFeedsId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceFeedsId422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace peak directory reads each domain's busiest day from its own
    // calendar derivation on both transports, narrows identically and rejects an
    // invalid scope/domain with the same 404/422 envelope.
    expect(await live.getWorkspacePeaks()).toEqual(await mockApiClient.getWorkspacePeaks());
    expect(await live.getWorkspacePeaks({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspacePeaks({ projectId: filmId }),
    );
    expect(await live.getWorkspacePeaks({ domain: "asset" })).toEqual(
      await mockApiClient.getWorkspacePeaks({ domain: "asset" }),
    );
    expect(await live.getWorkspacePeaks({ domain: "user", projectId: filmId })).toEqual(
      await mockApiClient.getWorkspacePeaks({ domain: "user", projectId: filmId }),
    );
    const missingPeaksProject = "00000000-0000-4000-8000-000000000000";
    const [mockWorkspacePeaks404, liveWorkspacePeaks404] = await Promise.all([
      mockApiClient.getWorkspacePeaks({ projectId: missingPeaksProject }).catch((cause) => cause),
      live.getWorkspacePeaks({ projectId: missingPeaksProject }).catch((cause) => cause),
    ]);
    expect(mockWorkspacePeaks404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveWorkspacePeaks404).toMatchObject({ status: 404, code: "not_found" });
    const [mockWorkspacePeaksDomain422, liveWorkspacePeaksDomain422] = await Promise.all([
      mockApiClient.getWorkspacePeaks({ domain: "bogus" as never }).catch((cause) => cause),
      live.getWorkspacePeaks({ domain: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockWorkspacePeaksDomain422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspacePeaksDomain422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockWorkspacePeaksId422, liveWorkspacePeaksId422] = await Promise.all([
      mockApiClient.getWorkspacePeaks({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspacePeaks({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockWorkspacePeaksId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspacePeaksId422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace trend directory reads each domain's recent/prior activity from
    // its own calendar derivation on both transports, narrows identically and
    // rejects an invalid scope/window with the same 404/422 envelope.
    expect(await live.getWorkspaceTrends()).toEqual(await mockApiClient.getWorkspaceTrends());
    expect(await live.getWorkspaceTrends({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceTrends({ projectId: filmId }),
    );
    expect(await live.getWorkspaceTrends({ domain: "asset" })).toEqual(
      await mockApiClient.getWorkspaceTrends({ domain: "asset" }),
    );
    expect(await live.getWorkspaceTrends({ domain: "user", projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceTrends({ domain: "user", projectId: filmId }),
    );
    expect(await live.getWorkspaceTrends({ window: 7 })).toEqual(
      await mockApiClient.getWorkspaceTrends({ window: 7 }),
    );
    const missingTrendsProject = "00000000-0000-4000-8000-000000000000";
    const [mockWorkspaceTrends404, liveWorkspaceTrends404] = await Promise.all([
      mockApiClient.getWorkspaceTrends({ projectId: missingTrendsProject }).catch((cause) => cause),
      live.getWorkspaceTrends({ projectId: missingTrendsProject }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceTrends404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveWorkspaceTrends404).toMatchObject({ status: 404, code: "not_found" });
    const [mockWorkspaceTrendsDomain422, liveWorkspaceTrendsDomain422] = await Promise.all([
      mockApiClient.getWorkspaceTrends({ domain: "bogus" as never }).catch((cause) => cause),
      live.getWorkspaceTrends({ domain: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceTrendsDomain422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceTrendsDomain422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockWorkspaceTrendsId422, liveWorkspaceTrendsId422] = await Promise.all([
      mockApiClient.getWorkspaceTrends({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceTrends({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceTrendsId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceTrendsId422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockWorkspaceTrendsWindow422, liveWorkspaceTrendsWindow422] = await Promise.all([
      mockApiClient.getWorkspaceTrends({ window: 91 }).catch((cause) => cause),
      live.getWorkspaceTrends({ window: 91 }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceTrendsWindow422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceTrendsWindow422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace streak directory reads each domain's active days from its own
    // calendar derivation on both transports, narrows identically and rejects an
    // invalid scope/window with the same 404/422 envelope.
    expect(await live.getWorkspaceStreaks()).toEqual(await mockApiClient.getWorkspaceStreaks());
    expect(await live.getWorkspaceStreaks({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceStreaks({ projectId: filmId }),
    );
    expect(await live.getWorkspaceStreaks({ domain: "asset" })).toEqual(
      await mockApiClient.getWorkspaceStreaks({ domain: "asset" }),
    );
    expect(await live.getWorkspaceStreaks({ domain: "user", projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceStreaks({ domain: "user", projectId: filmId }),
    );
    expect(await live.getWorkspaceStreaks({ window: 30 })).toEqual(
      await mockApiClient.getWorkspaceStreaks({ window: 30 }),
    );
    const missingStreaksProject = "00000000-0000-4000-8000-000000000000";
    const [mockWorkspaceStreaks404, liveWorkspaceStreaks404] = await Promise.all([
      mockApiClient.getWorkspaceStreaks({ projectId: missingStreaksProject }).catch((cause) => cause),
      live.getWorkspaceStreaks({ projectId: missingStreaksProject }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceStreaks404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveWorkspaceStreaks404).toMatchObject({ status: 404, code: "not_found" });
    const [mockWorkspaceStreaksDomain422, liveWorkspaceStreaksDomain422] = await Promise.all([
      mockApiClient.getWorkspaceStreaks({ domain: "bogus" as never }).catch((cause) => cause),
      live.getWorkspaceStreaks({ domain: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceStreaksDomain422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceStreaksDomain422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockWorkspaceStreaksId422, liveWorkspaceStreaksId422] = await Promise.all([
      mockApiClient.getWorkspaceStreaks({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceStreaks({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceStreaksId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceStreaksId422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockWorkspaceStreaksWindow422, liveWorkspaceStreaksWindow422] = await Promise.all([
      mockApiClient.getWorkspaceStreaks({ window: 366 }).catch((cause) => cause),
      live.getWorkspaceStreaks({ window: 366 }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceStreaksWindow422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceStreaksWindow422).toMatchObject({ status: 422, code: "validation_error" });

    // The workspace weekday directory reads weighted daily counts from each
    // domain's canonical calendar on both transports, with identical filtering,
    // project scoping and shared 404/422 envelopes.
    expect(await live.getWorkspaceWeekdays()).toEqual(await mockApiClient.getWorkspaceWeekdays());
    expect(await live.getWorkspaceWeekdays({ projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceWeekdays({ projectId: filmId }),
    );
    expect(await live.getWorkspaceWeekdays({ domain: "asset" })).toEqual(
      await mockApiClient.getWorkspaceWeekdays({ domain: "asset" }),
    );
    expect(await live.getWorkspaceWeekdays({ domain: "user", projectId: filmId })).toEqual(
      await mockApiClient.getWorkspaceWeekdays({ domain: "user", projectId: filmId }),
    );
    expect(await live.getWorkspaceWeekdays({ window: 30 })).toEqual(
      await mockApiClient.getWorkspaceWeekdays({ window: 30 }),
    );
    const [mockWorkspaceWeekdays404, liveWorkspaceWeekdays404] = await Promise.all([
      mockApiClient.getWorkspaceWeekdays({ projectId: missingStreaksProject }).catch((cause) => cause),
      live.getWorkspaceWeekdays({ projectId: missingStreaksProject }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceWeekdays404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveWorkspaceWeekdays404).toMatchObject({ status: 404, code: "not_found" });
    const [mockWorkspaceWeekdaysDomain422, liveWorkspaceWeekdaysDomain422] = await Promise.all([
      mockApiClient.getWorkspaceWeekdays({ domain: "bogus" as never }).catch((cause) => cause),
      live.getWorkspaceWeekdays({ domain: "bogus" as never }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceWeekdaysDomain422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceWeekdaysDomain422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockWorkspaceWeekdaysId422, liveWorkspaceWeekdaysId422] = await Promise.all([
      mockApiClient.getWorkspaceWeekdays({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceWeekdays({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceWeekdaysId422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceWeekdaysId422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockWorkspaceWeekdaysWindow422, liveWorkspaceWeekdaysWindow422] = await Promise.all([
      mockApiClient.getWorkspaceWeekdays({ window: 366 }).catch((cause) => cause),
      live.getWorkspaceWeekdays({ window: 366 }).catch((cause) => cause),
    ]);
    expect(mockWorkspaceWeekdaysWindow422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveWorkspaceWeekdaysWindow422).toMatchObject({ status: 422, code: "validation_error" });

    // The operation-domain overview narrows the whole snapshot identically on
    // both transports and rejects invalid filters/page bounds with the same 422.
    expect(await live.getOperationDomainOverview({ streaming: true })).toEqual(
      await mockApiClient.getOperationDomainOverview({ streaming: true }),
    );
    expect(await live.getOperationDomainOverview({ provider_id: "missing" })).toEqual(
      await mockApiClient.getOperationDomainOverview({ provider_id: "missing" }),
    );
    const [mockOperationOverview422, liveOperationOverview422] = await Promise.all([
      mockApiClient.getOperationDomainOverview({ streaming: "yes" as never }).catch((cause) => cause),
      live.getOperationDomainOverview({ streaming: "yes" as never }).catch((cause) => cause),
    ]);
    expect(mockOperationOverview422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveOperationOverview422).toMatchObject({ status: 422, code: "validation_error" });

    // Both zero-fill an empty extension-stats filter and reject invalid filters
    // with the same 422 envelope.
    expect(await live.getExtensionStats({ type: "bundle" })).toEqual(
      await mockApiClient.getExtensionStats({ type: "bundle" }),
    );
    const [mockExtensionStats422, liveExtensionStats422] = await Promise.all([
      mockApiClient.getExtensionStats({ type: "mystery" as never }).catch((cause) => cause),
      live.getExtensionStats({ type: "mystery" as never }).catch((cause) => cause),
    ]);
    expect(mockExtensionStats422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveExtensionStats422).toMatchObject({ status: 422, code: "validation_error" });

    // Both narrow the extension feed to an empty page and reject invalid filters
    // and page bounds with the same 422 envelope.
    expect(await live.getExtensionFeed({ type: "bundle", status: "enabled" })).toEqual(
      await mockApiClient.getExtensionFeed({ type: "bundle", status: "enabled" }),
    );
    const [mockExtensionFeed422, liveExtensionFeed422] = await Promise.all([
      mockApiClient.getExtensionFeed({ limit: 0 }).catch((cause) => cause),
      live.getExtensionFeed({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockExtensionFeed422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveExtensionFeed422).toMatchObject({ status: 422, code: "validation_error" });

    // Both narrow the extension calendar to an empty page and reject invalid
    // filters and page bounds with the same 422 envelope.
    expect(await live.getExtensionCalendar({ type: "bundle", status: "enabled" })).toEqual(
      await mockApiClient.getExtensionCalendar({ type: "bundle", status: "enabled" }),
    );
    for (const bad of [
      { type: "mystery" as never },
      { status: "superuser" as never },
      { limit: 0 },
      { limit: 366 },
    ]) {
      const [mockExtensionCalendar422, liveExtensionCalendar422] = await Promise.all([
        mockApiClient.getExtensionCalendar(bad).catch((cause) => cause),
        live.getExtensionCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockExtensionCalendar422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveExtensionCalendar422).toMatchObject({ status: 422, code: "validation_error" });
    }

    // Both resolve an unknown impact root to undefined.
    expect(await live.getAssetImpact(missingId)).toEqual(
      await mockApiClient.getAssetImpact(missingId),
    );

    // Both reject an out-of-range tag limit and impact depth identically.
    const [mockTagErr, liveTagErr] = await Promise.all([
      mockApiClient.getTags({ limit: 0 }).catch((cause) => cause),
      live.getTags({ limit: 0 }).catch((cause) => cause),
    ]);
    expect(mockTagErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveTagErr).toMatchObject({ status: 422, code: "validation_error" });
    // Both reject a malformed tag-stats project id with the same 422 envelope.
    const [mockTagStatsErr, liveTagStatsErr] = await Promise.all([
      mockApiClient.getTagStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getTagStats({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockTagStatsErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveTagStatsErr).toMatchObject({ status: 422, code: "validation_error" });
    // Both reject a malformed tag-calendar project id / out-of-range limit with
    // the same 422 envelope, and an unknown project with the same 404 (C573).
    for (const bad of [
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 366 },
    ]) {
      const [mockTagCalendarErr, liveTagCalendarErr] = await Promise.all([
        mockApiClient.getTagCalendar(bad).catch((cause) => cause),
        live.getTagCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockTagCalendarErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveTagCalendarErr).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockTagCalendar404, liveTagCalendar404] = await Promise.all([
      mockApiClient.getTagCalendar({ projectId: "00000000-0000-4000-8000-000000000000" }).catch((cause) => cause),
      live.getTagCalendar({ projectId: "00000000-0000-4000-8000-000000000000" }).catch((cause) => cause),
    ]);
    expect(mockTagCalendar404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveTagCalendar404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject a malformed workspace-health project id with the shared 422
    // envelope, and an unknown project with the shared 404 (C577).
    const [mockHealth422, liveHealth422] = await Promise.all([
      mockApiClient.getWorkspaceHealth({ projectId: "not-a-uuid" }).catch((cause) => cause),
      live.getWorkspaceHealth({ projectId: "not-a-uuid" }).catch((cause) => cause),
    ]);
    expect(mockHealth422).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveHealth422).toMatchObject({ status: 422, code: "validation_error" });
    const [mockHealth404, liveHealth404] = await Promise.all([
      mockApiClient.getWorkspaceHealth({ projectId: "00000000-0000-4000-8000-000000000000" }).catch((cause) => cause),
      live.getWorkspaceHealth({ projectId: "00000000-0000-4000-8000-000000000000" }).catch((cause) => cause),
    ]);
    expect(mockHealth404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveHealth404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject a malformed workspace-overview project id / out-of-range
    // recent limit with the same 422 envelope, and an unknown project with the
    // same 404 (C581).
    for (const bad of [
      { projectId: "not-a-uuid" },
      { recentLimit: 0 },
      { recentLimit: 51 },
      { recentLimit: 1.5 },
    ]) {
      const [mockOverview422, liveOverview422] = await Promise.all([
        mockApiClient.getWorkspaceOverview(bad).catch((cause) => cause),
        live.getWorkspaceOverview(bad).catch((cause) => cause),
      ]);
      expect(mockOverview422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveOverview422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockOverview404, liveOverview404] = await Promise.all([
      mockApiClient.getWorkspaceOverview({ projectId: "00000000-0000-4000-8000-000000000000" }).catch((cause) => cause),
      live.getWorkspaceOverview({ projectId: "00000000-0000-4000-8000-000000000000" }).catch((cause) => cause),
    ]);
    expect(mockOverview404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveOverview404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject an invalid workspace-project-board lifecycle status or
    // out-of-range limit with the same 422 envelope (C585).
    for (const bad of [
      { status: "unknown" as "active" },
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
    ]) {
      const [mockBoard422, liveBoard422] = await Promise.all([
        mockApiClient.getWorkspaceProjectBoard(bad).catch((cause) => cause),
        live.getWorkspaceProjectBoard(bad).catch((cause) => cause),
      ]);
      expect(mockBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    // Both reject an invalid workspace-asset-board type/status, malformed
    // project id or out-of-range limit with the same 422 envelope (C588), and an
    // unknown project with the same 404.
    for (const bad of [
      { type: "unknown" as "image" },
      { status: "unknown" as "ready" },
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
    ]) {
      const [mockAssetBoard422, liveAssetBoard422] = await Promise.all([
        mockApiClient.getWorkspaceAssetBoard(bad).catch((cause) => cause),
        live.getWorkspaceAssetBoard(bad).catch((cause) => cause),
      ]);
      expect(mockAssetBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveAssetBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockAssetBoard404, liveAssetBoard404] = await Promise.all([
      mockApiClient
        .getWorkspaceAssetBoard({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getWorkspaceAssetBoard({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockAssetBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveAssetBoard404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject an invalid workspace-job-board status, malformed project id
    // or out-of-range limit with the same 422 envelope (C588), and an unknown
    // project with the same 404.
    for (const bad of [
      { status: "unknown" as "running" },
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
    ]) {
      const [mockJobBoard422, liveJobBoard422] = await Promise.all([
        mockApiClient.getWorkspaceJobBoard(bad).catch((cause) => cause),
        live.getWorkspaceJobBoard(bad).catch((cause) => cause),
      ]);
      expect(mockJobBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveJobBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockJobBoard404, liveJobBoard404] = await Promise.all([
      mockApiClient
        .getWorkspaceJobBoard({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getWorkspaceJobBoard({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockJobBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveJobBoard404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject an invalid workspace-conversation-board role, malformed project
    // id or out-of-range limit with the same 422 envelope, and an unknown project
    // with the same 404.
    for (const bad of [
      { role: "narrator" as "user" },
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
    ]) {
      const [mockConvBoard422, liveConvBoard422] = await Promise.all([
        mockApiClient.getWorkspaceConversationBoard(bad).catch((cause) => cause),
        live.getWorkspaceConversationBoard(bad).catch((cause) => cause),
      ]);
      expect(mockConvBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveConvBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockConvBoard404, liveConvBoard404] = await Promise.all([
      mockApiClient
        .getWorkspaceConversationBoard({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getWorkspaceConversationBoard({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockConvBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveConvBoard404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject an invalid workspace-comment-board reference, malformed project
    // id or out-of-range limit with the same 422 envelope, and an unknown project
    // with the same 404.
    for (const bad of [
      { reference: "narrator" as "asset" },
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
    ]) {
      const [mockCommentBoard422, liveCommentBoard422] = await Promise.all([
        mockApiClient.getWorkspaceCommentBoard(bad).catch((cause) => cause),
        live.getWorkspaceCommentBoard(bad).catch((cause) => cause),
      ]);
      expect(mockCommentBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveCommentBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockCommentBoard404, liveCommentBoard404] = await Promise.all([
      mockApiClient
        .getWorkspaceCommentBoard({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getWorkspaceCommentBoard({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockCommentBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveCommentBoard404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject an invalid workspace-upload-board status, malformed project id
    // or out-of-range limit with the same 422 envelope, and an unknown project
    // with the same 404.
    for (const bad of [
      { status: "archived" as "complete" },
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
    ]) {
      const [mockUploadBoard422, liveUploadBoard422] = await Promise.all([
        mockApiClient.getWorkspaceUploadBoard(bad).catch((cause) => cause),
        live.getWorkspaceUploadBoard(bad).catch((cause) => cause),
      ]);
      expect(mockUploadBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveUploadBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockUploadBoard404, liveUploadBoard404] = await Promise.all([
      mockApiClient
        .getWorkspaceUploadBoard({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getWorkspaceUploadBoard({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockUploadBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveUploadBoard404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject a malformed publish-board type/project id/out-of-range limit
    // with the same 422 envelope and an unknown project with the same 404.
    for (const bad of [
      { type: "not-a-type" as "image" },
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
    ]) {
      const [mockPublishBoard422, livePublishBoard422] = await Promise.all([
        mockApiClient.getWorkspacePublishBoard(bad).catch((cause) => cause),
        live.getWorkspacePublishBoard(bad).catch((cause) => cause),
      ]);
      expect(mockPublishBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(livePublishBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockPublishBoard404, livePublishBoard404] = await Promise.all([
      mockApiClient
        .getWorkspacePublishBoard({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getWorkspacePublishBoard({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockPublishBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(livePublishBoard404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject a malformed event-board type/project id/out-of-range limit with
    // the same 422 envelope and an unknown project with the same 404.
    for (const bad of [
      { type: "not-a-type" as "status" },
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
    ]) {
      const [mockEventBoard422, liveEventBoard422] = await Promise.all([
        mockApiClient.getWorkspaceEvents(bad).catch((cause) => cause),
        live.getWorkspaceEvents(bad).catch((cause) => cause),
      ]);
      expect(mockEventBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveEventBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockEventBoard404, liveEventBoard404] = await Promise.all([
      mockApiClient
        .getWorkspaceEvents({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getWorkspaceEvents({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockEventBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveEventBoard404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject a malformed version-board project id/out-of-range limit with
    // the same 422 envelope and an unknown project with the same 404.
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 101 }, { limit: 1.5 }]) {
      const [mockVersionBoard422, liveVersionBoard422] = await Promise.all([
        mockApiClient.getWorkspaceVersions(bad).catch((cause) => cause),
        live.getWorkspaceVersions(bad).catch((cause) => cause),
      ]);
      expect(mockVersionBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveVersionBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockVersionBoard404, liveVersionBoard404] = await Promise.all([
      mockApiClient
        .getWorkspaceVersions({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getWorkspaceVersions({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockVersionBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveVersionBoard404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject a malformed lineage-board project id/out-of-range limit with the
    // same 422 envelope and an unknown project with the same 404.
    for (const bad of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 101 }, { limit: 1.5 }]) {
      const [mockLineageBoard422, liveLineageBoard422] = await Promise.all([
        mockApiClient.getWorkspaceLineage(bad).catch((cause) => cause),
        live.getWorkspaceLineage(bad).catch((cause) => cause),
      ]);
      expect(mockLineageBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveLineageBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockLineageBoard404, liveLineageBoard404] = await Promise.all([
      mockApiClient
        .getWorkspaceLineage({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getWorkspaceLineage({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockLineageBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveLineageBoard404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject a malformed activity-board kind/project id/out-of-range limit
    // with the same 422 envelope and an unknown project with the same 404.
    for (const bad of [
      { kind: "not-a-kind" as "job" },
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
    ]) {
      const [mockActivityBoard422, liveActivityBoard422] = await Promise.all([
        mockApiClient.getWorkspaceActivity(bad).catch((cause) => cause),
        live.getWorkspaceActivity(bad).catch((cause) => cause),
      ]);
      expect(mockActivityBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveActivityBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockActivityBoard404, liveActivityBoard404] = await Promise.all([
      mockApiClient
        .getWorkspaceActivity({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getWorkspaceActivity({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockActivityBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveActivityBoard404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject a malformed message-board role/project id/out-of-range limit with
    // the same 422 envelope and an unknown project with the same 404.
    for (const bad of [
      { role: "not-a-role" as "user" },
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
    ]) {
      const [mockMessageBoard422, liveMessageBoard422] = await Promise.all([
        mockApiClient.getWorkspaceMessages(bad).catch((cause) => cause),
        live.getWorkspaceMessages(bad).catch((cause) => cause),
      ]);
      expect(mockMessageBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveMessageBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockMessageBoard404, liveMessageBoard404] = await Promise.all([
      mockApiClient
        .getWorkspaceMessages({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getWorkspaceMessages({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockMessageBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveMessageBoard404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject an invalid retry-board status / malformed project id /
    // out-of-range limit with the same 422 envelope, and an unknown project with
    // the same 404 (C631).
    for (const bad of [
      { status: "not-a-status" as "failed" },
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 101 },
      { limit: 1.5 },
    ]) {
      const [mockRetryBoard422, liveRetryBoard422] = await Promise.all([
        mockApiClient.getWorkspaceRetries(bad).catch((cause) => cause),
        live.getWorkspaceRetries(bad).catch((cause) => cause),
      ]);
      expect(mockRetryBoard422).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveRetryBoard422).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockRetryBoard404, liveRetryBoard404] = await Promise.all([
      mockApiClient
        .getWorkspaceRetries({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getWorkspaceRetries({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockRetryBoard404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveRetryBoard404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject a malformed tag-feed project id / out-of-range limit with the
    // same 422 envelope, and an unknown project with the same 404 (C325).
    for (const bad of [
      { projectId: "not-a-uuid" },
      { limit: 0 },
      { limit: 201 },
    ]) {
      const [mockTagFeedErr, liveTagFeedErr] = await Promise.all([
        mockApiClient.getTagFeed(bad).catch((cause) => cause),
        live.getTagFeed(bad).catch((cause) => cause),
      ]);
      expect(mockTagFeedErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveTagFeedErr).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockTagFeed404, liveTagFeed404] = await Promise.all([
      mockApiClient.getTagFeed({ projectId: "00000000-0000-4000-8000-000000000000" }).catch((cause) => cause),
      live.getTagFeed({ projectId: "00000000-0000-4000-8000-000000000000" }).catch((cause) => cause),
    ]);
    expect(mockTagFeed404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveTagFeed404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject a malformed tag-domain-overview project id / out-of-range
    // recent limit with the same 422 envelope, and an unknown project with the
    // same 404 (C509).
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockTagDomainErr, liveTagDomainErr] = await Promise.all([
        mockApiClient.getTagDomainOverview(bad).catch((cause) => cause),
        live.getTagDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockTagDomainErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveTagDomainErr).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockTagDomain404, liveTagDomain404] = await Promise.all([
      mockApiClient
        .getTagDomainOverview({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getTagDomainOverview({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockTagDomain404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveTagDomain404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject a malformed activity-domain-overview project id / out-of-range
    // recent limit with the same 422 envelope, and an unknown project with the
    // same 404 (C513).
    for (const bad of [{ projectId: "not-a-uuid" }, { recentLimit: 0 }, { recentLimit: 51 }]) {
      const [mockActivityDomainErr, liveActivityDomainErr] = await Promise.all([
        mockApiClient.getActivityDomainOverview(bad).catch((cause) => cause),
        live.getActivityDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockActivityDomainErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveActivityDomainErr).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockActivityDomain404, liveActivityDomain404] = await Promise.all([
      mockApiClient
        .getActivityDomainOverview({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
      live
        .getActivityDomainOverview({ projectId: "00000000-0000-4000-8000-000000000000" })
        .catch((cause) => cause),
    ]);
    expect(mockActivityDomain404).toMatchObject({ status: 404, code: "not_found" });
    expect(liveActivityDomain404).toMatchObject({ status: 404, code: "not_found" });
    // Both reject a malformed message-calendar conversation/project id, an
    // invalid role or an out-of-range day limit with the same 422 envelope (C414).
    for (const bad of [
      { conversationId: "not-a-uuid" },
      { projectId: "not-a-uuid" },
      { role: "author" as never },
      { limit: 0 },
      { limit: 366 },
    ]) {
      const [mockMessageCalendarErr, liveMessageCalendarErr] = await Promise.all([
        mockApiClient.getMessageCalendar(bad).catch((cause) => cause),
        live.getMessageCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockMessageCalendarErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveMessageCalendarErr).toMatchObject({ status: 422, code: "validation_error" });
    }
    // Both reject a malformed event-calendar project id, an unknown event type
    // or an out-of-range day limit with the same 422 envelope (C418).
    for (const bad of [
      { projectId: "not-a-uuid" },
      { type: "bogus" as never },
      { limit: 0 },
      { limit: 366 },
    ]) {
      const [mockEventCalendarErr, liveEventCalendarErr] = await Promise.all([
        mockApiClient.getEventCalendar(bad).catch((cause) => cause),
        live.getEventCalendar(bad).catch((cause) => cause),
      ]);
      expect(mockEventCalendarErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveEventCalendarErr).toMatchObject({ status: 422, code: "validation_error" });
    }
    // Both reject a malformed message-feed conversation/project id, an invalid
    // role or an out-of-range limit with the same 422 envelope (C329).
    for (const bad of [
      { conversationId: "not-a-uuid" },
      { projectId: "not-a-uuid" },
      { role: "author" as never },
      { limit: 0 },
      { limit: 201 },
    ]) {
      const [mockMessageFeedErr, liveMessageFeedErr] = await Promise.all([
        mockApiClient.getMessageFeed(bad).catch((cause) => cause),
        live.getMessageFeed(bad).catch((cause) => cause),
      ]);
      expect(mockMessageFeedErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveMessageFeedErr).toMatchObject({ status: 422, code: "validation_error" });
    }
    // Both reject a malformed message-stats conversation/project id, an invalid
    // role/status with the same 422 envelope (C333).
    for (const bad of [
      { conversationId: "not-a-uuid" },
      { projectId: "not-a-uuid" },
      { role: "author" as never },
      { status: "done" as never },
    ]) {
      const [mockMessageStatsErr, liveMessageStatsErr] = await Promise.all([
        mockApiClient.getMessageStats(bad).catch((cause) => cause),
        live.getMessageStats(bad).catch((cause) => cause),
      ]);
      expect(mockMessageStatsErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveMessageStatsErr).toMatchObject({ status: 422, code: "validation_error" });
    }
    // Both reject a malformed message-domain-overview conversation/project id,
    // an invalid role and an out-of-range recent limit with the same 422 envelope
    // (C560), then surface the specific 404 codes for unknown scopes.
    for (const bad of [
      { conversationId: "not-a-uuid" },
      { projectId: "not-a-uuid" },
      { role: "author" as never },
      { recentLimit: 0 },
      { recentLimit: 51 },
    ]) {
      const [mockOverviewErr, liveOverviewErr] = await Promise.all([
        mockApiClient.getMessageDomainOverview(bad).catch((cause) => cause),
        live.getMessageDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockOverviewErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveOverviewErr).toMatchObject({ status: 422, code: "validation_error" });
    }
    await expect(
      mockApiClient.getMessageDomainOverview({ conversationId: missingId }),
    ).rejects.toMatchObject({ status: 404, code: "conversation_not_found" });
    await expect(live.getMessageDomainOverview({ conversationId: missingId })).rejects.toMatchObject({
      status: 404,
      code: "conversation_not_found",
    });
    // Both reject a malformed membership-overview org id, invalid role or
    // out-of-range recent limit with the same 422 envelope; an unknown-but-valid
    // org yields a zero-filled snapshot on both transports (never a 404).
    for (const bad of [
      { orgId: "not-a-uuid" },
      { role: "superuser" as never },
      { recentLimit: 0 },
      { recentLimit: 51 },
    ]) {
      const [mockOverviewErr, liveOverviewErr] = await Promise.all([
        mockApiClient.getMembershipDomainOverview(bad).catch((cause) => cause),
        live.getMembershipDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockOverviewErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveOverviewErr).toMatchObject({ status: 422, code: "validation_error" });
    }
    expect(await live.getMembershipDomainOverview({ orgId: missingId })).toEqual(
      await mockApiClient.getMembershipDomainOverview({ orgId: missingId }),
    );
    // Both reject a malformed timeline-domain-overview project id / invalid kind
    // / out-of-range recent limit with the same 422 envelope, and an unknown
    // project with the shared 404 (C570).
    for (const bad of [
      { projectId: "not-a-uuid" },
      { kind: "bogus" as never },
      { recentLimit: 0 },
      { recentLimit: 51 },
    ]) {
      const [mockTimelineOverviewErr, liveTimelineOverviewErr] = await Promise.all([
        mockApiClient.getTimelineDomainOverview(bad).catch((cause) => cause),
        live.getTimelineDomainOverview(bad).catch((cause) => cause),
      ]);
      expect(mockTimelineOverviewErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveTimelineOverviewErr).toMatchObject({ status: 422, code: "validation_error" });
    }
    const [mockTimelineOverview404, liveTimelineOverview404] = await Promise.all([
      mockApiClient.getTimelineDomainOverview({ projectId: missingId }).catch((cause) => cause),
      live.getTimelineDomainOverview({ projectId: missingId }).catch((cause) => cause),
    ]);
    expect(mockTimelineOverview404).toMatchObject({ status: 404 });
    expect(liveTimelineOverview404).toMatchObject({ status: 404 });
    // Both reject a malformed tag-overview project id / out-of-range recent
    // limit with the same 422 envelope, and normalize both 404s to undefined.
    for (const bad of [
      { projectId: "not-a-uuid" },
      { recentLimit: 0 },
      { recentLimit: 51 },
    ]) {
      const [mockTagOverviewErr, liveTagOverviewErr] = await Promise.all([
        mockApiClient.getTagOverview(tagOverviewTag, bad).catch((cause) => cause),
        live.getTagOverview(tagOverviewTag, bad).catch((cause) => cause),
      ]);
      expect(mockTagOverviewErr).toMatchObject({ status: 422, code: "validation_error" });
      expect(liveTagOverviewErr).toMatchObject({ status: 422, code: "validation_error" });
    }
    expect(await live.getTagOverview(tagOverviewTag, { projectId: missingId })).toBeUndefined();
    expect(
      await mockApiClient.getTagOverview(tagOverviewTag, { projectId: missingId }),
    ).toBeUndefined();
    const [mockImpactErr, liveImpactErr] = await Promise.all([
      mockApiClient.getAssetImpact(impactRootId, { maxDepth: 0 }).catch((cause) => cause),
      live.getAssetImpact(impactRootId, { maxDepth: 0 }).catch((cause) => cause),
    ]);
    expect(mockImpactErr).toMatchObject({ status: 422, code: "validation_error" });
    expect(liveImpactErr).toMatchObject({ status: 422, code: "validation_error" });
    // Message-calendar parity checks add scoped/limited/role + 404/422 probes to
    // this test (C414); raise the safety cap in step with the extra latency.
  }, 120_000);

  it("still normalizes a backend failure into an ApiError in live mode", async () => {
    const failing: ApiClient = createHttpApiClient("http://localhost:8000", {
      fetchImpl: (async () =>
        jsonResponse({ error: { code: "internal_error", message: "boom" } }, 500)) as typeof fetch,
    });
    await expect(failing.listProjects()).rejects.toMatchObject({
      status: 500,
      code: "internal_error",
      message: "boom",
    });
  });

  it("keeps the single timeline-entry overview validation in lockstep", async () => {
    expect(await live.getTimelineOverview(timelineOverviewKey)).toEqual(
      await mockApiClient.getTimelineOverview(timelineOverviewKey),
    );
    expect(await live.getTimelineOverview(timelineOverviewKey, { recentLimit: 1 })).toEqual(
      await mockApiClient.getTimelineOverview(timelineOverviewKey, { recentLimit: 1 }),
    );
    // Both transports normalize a well-formed unknown key to `undefined`.
    expect(await live.getTimelineOverview(missingTimelineEntryKey)).toBeUndefined();
    expect(await mockApiClient.getTimelineOverview(missingTimelineEntryKey)).toBeUndefined();

    // Malformed composite keys and out-of-range page bounds surface the same
    // shared 422 envelope on both transports.
    for (const key of ["not-a-key", `bogus:${filmId}`]) {
      const liveError = await live.getTimelineOverview(key).catch((cause) => cause);
      const mockError = await mockApiClient.getTimelineOverview(key).catch((cause) => cause);
      expect(liveError).toMatchObject({ status: 422, code: "validation_error" });
      expect(mockError).toMatchObject({ status: 422, code: "validation_error" });
    }
    const liveLimitError = await live
      .getTimelineOverview(timelineOverviewKey, { recentLimit: 0 })
      .catch((cause) => cause);
    const mockLimitError = await mockApiClient
      .getTimelineOverview(timelineOverviewKey, { recentLimit: 0 })
      .catch((cause) => cause);
    expect(liveLimitError).toMatchObject({ status: 422, code: "validation_error" });
    expect(mockLimitError).toMatchObject({ status: 422, code: "validation_error" });
  });

  it("keeps the activity calendar validation in lockstep", async () => {
    expect(await live.getActivityCalendar()).toEqual(await mockApiClient.getActivityCalendar());
    expect(await live.getActivityCalendar({ projectId: filmId, limit: 2 })).toEqual(
      await mockApiClient.getActivityCalendar({ projectId: filmId, limit: 2 }),
    );
    // A well-formed unknown project 404s and a malformed id / out-of-range page
    // surface the same shared envelopes on both transports.
    const missing = "00000000-0000-4000-8000-000000000000";
    const [mockMissing, liveMissing] = await Promise.all([
      mockApiClient.getActivityCalendar({ projectId: missing }).catch((cause) => cause),
      live.getActivityCalendar({ projectId: missing }).catch((cause) => cause),
    ]);
    expect(mockMissing).toMatchObject({ status: 404, code: "not_found" });
    expect(liveMissing).toMatchObject({ status: 404, code: "not_found" });
    for (const options of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 366 }]) {
      const liveError = await live.getActivityCalendar(options).catch((cause) => cause);
      const mockError = await mockApiClient.getActivityCalendar(options).catch((cause) => cause);
      expect(liveError).toMatchObject({ status: 422, code: "validation_error" });
      expect(mockError).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it("keeps the job calendar validation in lockstep", async () => {
    expect(await live.getJobCalendar()).toEqual(await mockApiClient.getJobCalendar());
    expect(await live.getJobCalendar({ projectId: filmId, status: "failed", limit: 2 })).toEqual(
      await mockApiClient.getJobCalendar({ projectId: filmId, status: "failed", limit: 2 }),
    );
    // A well-formed unknown project 404s and a malformed id/status/out-of-range
    // page surface the same shared envelopes on both transports.
    const missing = "00000000-0000-4000-8000-000000000000";
    const [mockMissing, liveMissing] = await Promise.all([
      mockApiClient.getJobCalendar({ projectId: missing }).catch((cause) => cause),
      live.getJobCalendar({ projectId: missing }).catch((cause) => cause),
    ]);
    expect(mockMissing).toMatchObject({ status: 404, code: "not_found" });
    expect(liveMissing).toMatchObject({ status: 404, code: "not_found" });
    for (const options of [
      { projectId: "not-a-uuid" },
      { status: "unknown" as never },
      { limit: 0 },
      { limit: 366 },
    ]) {
      const liveError = await live.getJobCalendar(options).catch((cause) => cause);
      const mockError = await mockApiClient.getJobCalendar(options).catch((cause) => cause);
      expect(liveError).toMatchObject({ status: 422, code: "validation_error" });
      expect(mockError).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it("keeps the project calendar validation in lockstep", async () => {
    expect(await live.getProjectCalendar()).toEqual(await mockApiClient.getProjectCalendar());
    expect(
      await live.getProjectCalendar({ orgId, lifecycle: "active", limit: 2 }),
    ).toEqual(await mockApiClient.getProjectCalendar({ orgId, lifecycle: "active", limit: 2 }));
    // An unknown-but-valid org yields a zero-filled calendar (never a 404) on
    // both transports; a malformed id/lifecycle/out-of-range page surfaces the
    // same shared 422 envelope.
    const unknownOrg = "00000000-0000-4000-8000-000000000000";
    expect(await live.getProjectCalendar({ orgId: unknownOrg })).toEqual(
      await mockApiClient.getProjectCalendar({ orgId: unknownOrg }),
    );
    for (const options of [
      { orgId: "not-a-uuid" },
      { lifecycle: "paused" as never },
      { limit: 0 },
      { limit: 366 },
    ]) {
      const liveError = await live.getProjectCalendar(options).catch((cause) => cause);
      const mockError = await mockApiClient.getProjectCalendar(options).catch((cause) => cause);
      expect(liveError).toMatchObject({ status: 422, code: "validation_error" });
      expect(mockError).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it("keeps the comment calendar validation in lockstep", async () => {
    expect(await live.getCommentCalendar()).toEqual(await mockApiClient.getCommentCalendar());
    expect(
      await live.getCommentCalendar({ projectId: filmId, limit: 2 }),
    ).toEqual(await mockApiClient.getCommentCalendar({ projectId: filmId, limit: 2 }));
    const missing = "00000000-0000-4000-8000-000000000000";
    const [mockMissing, liveMissing] = await Promise.all([
      mockApiClient.getCommentCalendar({ projectId: missing }).catch((cause) => cause),
      live.getCommentCalendar({ projectId: missing }).catch((cause) => cause),
    ]);
    expect(mockMissing).toMatchObject({ status: 404, code: "not_found" });
    expect(liveMissing).toMatchObject({ status: 404, code: "not_found" });
    for (const options of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 366 }]) {
      const liveError = await live.getCommentCalendar(options).catch((cause) => cause);
      const mockError = await mockApiClient.getCommentCalendar(options).catch((cause) => cause);
      expect(liveError).toMatchObject({ status: 422, code: "validation_error" });
      expect(mockError).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it("keeps the upload calendar validation in lockstep", async () => {
    expect(await live.getUploadCalendar()).toEqual(await mockApiClient.getUploadCalendar());
    expect(
      await live.getUploadCalendar({ projectId: filmId, limit: 2 }),
    ).toEqual(await mockApiClient.getUploadCalendar({ projectId: filmId, limit: 2 }));
    expect(await live.getUploadCalendar({ projectId: emptyId })).toEqual(
      await mockApiClient.getUploadCalendar({ projectId: emptyId }),
    );
    const missing = "00000000-0000-4000-8000-000000000000";
    const [mockMissing, liveMissing] = await Promise.all([
      mockApiClient.getUploadCalendar({ projectId: missing }).catch((cause) => cause),
      live.getUploadCalendar({ projectId: missing }).catch((cause) => cause),
    ]);
    expect(mockMissing).toMatchObject({ status: 404, code: "not_found" });
    expect(liveMissing).toMatchObject({ status: 404, code: "not_found" });
    for (const options of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 366 }]) {
      const liveError = await live.getUploadCalendar(options).catch((cause) => cause);
      const mockError = await mockApiClient.getUploadCalendar(options).catch((cause) => cause);
      expect(liveError).toMatchObject({ status: 422, code: "validation_error" });
      expect(mockError).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it("keeps the publish calendar validation in lockstep", async () => {
    expect(await live.getPublishCalendar()).toEqual(await mockApiClient.getPublishCalendar());
    expect(
      await live.getPublishCalendar({ projectId: filmId, limit: 2 }),
    ).toEqual(await mockApiClient.getPublishCalendar({ projectId: filmId, limit: 2 }));
    const missing = "00000000-0000-4000-8000-000000000000";
    const [mockMissing, liveMissing] = await Promise.all([
      mockApiClient.getPublishCalendar({ projectId: missing }).catch((cause) => cause),
      live.getPublishCalendar({ projectId: missing }).catch((cause) => cause),
    ]);
    expect(mockMissing).toMatchObject({ status: 404, code: "not_found" });
    expect(liveMissing).toMatchObject({ status: 404, code: "not_found" });
    for (const options of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 366 }]) {
      const liveError = await live.getPublishCalendar(options).catch((cause) => cause);
      const mockError = await mockApiClient.getPublishCalendar(options).catch((cause) => cause);
      expect(liveError).toMatchObject({ status: 422, code: "validation_error" });
      expect(mockError).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it("keeps the asset calendar validation in lockstep", async () => {
    expect(await live.getAssetCalendar()).toEqual(await mockApiClient.getAssetCalendar());
    expect(
      await live.getAssetCalendar({ projectId: filmId, type: "image", limit: 2 }),
    ).toEqual(await mockApiClient.getAssetCalendar({ projectId: filmId, type: "image", limit: 2 }));
    const missing = "00000000-0000-4000-8000-000000000000";
    const [mockMissing, liveMissing] = await Promise.all([
      mockApiClient.getAssetCalendar({ projectId: missing }).catch((cause) => cause),
      live.getAssetCalendar({ projectId: missing }).catch((cause) => cause),
    ]);
    expect(mockMissing).toMatchObject({ status: 404, code: "not_found" });
    expect(liveMissing).toMatchObject({ status: 404, code: "not_found" });
    for (const options of [
      { projectId: "not-a-uuid" },
      { type: "unknown" as never },
      { limit: 0 },
      { limit: 366 },
    ]) {
      const liveError = await live.getAssetCalendar(options).catch((cause) => cause);
      const mockError = await mockApiClient.getAssetCalendar(options).catch((cause) => cause);
      expect(liveError).toMatchObject({ status: 422, code: "validation_error" });
      expect(mockError).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it("keeps the version calendar validation in lockstep", async () => {
    expect(await live.getVersionCalendar()).toEqual(await mockApiClient.getVersionCalendar());
    expect(
      await live.getVersionCalendar({ projectId: filmId, limit: 2 }),
    ).toEqual(await mockApiClient.getVersionCalendar({ projectId: filmId, limit: 2 }));
    const missing = "00000000-0000-4000-8000-000000000000";
    const [mockMissing, liveMissing] = await Promise.all([
      mockApiClient.getVersionCalendar({ projectId: missing }).catch((cause) => cause),
      live.getVersionCalendar({ projectId: missing }).catch((cause) => cause),
    ]);
    expect(mockMissing).toMatchObject({ status: 404, code: "not_found" });
    expect(liveMissing).toMatchObject({ status: 404, code: "not_found" });
    for (const options of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 366 }]) {
      const liveError = await live.getVersionCalendar(options).catch((cause) => cause);
      const mockError = await mockApiClient.getVersionCalendar(options).catch((cause) => cause);
      expect(liveError).toMatchObject({ status: 422, code: "validation_error" });
      expect(mockError).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it("keeps the daily activity calendar validation in lockstep", async () => {
    expect(await live.getTimelineCalendar()).toEqual(await mockApiClient.getTimelineCalendar());
    expect(await live.getTimelineCalendar({ projectId: filmId, limit: 2 })).toEqual(
      await mockApiClient.getTimelineCalendar({ projectId: filmId, limit: 2 }),
    );
    // A well-formed unknown project 404s and a malformed id / out-of-range page
    // surface the same shared envelopes on both transports.
    const missing = "00000000-0000-4000-8000-000000000000";
    const [mockMissing, liveMissing] = await Promise.all([
      mockApiClient.getTimelineCalendar({ projectId: missing }).catch((cause) => cause),
      live.getTimelineCalendar({ projectId: missing }).catch((cause) => cause),
    ]);
    expect(mockMissing).toMatchObject({ status: 404, code: "not_found" });
    expect(liveMissing).toMatchObject({ status: 404, code: "not_found" });
    for (const options of [{ projectId: "not-a-uuid" }, { limit: 0 }, { limit: 366 }]) {
      const liveError = await live.getTimelineCalendar(options).catch((cause) => cause);
      const mockError = await mockApiClient.getTimelineCalendar(options).catch((cause) => cause);
      expect(liveError).toMatchObject({ status: 422, code: "validation_error" });
      expect(mockError).toMatchObject({ status: 422, code: "validation_error" });
    }
  });

  it("keeps the query surface in lockstep", () => {
    const mockKeys = Object.keys(mockApiClient).sort();
    const liveKeys = Object.keys(live).sort();
    expect(liveKeys).toEqual(mockKeys);
    // Compile-time guard that every query method stays callable with its args.
    const typed: Queries = live as unknown as Queries;
    expect(typeof typed.getHealth).toBe("function");
    expect(typeof typed.getVersion).toBe("function");
    expect(typeof typed.getHomeSummary).toBe("function");
    expect(typeof typed.getActivity).toBe("function");
    expect(typeof typed.getActivityCalendar).toBe("function");
    expect(typeof typed.getActivityDomainOverview).toBe("function");
    expect(typeof typed.getTimeline).toBe("function");
    expect(typeof typed.getTimelineCalendar).toBe("function");
    expect(typeof typed.getTimelineStats).toBe("function");
    expect(typeof typed.getTimelineDomainOverview).toBe("function");
    expect(typeof typed.getTimelineOverview).toBe("function");
    expect(typeof typed.getActivityStats).toBe("function");
    expect(typeof typed.getActivityOverview).toBe("function");
    expect(typeof typed.getDashboard).toBe("function");
    expect(typeof typed.getWorkspaceHealth).toBe("function");
    expect(typeof typed.getWorkspaceOverview).toBe("function");
    expect(typeof typed.getWorkspaceProjectBoard).toBe("function");
    expect(typeof typed.getWorkspaceAssetBoard).toBe("function");
    expect(typeof typed.getWorkspaceJobBoard).toBe("function");
    expect(typeof typed.getWorkspaceConversationBoard).toBe("function");
    expect(typeof typed.getWorkspaceCommentBoard).toBe("function");
    expect(typeof typed.getWorkspaceUploadBoard).toBe("function");
    expect(typeof typed.getWorkspacePublishBoard).toBe("function");
    expect(typeof typed.getWorkspaceEvents).toBe("function");
    expect(typeof typed.getWorkspaceVersions).toBe("function");
    expect(typeof typed.getWorkspaceLineage).toBe("function");
    expect(typeof typed.getWorkspaceActivity).toBe("function");
    expect(typeof typed.getWorkspaceMessages).toBe("function");
    expect(typeof typed.getWorkspaceRetries).toBe("function");
    expect(typeof typed.getWorkspaceExtensions).toBe("function");
    expect(typeof typed.getWorkspaceProviders).toBe("function");
    expect(typeof typed.getWorkspaceCapabilities).toBe("function");
    expect(typeof typed.getWorkspaceTags).toBe("function");
    expect(typeof typed.getWorkspaceUsers).toBe("function");
    expect(typeof typed.getWorkspaceOrganizations).toBe("function");
    expect(typeof typed.getWorkspaceOperations).toBe("function");
    expect(typeof typed.getWorkspacePipelines).toBe("function");
    expect(typeof typed.getWorkspaceMemberships).toBe("function");
    expect(typeof typed.getWorkspaceSearch).toBe("function");
    expect(typeof typed.getWorkspaceCollaboration).toBe("function");
    expect(typeof typed.getWorkspaceTimeline).toBe("function");
    expect(typeof typed.getWorkspaceOrchestration).toBe("function");
    expect(typeof typed.getWorkspaceCalendar).toBe("function");
    expect(typeof typed.getWorkspaceStats).toBe("function");
    expect(typeof typed.getWorkspaceDomains).toBe("function");
    expect(typeof typed.getWorkspaceFeeds).toBe("function");
    expect(typeof typed.getWorkspacePeaks).toBe("function");
    expect(typeof typed.getWorkspaceTrends).toBe("function");
    expect(typeof typed.getWorkspaceStreaks).toBe("function");
    expect(typeof typed.getWorkspaceWeekdays).toBe("function");
    expect(typeof typed.getJobStats).toBe("function");
    expect(typeof typed.getJobFeed).toBe("function");
    expect(typeof typed.getJobDomainOverview).toBe("function");
    expect(typeof typed.getProjectDomainOverview).toBe("function");
    expect(typeof typed.getJobCalendar).toBe("function");
    expect(typeof typed.getJobLogs).toBe("function");
    expect(typeof typed.getJobEventFrame).toBe("function");
    expect(typeof typed.getJobQueue).toBe("function");
    expect(typeof typed.getAssetStats).toBe("function");
    expect(typeof typed.getAssetFeed).toBe("function");
    expect(typeof typed.getAssetDomainOverview).toBe("function");
    expect(typeof typed.getAssetCalendar).toBe("function");
    expect(typeof typed.getConversationStats).toBe("function");
    expect(typeof typed.getConversationDomainOverview).toBe("function");
    expect(typeof typed.getConversationFeed).toBe("function");
    expect(typeof typed.getConversationCalendar).toBe("function");
    expect(typeof typed.getCommentFeed).toBe("function");
    expect(typeof typed.getCommentCalendar).toBe("function");
    expect(typeof typed.getCommentStats).toBe("function");
    expect(typeof typed.getCommentDomainOverview).toBe("function");
    expect(typeof typed.getCommentOverview).toBe("function");
    expect(typeof typed.updateAsset).toBe("function");
    expect(typeof typed.getProjectExports).toBe("function");
    expect(typeof typed.getAssetExports).toBe("function");
    expect(typeof typed.search).toBe("function");
    expect(typeof typed.getSearchFeed).toBe("function");
    expect(typeof typed.getSearchCalendar).toBe("function");
    expect(typeof typed.getSearchOverview).toBe("function");
    expect(typeof typed.getSearchStats).toBe("function");
    expect(typeof typed.getSearchDomainOverview).toBe("function");
    expect(typeof typed.getUploadStats).toBe("function");
    expect(typeof typed.getUploadFeed).toBe("function");
    expect(typeof typed.getUploadCalendar).toBe("function");
    expect(typeof typed.getUploadDomainOverview).toBe("function");
    expect(typeof typed.getUploadOverview).toBe("function");
    expect(typeof typed.getOperationDomainOverview).toBe("function");
    expect(typeof typed.getEventDomainOverview).toBe("function");
    expect(typeof typed.getEventStats).toBe("function");
    expect(typeof typed.getEventFeed).toBe("function");
    expect(typeof typed.getEventCalendar).toBe("function");
    expect(typeof typed.getRetryStats).toBe("function");
    expect(typeof typed.getRetryFeed).toBe("function");
    expect(typeof typed.getRetryCalendar).toBe("function");
    expect(typeof typed.getRetryDomainOverview).toBe("function");
    expect(typeof typed.getVersionStats).toBe("function");
    expect(typeof typed.getVersionFeed).toBe("function");
    expect(typeof typed.getVersionCalendar).toBe("function");
    expect(typeof typed.getVersionDomainOverview).toBe("function");
    expect(typeof typed.getVersionOverview).toBe("function");
    expect(typeof typed.getPublishStats).toBe("function");
    expect(typeof typed.getPublishDomainOverview).toBe("function");
    expect(typeof typed.getPublishFeed).toBe("function");
    expect(typeof typed.getPublishCalendar).toBe("function");
    expect(typeof typed.getPublishOverview).toBe("function");
    expect(typeof typed.getTags).toBe("function");
    expect(typeof typed.getTagCalendar).toBe("function");
    expect(typeof typed.getTagDomainOverview).toBe("function");
    expect(typeof typed.getTagFeed).toBe("function");
    expect(typeof typed.getMessageCalendar).toBe("function");
    expect(typeof typed.getMessageFeed).toBe("function");
    expect(typeof typed.getMessageStats).toBe("function");
    expect(typeof typed.getMessageDomainOverview).toBe("function");
    expect(typeof typed.getMembershipDomainOverview).toBe("function");
    expect(typeof typed.getTagOverview).toBe("function");
    expect(typeof typed.getTagStats).toBe("function");
    expect(typeof typed.getAssetImpact).toBe("function");
    expect(typeof typed.getProjectStats).toBe("function");
    expect(typeof typed.getProjectCalendar).toBe("function");
    expect(typeof typed.getProjectFeed).toBe("function");
    expect(typeof typed.getProjectOverview).toBe("function");
    expect(typeof typed.getAssetOverview).toBe("function");
    expect(typeof typed.getConversationOverview).toBe("function");
    expect(typeof typed.getMessageOverview).toBe("function");
    expect(typeof typed.getJobOverview).toBe("function");
    expect(typeof typed.getEventOverview).toBe("function");
    expect(typeof typed.getProviderOverview).toBe("function");
    expect(typeof typed.getCapabilityOverview).toBe("function");
    expect(typeof typed.getCapabilityStats).toBe("function");
    expect(typeof typed.getCapabilityFeed).toBe("function");
    expect(typeof typed.getCapabilityDomainOverview).toBe("function");
    expect(typeof typed.getProviderStats).toBe("function");
    expect(typeof typed.getProviderFeed).toBe("function");
    expect(typeof typed.getProviderDomainOverview).toBe("function");
    expect(typeof typed.getExtensionStats).toBe("function");
    expect(typeof typed.getExtensionFeed).toBe("function");
    expect(typeof typed.getExtensionDomainOverview).toBe("function");
    expect(typeof typed.getExtensionCalendar).toBe("function");
    expect(typeof typed.getExtensionOverview).toBe("function");
    expect(typeof typed.getOrganizationFeed).toBe("function");
    expect(typeof typed.getOrganizationCalendar).toBe("function");
    expect(typeof typed.getOrganizationStats).toBe("function");
    expect(typeof typed.getOrganizationDomainOverview).toBe("function");
    expect(typeof typed.getUserStats).toBe("function");
    expect(typeof typed.getUserFeed).toBe("function");
    expect(typeof typed.getUserDomainOverview).toBe("function");
    expect(typeof typed.getUserCalendar).toBe("function");
    expect(typeof typed.getOrganizationOverview).toBe("function");
    expect(typeof typed.getUserOverview).toBe("function");
    expect(typeof typed.getMembershipOverview).toBe("function");
    expect(typeof typed.getMembershipFeed).toBe("function");
    expect(typeof typed.getMembershipStats).toBe("function");
    expect(typeof typed.getMembershipCalendar).toBe("function");
    expect(typeof typed.getPipelineStats).toBe("function");
    expect(typeof typed.getPipelineCalendar).toBe("function");
    expect(typeof typed.getPipelineFeed).toBe("function");
    expect(typeof typed.getPipelineOverview).toBe("function");
    expect(typeof typed.getChainOverview).toBe("function");
    expect(typeof typed.getLineageStats).toBe("function");
    expect(typeof typed.getLineageFeed).toBe("function");
    expect(typeof typed.getLineageDomainOverview).toBe("function");
    expect(typeof typed.getLineageCalendar).toBe("function");
    expect(typeof typed.getLineageOverview).toBe("function");
    expect(typeof typed.getCollaborationStats).toBe("function");
    expect(typeof typed.getCollaborationFeed).toBe("function");
    expect(typeof typed.getCollaborationDomainOverview).toBe("function");
    expect(typeof typed.getCollaborationCalendar).toBe("function");
    expect(typeof typed.getCollaborationOverview).toBe("function");
    expect(typeof typed.getOrchestrationStats).toBe("function");
    expect(typeof typed.getOrchestrationFeed).toBe("function");
    expect(typeof typed.getOrchestrationOverview).toBe("function");
    expect(typeof typed.getOrchestrationCalendar).toBe("function");
    expect(typeof typed.getPlanOverview).toBe("function");
    expect(typeof typed.getRunOverview).toBe("function");
    expect(typeof typed.getOperationFeed).toBe("function");
    expect(typeof typed.getOperationStats).toBe("function");
    expect(typeof typed.getOperationExecutionStats).toBe("function");
    expect(typeof typed.getOperationJobFeed).toBe("function");
    expect(typeof typed.getOperationOverview).toBe("function");
  });
});
