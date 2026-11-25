import { ApiError } from "../api/client";
import { parseStreamEvent } from "../api/conversations";
import { activityQueryParams } from "./activity";
import type { ActivityOptions } from "./activity";
import { activityCalendarQueryParams } from "./activityCalendar";
import type { ActivityCalendarOptions } from "./activityCalendar";
import { timelineQueryParams } from "./timeline";
import type { TimelineOptions } from "./timeline";
import { timelineCalendarQueryParams } from "./timelineCalendar";
import type { TimelineCalendarOptions } from "./timelineCalendar";
import { timelineDomainOverviewQueryParams } from "./timelineDomainOverview";
import type { TimelineDomainOverviewOptions } from "./timelineDomainOverview";
import { timelineStatsQueryParams } from "./timelineStats";
import type { TimelineStatsOptions } from "./timelineStats";
import { timelineOverviewQueryParams } from "./timelineOverview";
import type { TimelineOverviewOptions } from "./timelineOverview";
import { activityOverviewQueryParams } from "./activityOverview";
import type { ActivityOverviewOptions } from "./activityOverview";
import { activityStatsQueryParams } from "./activityStats";
import type { ActivityStatsOptions } from "./activityStats";
import { activityDomainOverviewQueryParams } from "./activityDomainOverview";
import type { ActivityDomainOverviewOptions } from "./activityDomainOverview";
import { assetCalendarQueryParams } from "./assetCalendar";
import type { AssetCalendarOptions } from "./assetCalendar";
import { assetDomainOverviewQueryParams } from "./assetDomainOverview";
import type { AssetDomainOverviewOptions } from "./assetDomainOverview";
import { assetFeedQueryParams } from "./assetFeed";
import type { AssetFeedOptions } from "./assetFeed";
import { assetOverviewQueryParams } from "./assetOverview";
import type { AssetOverviewOptions } from "./assetOverview";
import { assetStatsQueryParams } from "./assetStats";
import type { AssetStatsOptions } from "./assetStats";
import { auditQueryParams } from "./audit";
import type { AuditQuery } from "./audit";
import { API_PREFIX } from "../types/common";
import type { ApiClient } from "./apiClient";
import { capabilityFeedQueryParams } from "./capabilityFeed";
import type { CapabilityFeedOptions } from "./capabilityFeed";
import { capabilityDomainOverviewQueryParams } from "./capabilityDomainOverview";
import type { CapabilityDomainOverviewOptions } from "./capabilityDomainOverview";
import type { CapabilityMatch } from "./catalog";
import { chainOverviewQueryParams } from "./chainOverview";
import type { ChainOverviewOptions } from "./chainOverview";
import { collaborationCalendarQueryParams } from "./collaborationCalendar";
import type { CollaborationCalendarOptions } from "./collaborationCalendar";
import { collaborationDomainOverviewQueryParams } from "./collaborationDomainOverview";
import type { CollaborationDomainOverviewOptions } from "./collaborationDomainOverview";
import { collaborationFeedQueryParams } from "./collaborationFeed";
import type { CollaborationFeedOptions } from "./collaborationFeed";
import { collaborationOverviewQueryParams } from "./collaborationOverview";
import type { CollaborationOverviewOptions } from "./collaborationOverview";
import { collaborationStatsQueryParams } from "./collaborationStats";
import type { CollaborationStatsOptions } from "./collaborationStats";
import { eventDomainOverviewQueryParams } from "./eventDomainOverview";
import type { EventDomainOverviewOptions } from "./eventDomainOverview";
import { commentCalendarQueryParams } from "./commentCalendar";
import type { CommentCalendarOptions } from "./commentCalendar";
import { commentDomainOverviewQueryParams } from "./commentDomainOverview";
import type { CommentDomainOverviewOptions } from "./commentDomainOverview";
import { commentFeedQueryParams } from "./commentFeed";
import type { CommentFeedOptions } from "./commentFeed";
import { commentOverviewQueryParams } from "./commentOverview";
import type { CommentOverviewOptions } from "./commentOverview";
import { commentStatsQueryParams } from "./commentStats";
import type { CommentStatsOptions } from "./commentStats";
import { conversationCalendarQueryParams } from "./conversationCalendar";
import type { ConversationCalendarOptions } from "./conversationCalendar";
import { conversationDomainOverviewQueryParams } from "./conversationDomainOverview";
import type { ConversationDomainOverviewOptions } from "./conversationDomainOverview";
import { conversationFeedQueryParams } from "./conversationFeed";
import type { ConversationFeedOptions } from "./conversationFeed";
import { conversationOverviewQueryParams } from "./conversationOverview";
import type { ConversationOverviewOptions } from "./conversationOverview";
import { messageOverviewQueryParams } from "./messageOverview";
import type { MessageOverviewOptions } from "./messageOverview";
import { messageCalendarQueryParams } from "./messageCalendar";
import type { MessageCalendarOptions } from "./messageCalendar";
import { messageFeedQueryParams } from "./messageFeed";
import type { MessageFeedOptions } from "./messageFeed";
import { messageDomainOverviewQueryParams } from "./messageDomainOverview";
import type { MessageDomainOverviewOptions } from "./messageDomainOverview";
import { messageStatsQueryParams } from "./messageStats";
import type { MessageStatsOptions } from "./messageStats";
import { conversationStatsQueryParams } from "./conversationStats";
import type { ConversationStatsOptions } from "./conversationStats";
import type { ConversationStream } from "./conversationStream";
import { dashboardQueryParams } from "./dashboard";
import type { DashboardOptions } from "./dashboard";
import { eventCalendarQueryParams } from "./eventCalendar";
import type { EventCalendarOptions } from "./eventCalendar";
import { eventFeedQueryParams } from "./eventFeed";
import type { EventFeedOptions } from "./eventFeed";
import { eventOverviewQueryParams } from "./eventOverview";
import type { EventOverviewOptions } from "./eventOverview";
import { eventStatsQueryParams } from "./eventStats";
import type { EventStatsOptions } from "./eventStats";
import { extensionCalendarQueryParams } from "./extensionCalendar";
import type { ExtensionCalendarOptions } from "./extensionCalendar";
import { extensionDomainOverviewQueryParams } from "./extensionDomainOverview";
import type { ExtensionDomainOverviewOptions } from "./extensionDomainOverview";
import { extensionFeedQueryParams } from "./extensionFeed";
import type { ExtensionFeedOptions } from "./extensionFeed";
import { extensionStatsQueryParams } from "./extensionStats";
import type { ExtensionStatsOptions } from "./extensionStats";
import type { ExportRow } from "./exports";
import type { HomeSummary } from "./homeSummary";
import type { HealthResponse, VersionResponse } from "../types";
import { impactQueryParams } from "./impact";
import type { ImpactOptions } from "./impact";
import { jobDomainOverviewQueryParams } from "./jobDomainOverview";
import type { JobDomainOverviewOptions } from "./jobDomainOverview";
import { jobEventFrameQueryParams } from "./jobEventFrame";
import type { JobEventFrameOptions } from "./jobEventFrame";
import { jobFeedQueryParams } from "./jobFeed";
import type { JobFeedOptions } from "./jobFeed";
import { jobCalendarQueryParams } from "./jobCalendar";
import type { JobCalendarOptions } from "./jobCalendar";
import { jobLogsQueryParams } from "./jobLogs";
import type { JobLogsOptions } from "./jobLogs";
import { jobOverviewQueryParams } from "./jobOverview";
import type { JobOverviewOptions } from "./jobOverview";
import { jobQueueQueryParams } from "./jobQueue";
import type { JobQueueOptions } from "./jobQueue";
import { jobStatsQueryParams } from "./jobStats";
import type { JobStatsOptions } from "./jobStats";
import { lineageOverviewQueryParams } from "./lineageOverview";
import type { LineageOverviewOptions } from "./lineageOverview";
import { lineageStatsQueryParams } from "./lineageStats";
import type { LineageStatsOptions } from "./lineageStats";
import { organizationDomainOverviewQueryParams } from "./organizationDomainOverview";
import type { OrganizationDomainOverviewOptions } from "./organizationDomainOverview";
import { organizationCalendarQueryParams } from "./organizationCalendar";
import type { OrganizationCalendarOptions } from "./organizationCalendar";
import { organizationFeedQueryParams } from "./organizationFeed";
import type { OrganizationFeedOptions } from "./organizationFeed";
import { organizationOverviewQueryParams } from "./organizationOverview";
import type { OrganizationOverviewOptions } from "./organizationOverview";
import { membershipOverviewQueryParams } from "./membershipOverview";
import type { MembershipOverviewOptions } from "./membershipOverview";
import { membershipFeedQueryParams } from "./membershipFeed";
import type { MembershipFeed, MembershipFeedOptions } from "./membershipFeed";
import { membershipStatsQueryParams } from "./membershipStats";
import type { MembershipStatsOptions } from "./membershipStats";
import { membershipDomainOverviewQueryParams } from "./membershipDomainOverview";
import type { MembershipDomainOverviewOptions } from "./membershipDomainOverview";
import { membershipCalendarQueryParams } from "./membershipCalendar";
import type { MembershipCalendarOptions } from "./membershipCalendar";
import { userOverviewQueryParams } from "./userOverview";
import type { UserOverviewOptions } from "./userOverview";
import { organizationStatsQueryParams } from "./organizationStats";
import type { OrganizationStatsOptions } from "./organizationStats";
import { userCalendarQueryParams } from "./userCalendar";
import type { UserCalendarOptions } from "./userCalendar";
import { userFeedQueryParams } from "./userFeed";
import type { UserFeedOptions } from "./userFeed";
import { userStatsQueryParams } from "./userStats";
import type { UserStatsOptions } from "./userStats";
import { userDomainOverviewQueryParams } from "./userDomainOverview";
import type { UserDomainOverviewOptions } from "./userDomainOverview";
import { orchestrationFeedQueryParams } from "./orchestrationFeed";
import { orchestrationOverviewQueryParams } from "./orchestrationOverview";
import type { OrchestrationOverviewOptions } from "./orchestrationOverview";
import { orchestrationCalendarQueryParams } from "./orchestrationCalendar";
import type { OrchestrationCalendarOptions } from "./orchestrationCalendar";
import { pipelineCalendarQueryParams } from "./pipelineCalendar";
import type { PipelineCalendarOptions } from "./pipelineCalendar";
import { operationDomainOverviewQueryParams } from "./operationDomainOverview";
import type { OperationDomainOverviewOptions } from "./operationDomainOverview";
import { operationFeedQueryParams } from "./operationFeed";
import type { OperationFeedOptions } from "./operationFeed";
import { operationJobFeedQueryParams } from "./operationJobFeed";
import type { OperationJobFeedOptions } from "./operationJobFeed";
import { operationExecutionStatsQueryParams } from "./operationExecutionStats";
import type { OperationExecutionStatsOptions } from "./operationExecutionStats";
import type { OrchestrationFeedOptions } from "./orchestrationFeed";
import { orchestrationStatsQueryParams } from "./orchestrationStats";
import type { OrchestrationStatsOptions } from "./orchestrationStats";
import { pipelineFeedQueryParams } from "./pipelineFeed";
import type { PipelineFeedOptions } from "./pipelineFeed";
import { pipelineOverviewQueryParams } from "./pipelineOverview";
import type { PipelineOverviewOptions } from "./pipelineOverview";
import { pipelineStatsQueryParams } from "./pipelineStats";
import type { PipelineStatsOptions } from "./pipelineStats";
import { planOverviewQueryParams } from "./planOverview";
import type { PlanOverviewOptions } from "./planOverview";
import { runOverviewQueryParams } from "./runOverview";
import type { RunOverviewOptions } from "./runOverview";
import type { ProjectDetail } from "./projectDetail";
import { projectCalendarQueryParams } from "./projectCalendar";
import type { ProjectCalendarOptions } from "./projectCalendar";
import { projectDomainOverviewQueryParams } from "./projectDomainOverview";
import type { ProjectDomainOverviewOptions } from "./projectDomainOverview";
import { projectFeedQueryParams } from "./projectFeed";
import type { ProjectFeedOptions } from "./projectFeed";
import { projectOverviewQueryParams } from "./projectOverview";
import type { ProjectOverviewOptions } from "./projectOverview";
import { projectStatsQueryParams } from "./projectStats";
import type { ProjectStatsOptions } from "./projectStats";
import { providerFeedQueryParams } from "./providerFeed";
import type { ProviderFeedOptions } from "./providerFeed";
import { providerStatsQueryParams } from "./providerStats";
import type { ProviderStatsOptions } from "./providerStats";
import { providerDomainOverviewQueryParams } from "./providerDomainOverview";
import type { ProviderDomainOverviewOptions } from "./providerDomainOverview";
import { publishCalendarQueryParams } from "./publishCalendar";
import type { PublishCalendarOptions } from "./publishCalendar";
import { publishDomainOverviewQueryParams } from "./publishDomainOverview";
import type { PublishDomainOverviewOptions } from "./publishDomainOverview";
import { publishFeedQueryParams } from "./publishFeed";
import type { PublishFeedOptions } from "./publishFeed";
import { publishOverviewQueryParams } from "./publishOverview";
import type { PublishOverviewOptions } from "./publishOverview";
import { publishStatsQueryParams } from "./publishStats";
import type { PublishStatsOptions } from "./publishStats";
import { retryCalendarQueryParams } from "./retryCalendar";
import type { RetryCalendarOptions } from "./retryCalendar";
import { retryDomainOverviewQueryParams } from "./retryDomainOverview";
import type { RetryDomainOverviewOptions } from "./retryDomainOverview";
import { retryFeedQueryParams } from "./retryFeed";
import type { RetryFeedOptions } from "./retryFeed";
import { retryOverviewQueryParams } from "./retryOverview";
import type { RetryOverviewOptions } from "./retryOverview";
import { retryStatsQueryParams } from "./retryStats";
import type { RetryStatsOptions } from "./retryStats";
import { lineageCalendarQueryParams } from "./lineageCalendar";
import type { LineageCalendarOptions } from "./lineageCalendar";
import { lineageDomainOverviewQueryParams } from "./lineageDomainOverview";
import type { LineageDomainOverviewOptions } from "./lineageDomainOverview";
import { lineageFeedQueryParams } from "./lineageFeed";
import type { LineageFeedOptions } from "./lineageFeed";
import { searchQueryParams } from "./search";
import type { SearchOptions } from "./search";
import { searchCalendarQueryParams } from "./searchCalendar";
import type { SearchCalendarOptions } from "./searchCalendar";
import { searchDomainOverviewQueryParams } from "./searchDomainOverview";
import type { SearchDomainOverviewOptions } from "./searchDomainOverview";
import { searchFeedQueryParams } from "./searchFeed";
import type { SearchFeedOptions } from "./searchFeed";
import { searchOverviewQueryParams } from "./searchOverview";
import type { SearchOverviewOptions } from "./searchOverview";
import { searchStatsQueryParams } from "./searchStats";
import type { SearchStatsOptions } from "./searchStats";
import { searchSuggestQueryParams } from "./searchSuggest";
import type { SearchSuggestOptions } from "./searchSuggest";
import { tagDomainOverviewQueryParams } from "./tagDomainOverview";
import type { TagDomainOverviewOptions } from "./tagDomainOverview";
import { tagCalendarQueryParams } from "./tagCalendar";
import type { TagCalendarOptions } from "./tagCalendar";
import { tagFeedQueryParams } from "./tagFeed";
import type { TagFeedOptions } from "./tagFeed";
import { tagQueryParams } from "./tags";
import type { TagOptions } from "./tags";
import { tagOverviewQueryParams } from "./tagOverview";
import type { TagOverviewOptions } from "./tagOverview";
import { tagStatsQueryParams } from "./tagStats";
import type { TagStatsOptions } from "./tagStats";
import { uploadCalendarQueryParams } from "./uploadCalendar";
import type { UploadCalendarOptions } from "./uploadCalendar";
import { uploadDomainOverviewQueryParams } from "./uploadDomainOverview";
import type { UploadDomainOverviewOptions } from "./uploadDomainOverview";
import { uploadFeedQueryParams } from "./uploadFeed";
import type { UploadFeedOptions } from "./uploadFeed";
import { uploadStatsQueryParams } from "./uploadStats";
import type { UploadStatsOptions } from "./uploadStats";
import { versionCalendarQueryParams } from "./versionCalendar";
import type { VersionCalendarOptions } from "./versionCalendar";
import {
  versionDomainOverviewQueryParams,
} from "./versionDomainOverview";
import type { VersionDomainOverviewOptions } from "./versionDomainOverview";
import { versionFeedQueryParams } from "./versionFeed";
import type { VersionFeedOptions } from "./versionFeed";
import { versionOverviewQueryParams } from "./versionOverview";
import type { VersionOverviewOptions } from "./versionOverview";
import { versionStatsQueryParams } from "./versionStats";
import type { VersionStatsOptions } from "./versionStats";
import { workspaceHealthQueryParams } from "./workspaceHealth";
import type { WorkspaceHealthOptions } from "./workspaceHealth";
import { workspaceOverviewQueryParams } from "./workspaceOverview";
import type { WorkspaceOverviewOptions } from "./workspaceOverview";
import { workspaceProjectBoardQueryParams } from "./workspaceProjects";
import type { WorkspaceProjectBoardOptions } from "./workspaceProjects";
import { workspaceAssetBoardQueryParams } from "./workspaceAssets";
import type { WorkspaceAssetBoardOptions } from "./workspaceAssets";
import { workspaceJobBoardQueryParams } from "./workspaceJobs";
import type { WorkspaceJobBoardOptions } from "./workspaceJobs";
import { workspaceConversationBoardQueryParams } from "./workspaceConversations";
import type { WorkspaceConversationBoardOptions } from "./workspaceConversations";
import { workspaceCommentBoardQueryParams } from "./workspaceComments";
import type { WorkspaceCommentBoardOptions } from "./workspaceComments";
import { workspaceUploadBoardQueryParams } from "./workspaceUploads";
import type { WorkspaceUploadBoardOptions } from "./workspaceUploads";
import { workspacePublishBoardQueryParams } from "./workspacePublishes";
import type { WorkspacePublishBoardOptions } from "./workspacePublishes";
import { workspaceEventBoardQueryParams } from "./workspaceEvents";
import type { WorkspaceEventBoardOptions } from "./workspaceEvents";
import { workspaceVersionBoardQueryParams } from "./workspaceVersions";
import type { WorkspaceVersionBoardOptions } from "./workspaceVersions";
import { workspaceLineageBoardQueryParams } from "./workspaceLineage";
import type { WorkspaceLineageBoardOptions } from "./workspaceLineage";
import { workspaceActivityBoardQueryParams } from "./workspaceActivity";
import type { WorkspaceActivityBoardOptions } from "./workspaceActivity";
import { workspaceMessagesBoardQueryParams } from "./workspaceMessages";
import type { WorkspaceMessagesBoardOptions } from "./workspaceMessages";
import { workspaceRetriesBoardQueryParams } from "./workspaceRetries";
import type { WorkspaceRetriesBoardOptions } from "./workspaceRetries";
import { workspaceExtensionsBoardQueryParams } from "./workspaceExtensions";
import type { WorkspaceExtensionsBoardOptions } from "./workspaceExtensions";
import { workspaceProvidersBoardQueryParams } from "./workspaceProviders";
import type { WorkspaceProvidersBoardOptions } from "./workspaceProviders";
import { workspaceCapabilityBoardQueryParams } from "./workspaceCapabilities";
import type {
  WorkspaceCapabilityBoard,
  WorkspaceCapabilityBoardOptions,
} from "./workspaceCapabilities";
import { workspaceTagBoardQueryParams } from "./workspaceTags";
import type { WorkspaceTagBoard, WorkspaceTagBoardOptions } from "./workspaceTags";
import { workspaceStatsQueryParams } from "./workspaceStats";
import type { WorkspaceStats, WorkspaceStatsOptions } from "./workspaceStats";
import { workspaceDomainsQueryParams } from "./workspaceDomains";
import type { WorkspaceDomains, WorkspaceDomainsOptions } from "./workspaceDomains";
import { workspaceFeedsQueryParams } from "./workspaceFeeds";
import type { WorkspaceFeeds, WorkspaceFeedsOptions } from "./workspaceFeeds";
import { workspacePeaksQueryParams } from "./workspacePeaks";
import type { WorkspacePeaks, WorkspacePeaksOptions } from "./workspacePeaks";
import { workspaceTrendsQueryParams } from "./workspaceTrends";
import type { WorkspaceTrends, WorkspaceTrendsOptions } from "./workspaceTrends";
import { workspaceStreaksQueryParams } from "./workspaceStreaks";
import type { WorkspaceStreaks, WorkspaceStreaksOptions } from "./workspaceStreaks";
import { workspaceWeekdaysQueryParams } from "./workspaceWeekdays";
import type { WorkspaceWeekdaysOptions } from "./workspaceWeekdays";
import { workspaceUsersBoardQueryParams } from "./workspaceUsers";
import type { WorkspaceUsersBoardOptions } from "./workspaceUsers";
import { workspaceOrganizationsBoardQueryParams } from "./workspaceOrganizations";
import type { WorkspaceOrganizationsBoardOptions } from "./workspaceOrganizations";
import { workspaceOperationsBoardQueryParams } from "./workspaceOperations";
import type { WorkspaceOperationsBoardOptions } from "./workspaceOperations";
import { workspacePipelinesBoardQueryParams } from "./workspacePipelines";
import type { WorkspacePipelinesBoardOptions } from "./workspacePipelines";
import { workspaceMembershipsBoardQueryParams } from "./workspaceMemberships";
import type { WorkspaceMembershipsBoardOptions } from "./workspaceMemberships";
import { workspaceSearchBoardQueryParams } from "./workspaceSearch";
import type { WorkspaceSearchBoardOptions } from "./workspaceSearch";
import { workspaceCollaborationBoardQueryParams } from "./workspaceCollaboration";
import type { WorkspaceCollaborationBoardOptions } from "./workspaceCollaboration";
import { workspaceTimelineBoardQueryParams } from "./workspaceTimeline";
import type { WorkspaceTimelineBoardOptions } from "./workspaceTimeline";
import { workspaceOrchestrationBoardQueryParams } from "./workspaceOrchestration";
import type { WorkspaceOrchestrationBoardOptions } from "./workspaceOrchestration";
import { workspaceCalendarQueryParams } from "./workspaceCalendar";
import type { WorkspaceCalendarOptions } from "./workspaceCalendar";
import type {
  ActivityCalendar,
  ActivityDomainOverview,
  ActivityFeed,
  ActivityOverview,
  ActivityStats,
  Asset,
  AssetCalendar,
  AssetDomainOverview,
  AssetFeed,
  AssetImpact,
  AssetOverview,
  AssetStats,
  AssetUpdate,
  AuditTrail,
  CapabilityDomainOverview,
  CapabilityFeed,
  CapabilityOverview,
  CapabilityStats,
  ChainOverview,
  CollaborationCalendar,
  CollaborationDomainOverview,
  CollaborationFeed,
  CollaborationOverview,
  CollaborationStats,
  Comment,
  CommentCalendar,
  CommentDomainOverview,
  CommentFeed,
  CommentOverview,
  CommentStats,
  Conversation,
  ConversationCalendar,
  ConversationDomainOverview,
  ConversationFeed,
  ConversationOverview,
  ConversationStats,
  DashboardSummary,
  EventCalendar,
  EventDomainOverview,
  EventFeed,
  EventOverview,
  EventStats,
  Extension,
  ExtensionCalendar,
  ExtensionDomainOverview,
  ExtensionFeed,
  ExtensionOverview,
  ExtensionStats,
  Job,
  JobCalendar,
  JobDomainOverview,
  JobEventFrame,
  JobFeed,
  JobLogFrame,
  JobOverview,
  JobQueueView,
  JobStats,
  LineageCalendar,
  LineageDomainOverview,
  LineageFeed,
  LineageOverview,
  LineageStats,
  MembershipCalendar,
  MembershipDomainOverview,
  MembershipOverview,
  MembershipStats,
  Message,
  MessageCalendar,
  MessageCreate,
  MessageDomainOverview,
  MessageFeed,
  MessageOverview,
  MessageStats,
  OperationCatalog,
  OperationDomainOverview,
  OperationExecutionStats,
  OperationFeed,
  OperationJobFeed,
  OperationOverview,
  OperationStats,
  Organization,
  OrganizationCalendar,
  OrganizationDomainOverview,
  OrganizationFeed,
  OrganizationOverview,
  OrganizationStats,
  OrchestrationCalendar,
  OrchestrationFeed,
  OrchestrationOverview,
  OrchestrationRun,
  OrchestrationStats,
  PipelineCalendar,
  PipelineFeed,
  PipelineOverview,
  PipelineStats,
  PlanOverview,
  Presence,
  Project,
  ProjectCalendar,
  ProjectDomainOverview,
  ProjectFeed,
  ProjectOverview,
  ProjectStats,
  Provider,
  ProviderDomainOverview,
  ProviderFeed,
  ProviderOverview,
  ProviderStats,
  PublishCalendar,
  PublishDomainOverview,
  PublishFeed,
  PublishOverview,
  PublishStats,
  RetryCalendar,
  RetryDomainOverview,
  RetryFeed,
  RetryOverview,
  RetryStats,
  RunOverview,
  SearchCalendar,
  SearchDomainOverview,
  SearchFeed,
  SearchOverview,
  SearchResponse,
  SearchResultKind,
  SearchStats,
  SearchSuggestResponse,
  SessionResponse,
  StorageStats,
  TagDomainOverview,
  TagCalendar,
  TagFeed,
  TagIndex,
  TagOverview,
  TagStats,
  Timeline,
  TimelineCalendar,
  TimelineDomainOverview,
  TimelineOverview,
  TimelineStats,
  TokenPair,
  UploadCalendar,
  UploadDomainOverview,
  UploadFeed,
  UploadOverview,
  UploadStats,
  User,
  UserCalendar,
  UserDomainOverview,
  UserFeed,
  UserOverview,
  UserStats,
  VersionCalendar,
  VersionDomainOverview,
  VersionFeed,
  VersionOverview,
  VersionStats,
  WorkspaceWeekdays,
  WorkspaceHealth,
  WorkspaceOverview,
  WorkspaceAssetBoard,
  WorkspaceCommentBoard,
  WorkspaceConversationBoard,
  WorkspaceJobBoard,
  WorkspaceProjectBoard,
  WorkspaceUploadBoard,
  WorkspacePublishBoard,
  WorkspaceActivityBoard,
  WorkspaceMessageBoard,
  WorkspaceExtensionBoard,
  WorkspaceProviderBoard,
  WorkspaceUserBoard,
  WorkspaceOrganizationBoard,
  WorkspaceOperationBoard,
  WorkspacePipelineBoard,
  WorkspaceMembershipBoard,
  WorkspaceSearchBoard,
  WorkspaceCollaborationBoard,
  WorkspaceTimelineBoard,
  WorkspaceOrchestrationBoard,
  WorkspaceCalendar,
  WorkspaceRetryBoard,
  WorkspaceEventBoard,
  WorkspaceVersionBoard,
  WorkspaceLineageBoard,
} from "./types";

/**
 * Live HTTP transport for the real application API.
 *
 * Implements the same stable `ApiClient` shape as the mock so no screen or hook
 * changes between `VITE_API_MODE=mock|live`. Two responsibilities live here:
 *
 *  1. Talk to the mounted backend routers under `API_PREFIX`, normalizing every
 *     failure to `ApiError` (the same envelope the typed `src/api` layer uses).
 *  2. Assemble the presentation view models (`HomeSummary`, `ProjectDetail`)
 *     from those routers. The backend owns jobs/assets; it deliberately has no
 *     "home summary" or "project detail" endpoint, so joining is a client-side
 *     presentation concern — exactly as it is in `lib/mock/mockApi`.
 *
 * The base URL may be an origin (`http://host:8000`) or already API-prefixed
 * (`http://host:8000/api/v1`, the `env.apiBaseUrl` default); both resolve to
 * the same mounted root without ever doubling the prefix.
 */
/** Minimal surface of a WebSocket needed to carry a conversation stream. */
export interface StreamSocket {
  addEventListener(type: string, listener: (event: { data?: unknown }) => void): void;
  removeEventListener(type: string, listener: (event: { data?: unknown }) => void): void;
  close(): void;
}

export interface HttpApiClientOptions {
  /** Injectable fetch (tests / custom runtimes). Defaults to global `fetch`. */
  fetchImpl?: typeof fetch;
  /** Supplies the bearer token appended to every request. */
  getAccessToken?: () => string | null | undefined;
  /** Injectable WebSocket factory (tests / custom runtimes). */
  webSocketImpl?: (url: string) => StreamSocket;
}

type QueryValue = string | number | boolean | undefined;

function resolveRoot(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/+$/, "");
  return trimmed.endsWith(API_PREFIX) ? trimmed : `${trimmed}${API_PREFIX}`;
}

function buildQuery(query?: Record<string, QueryValue>): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    params.set(key, String(value));
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}

function newestFirst<T extends { created_at: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

async function parseBody(response: Response): Promise<unknown> {
  if (typeof response.text !== "function") return undefined;
  const raw = await response.text();
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
}

interface ErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    details?: ApiError["details"];
    request_id?: string | null;
  };
}

function normalizedError(
  status: number,
  statusText: string,
  body: unknown,
  headerRequestId: string | null,
): ApiError {
  const envelope = (body as ErrorEnvelope | null)?.error;
  return new ApiError({
    status,
    code: envelope?.code ?? `http_${status}`,
    message: envelope?.message ?? statusText ?? `Request failed (${status})`,
    details: envelope?.details ?? [],
    requestId: envelope?.request_id ?? headerRequestId ?? null,
  });
}

/** Supplementary domains (jobs/providers) may not be mounted by every backend
 * build yet. Assembled view models degrade to empty values for them so core
 * screens still render; direct list queries still surface errors so dedicated
 * screens can show their error state. This is reversible once all routers land. */
async function optional<T>(load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch {
    return fallback;
  }
}

export function createHttpApiClient(
  baseUrl: string,
  options: HttpApiClientOptions = {},
): ApiClient {
  const root = resolveRoot(baseUrl);
  const fetchImpl = options.fetchImpl ?? ((...args) => fetch(...args));
  const getAccessToken = options.getAccessToken ?? (() => null);

  async function request<T>(
    path: string,
    query?: Record<string, QueryValue>,
    options?: { method?: "GET" | "POST" | "PATCH"; body?: unknown; auth?: boolean },
  ): Promise<T> {
    const headers: Record<string, string> = { Accept: "application/json" };
    const token = getAccessToken();
    if (options?.auth !== false && token) headers.Authorization = `Bearer ${token}`;

    let body: string | undefined;
    if (options?.body !== undefined) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(options.body);
    }

    let response: Response;
    try {
      response = await fetchImpl(`${root}${path}${buildQuery(query)}`, {
        method: options?.method ?? "GET",
        headers,
        body,
      });
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") throw cause;
      throw new ApiError({
        status: 0,
        code: "network_error",
        message: cause instanceof Error ? cause.message : "Network request failed",
      });
    }

    const requestId =
      typeof response.headers?.get === "function"
        ? response.headers.get("X-Request-ID")
        : null;

    if (!response.ok) {
      throw normalizedError(response.status, response.statusText, await parseBody(response), requestId);
    }
    if (response.status === 204) return undefined as T;
    return (await parseBody(response)) as T;
  }

  /** Detail lookups mirror the mock: an unknown id resolves to `undefined`. */
  async function maybe<T>(load: () => Promise<T>): Promise<T | undefined> {
    try {
      return await load();
    } catch {
      return undefined;
    }
  }

  async function listAssets(query?: Record<string, QueryValue>): Promise<readonly Asset[]> {
    return newestFirst(await request<Asset[]>("/assets", { limit: 200, ...query }));
  }

  async function listJobs(query?: Record<string, QueryValue>): Promise<readonly Job[]> {
    return newestFirst(await request<Job[]>("/jobs", query));
  }

  return {
    /** The backend derives the feed; the live transport just forwards it. */
    getActivity(options?: ActivityOptions): Promise<ActivityFeed> {
      return request<ActivityFeed>("/activity", activityQueryParams(options));
    },

    /** The backend derives the daily activity calendar; the live transport forwards it. */
    getActivityCalendar(options?: ActivityCalendarOptions): Promise<ActivityCalendar> {
      return request<ActivityCalendar>("/activity/calendar", activityCalendarQueryParams(options));
    },

    /** Authoritative activity-domain dashboard snapshot from GET /activity/overview (unknown project 404s surface to the hook). */
    getActivityDomainOverview(
      options?: ActivityDomainOverviewOptions,
    ): Promise<ActivityDomainOverview> {
      return request<ActivityDomainOverview>(
        "/activity/overview",
        activityDomainOverviewQueryParams(options),
      );
    },

    /** The backend derives the unified timeline; the live transport forwards it. */
    getTimeline(options?: TimelineOptions): Promise<Timeline> {
      return request<Timeline>("/timeline", timelineQueryParams(options));
    },

    /** The backend derives the daily activity calendar; the live transport forwards it. */
    getTimelineCalendar(options?: TimelineCalendarOptions): Promise<TimelineCalendar> {
      return request<TimelineCalendar>("/timeline/calendar", timelineCalendarQueryParams(options));
    },

    /** The backend derives the timeline snapshot; the live transport forwards it. */
    getTimelineStats(options?: TimelineStatsOptions): Promise<TimelineStats> {
      return request<TimelineStats>("/timeline/stats", timelineStatsQueryParams(options));
    },

    /** Compact authoritative timeline-domain dashboard snapshot from `/timeline/overview` (C570). */
    getTimelineDomainOverview(
      options?: TimelineDomainOverviewOptions,
    ): Promise<TimelineDomainOverview> {
      return request<TimelineDomainOverview>(
        "/timeline/overview",
        timelineDomainOverviewQueryParams(options),
      );
    },

    /**
     * Authoritative single timeline-entry snapshot; the backend 404s on a
     * well-formed key with no live entry, normalized to `undefined` like the
     * other detail lookups (C374). Malformed keys surface as 422.
     */
    async getTimelineOverview(
      entryKey: string,
      options?: TimelineOverviewOptions,
    ): Promise<TimelineOverview | undefined> {
      try {
        return await request<TimelineOverview>(
          `/timeline/${encodeURIComponent(entryKey)}/overview`,
          timelineOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Authoritative activity metrics derived by the backend `/activity/stats`. */
    getActivityStats(options?: ActivityStatsOptions): Promise<ActivityStats> {
      return request<ActivityStats>("/activity/stats", activityStatsQueryParams(options));
    },

    /**
     * Authoritative single activity-event snapshot; the backend 404s on a
     * well-formed id with no live event, normalized to `undefined` like the
     * other detail lookups (C290). Malformed ids surface as 422.
     */
    async getActivityOverview(
      eventId: string,
      options?: ActivityOverviewOptions,
    ): Promise<ActivityOverview | undefined> {
      try {
        return await request<ActivityOverview>(
          `/activity/${encodeURIComponent(eventId)}/overview`,
          activityOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** The backend owns the whole snapshot; the live transport just forwards it. */
    getDashboard(options?: DashboardOptions): Promise<DashboardSummary> {
      return request<DashboardSummary>("/dashboard", dashboardQueryParams(options));
    },

    /** Authoritative workspace operational-health snapshot from `/workspace/health` (C577). */
    getWorkspaceHealth(options?: WorkspaceHealthOptions): Promise<WorkspaceHealth> {
      return request<WorkspaceHealth>("/workspace/health", workspaceHealthQueryParams(options));
    },

    /** Authoritative workspace command-center snapshot from `/workspace/overview` (C581). */
    getWorkspaceOverview(options?: WorkspaceOverviewOptions): Promise<WorkspaceOverview> {
      return request<WorkspaceOverview>(
        "/workspace/overview",
        workspaceOverviewQueryParams(options),
      );
    },

    /** Authoritative workspace project board from `/workspace/projects` (C585). */
    getWorkspaceProjectBoard(
      options?: WorkspaceProjectBoardOptions,
    ): Promise<WorkspaceProjectBoard> {
      return request<WorkspaceProjectBoard>(
        "/workspace/projects",
        workspaceProjectBoardQueryParams(options),
      );
    },

    /** Authoritative workspace asset board from `/workspace/assets` (C588). */
    getWorkspaceAssetBoard(
      options?: WorkspaceAssetBoardOptions,
    ): Promise<WorkspaceAssetBoard> {
      return request<WorkspaceAssetBoard>(
        "/workspace/assets",
        workspaceAssetBoardQueryParams(options),
      );
    },

    /** Authoritative workspace job board from `/workspace/jobs` (C588). */
    getWorkspaceJobBoard(
      options?: WorkspaceJobBoardOptions,
    ): Promise<WorkspaceJobBoard> {
      return request<WorkspaceJobBoard>(
        "/workspace/jobs",
        workspaceJobBoardQueryParams(options),
      );
    },

    /** Authoritative workspace conversation board from `/workspace/conversations`. */
    getWorkspaceConversationBoard(
      options?: WorkspaceConversationBoardOptions,
    ): Promise<WorkspaceConversationBoard> {
      return request<WorkspaceConversationBoard>(
        "/workspace/conversations",
        workspaceConversationBoardQueryParams(options),
      );
    },

    /** Authoritative workspace comment board from `/workspace/comments`. */
    getWorkspaceCommentBoard(
      options?: WorkspaceCommentBoardOptions,
    ): Promise<WorkspaceCommentBoard> {
      return request<WorkspaceCommentBoard>(
        "/workspace/comments",
        workspaceCommentBoardQueryParams(options),
      );
    },

    /** Authoritative workspace upload board from `/workspace/uploads`. */
    getWorkspaceUploadBoard(
      options?: WorkspaceUploadBoardOptions,
    ): Promise<WorkspaceUploadBoard> {
      return request<WorkspaceUploadBoard>(
        "/workspace/uploads",
        workspaceUploadBoardQueryParams(options),
      );
    },

    /** Authoritative workspace publish board from `/workspace/publishes`. */
    getWorkspacePublishBoard(
      options?: WorkspacePublishBoardOptions,
    ): Promise<WorkspacePublishBoard> {
      return request<WorkspacePublishBoard>(
        "/workspace/publishes",
        workspacePublishBoardQueryParams(options),
      );
    },

    /** Authoritative workspace event board from `/workspace/events`. */
    getWorkspaceEvents(options?: WorkspaceEventBoardOptions): Promise<WorkspaceEventBoard> {
      return request<WorkspaceEventBoard>(
        "/workspace/events",
        workspaceEventBoardQueryParams(options),
      );
    },

    /** Authoritative workspace version board from `/workspace/versions`. */
    getWorkspaceVersions(
      options?: WorkspaceVersionBoardOptions,
    ): Promise<WorkspaceVersionBoard> {
      return request<WorkspaceVersionBoard>(
        "/workspace/versions",
        workspaceVersionBoardQueryParams(options),
      );
    },

    /** Authoritative workspace lineage board from `/workspace/lineage`. */
    getWorkspaceLineage(
      options?: WorkspaceLineageBoardOptions,
    ): Promise<WorkspaceLineageBoard> {
      return request<WorkspaceLineageBoard>(
        "/workspace/lineage",
        workspaceLineageBoardQueryParams(options),
      );
    },

    /** Authoritative workspace activity board from `/workspace/activity`. */
    getWorkspaceActivity(
      options?: WorkspaceActivityBoardOptions,
    ): Promise<WorkspaceActivityBoard> {
      return request<WorkspaceActivityBoard>(
        "/workspace/activity",
        workspaceActivityBoardQueryParams(options),
      );
    },

    /** Authoritative workspace message board from `/workspace/messages`. */
    getWorkspaceMessages(
      options?: WorkspaceMessagesBoardOptions,
    ): Promise<WorkspaceMessageBoard> {
      return request<WorkspaceMessageBoard>(
        "/workspace/messages",
        workspaceMessagesBoardQueryParams(options),
      );
    },

    /** Authoritative workspace retry board from `/workspace/retries`. */
    getWorkspaceRetries(
      options?: WorkspaceRetriesBoardOptions,
    ): Promise<WorkspaceRetryBoard> {
      return request<WorkspaceRetryBoard>(
        "/workspace/retries",
        workspaceRetriesBoardQueryParams(options),
      );
    },

    /** Authoritative workspace extension board from `/workspace/extensions`. */
    getWorkspaceExtensions(
      options?: WorkspaceExtensionsBoardOptions,
    ): Promise<WorkspaceExtensionBoard> {
      return request<WorkspaceExtensionBoard>(
        "/workspace/extensions",
        workspaceExtensionsBoardQueryParams(options),
      );
    },

    /** Authoritative workspace provider board from `/workspace/providers` (C643). */
    getWorkspaceProviders(
      options?: WorkspaceProvidersBoardOptions,
    ): Promise<WorkspaceProviderBoard> {
      return request<WorkspaceProviderBoard>(
        "/workspace/providers",
        workspaceProvidersBoardQueryParams(options),
      );
    },

    /** Authoritative workspace capability board from `/workspace/capabilities` (C652). */
    getWorkspaceCapabilities(
      options?: WorkspaceCapabilityBoardOptions,
    ): Promise<WorkspaceCapabilityBoard> {
      return request<WorkspaceCapabilityBoard>(
        "/workspace/capabilities",
        workspaceCapabilityBoardQueryParams(options),
      );
    },

    /** Authoritative workspace tag board from `/workspace/tags` (C696). */
    getWorkspaceTags(options?: WorkspaceTagBoardOptions): Promise<WorkspaceTagBoard> {
      return request<WorkspaceTagBoard>(
        "/workspace/tags",
        workspaceTagBoardQueryParams(options),
      );
    },

    /** Authoritative workspace statistics rollup from `/workspace/stats` (C698). */
    getWorkspaceStats(options?: WorkspaceStatsOptions): Promise<WorkspaceStats> {
      return request<WorkspaceStats>("/workspace/stats", workspaceStatsQueryParams(options));
    },

    /** Authoritative workspace domain directory from `/workspace/domains`. */
    getWorkspaceDomains(options?: WorkspaceDomainsOptions): Promise<WorkspaceDomains> {
      return request<WorkspaceDomains>(
        "/workspace/domains",
        workspaceDomainsQueryParams(options),
      );
    },

    /** Authoritative workspace feed directory from `/workspace/feeds`. */
    getWorkspaceFeeds(options?: WorkspaceFeedsOptions): Promise<WorkspaceFeeds> {
      return request<WorkspaceFeeds>("/workspace/feeds", workspaceFeedsQueryParams(options));
    },

    /** Authoritative workspace peak-activity directory from `/workspace/peaks`. */
    getWorkspacePeaks(options?: WorkspacePeaksOptions): Promise<WorkspacePeaks> {
      return request<WorkspacePeaks>("/workspace/peaks", workspacePeaksQueryParams(options));
    },

    /** Authoritative workspace activity-trend directory from `/workspace/trends`. */
    getWorkspaceTrends(options?: WorkspaceTrendsOptions): Promise<WorkspaceTrends> {
      return request<WorkspaceTrends>("/workspace/trends", workspaceTrendsQueryParams(options));
    },

    /** Authoritative workspace activity-streak directory from `/workspace/streaks`. */
    getWorkspaceStreaks(options?: WorkspaceStreaksOptions): Promise<WorkspaceStreaks> {
      return request<WorkspaceStreaks>("/workspace/streaks", workspaceStreaksQueryParams(options));
    },

    /** Authoritative workspace activity weekday-profile directory from `/workspace/weekdays`. */
    getWorkspaceWeekdays(options?: WorkspaceWeekdaysOptions): Promise<WorkspaceWeekdays> {
      return request<WorkspaceWeekdays>("/workspace/weekdays", workspaceWeekdaysQueryParams(options));
    },

    /** Authoritative workspace user board from `/workspace/users` (C647). */
    getWorkspaceUsers(
      options?: WorkspaceUsersBoardOptions,
    ): Promise<WorkspaceUserBoard> {
      return request<WorkspaceUserBoard>(
        "/workspace/users",
        workspaceUsersBoardQueryParams(options),
      );
    },

    /** Authoritative workspace organization board from `/workspace/organizations` (C659). */
    getWorkspaceOrganizations(
      options?: WorkspaceOrganizationsBoardOptions,
    ): Promise<WorkspaceOrganizationBoard> {
      return request<WorkspaceOrganizationBoard>(
        "/workspace/organizations",
        workspaceOrganizationsBoardQueryParams(options),
      );
    },

    /** Authoritative workspace operation board from `/workspace/operations` (C663). */
    getWorkspaceOperations(
      options?: WorkspaceOperationsBoardOptions,
    ): Promise<WorkspaceOperationBoard> {
      return request<WorkspaceOperationBoard>(
        "/workspace/operations",
        workspaceOperationsBoardQueryParams(options),
      );
    },

    /** Authoritative workspace pipeline board from `/workspace/pipelines` (C667). */
    getWorkspacePipelines(
      options?: WorkspacePipelinesBoardOptions,
    ): Promise<WorkspacePipelineBoard> {
      return request<WorkspacePipelineBoard>(
        "/workspace/pipelines",
        workspacePipelinesBoardQueryParams(options),
      );
    },

    /** Authoritative workspace membership board from `/workspace/memberships` (C671). */
    getWorkspaceMemberships(
      options?: WorkspaceMembershipsBoardOptions,
    ): Promise<WorkspaceMembershipBoard> {
      return request<WorkspaceMembershipBoard>(
        "/workspace/memberships",
        workspaceMembershipsBoardQueryParams(options),
      );
    },

    /** Authoritative workspace search board from `/workspace/search` (C675). */
    getWorkspaceSearch(
      options?: WorkspaceSearchBoardOptions,
    ): Promise<WorkspaceSearchBoard> {
      return request<WorkspaceSearchBoard>(
        "/workspace/search",
        workspaceSearchBoardQueryParams(options),
      );
    },

    /** Authoritative workspace collaboration board from `/workspace/collaboration` (C680). */
    getWorkspaceCollaboration(
      options?: WorkspaceCollaborationBoardOptions,
    ): Promise<WorkspaceCollaborationBoard> {
      return request<WorkspaceCollaborationBoard>(
        "/workspace/collaboration",
        workspaceCollaborationBoardQueryParams(options),
      );
    },

    /** Authoritative workspace timeline board from `/workspace/timeline` (C683). */
    getWorkspaceTimeline(
      options?: WorkspaceTimelineBoardOptions,
    ): Promise<WorkspaceTimelineBoard> {
      return request<WorkspaceTimelineBoard>(
        "/workspace/timeline",
        workspaceTimelineBoardQueryParams(options),
      );
    },

    /** Authoritative workspace orchestration board from `/workspace/orchestration` (C686). */
    getWorkspaceOrchestration(
      options?: WorkspaceOrchestrationBoardOptions,
    ): Promise<WorkspaceOrchestrationBoard> {
      return request<WorkspaceOrchestrationBoard>(
        "/workspace/orchestration",
        workspaceOrchestrationBoardQueryParams(options),
      );
    },

    /** Authoritative cross-domain workspace calendar from `/workspace/calendar` (C690). */
    getWorkspaceCalendar(options?: WorkspaceCalendarOptions): Promise<WorkspaceCalendar> {
      return request<WorkspaceCalendar>(
        "/workspace/calendar",
        workspaceCalendarQueryParams(options),
      );
    },

    /** Authoritative job execution metrics derived by the backend `/jobs/stats`. */
    getJobStats(options?: JobStatsOptions): Promise<JobStats> {
      return request<JobStats>("/jobs/stats", jobStatsQueryParams(options));
    },

    /** Newest-first authoritative job feed derived by the backend `/jobs/feed` (C141). */
    getJobFeed(options?: JobFeedOptions): Promise<JobFeed> {
      return request<JobFeed>("/jobs/feed", jobFeedQueryParams(options));
    },

    /** Authoritative job-domain dashboard snapshot derived by `/jobs/overview` (C479). */
    getJobDomainOverview(
      options?: JobDomainOverviewOptions,
    ): Promise<JobDomainOverview> {
      return request<JobDomainOverview>(
        "/jobs/overview",
        jobDomainOverviewQueryParams(options),
      );
    },

    /** The backend derives the daily job calendar; the live transport forwards it. */
    getJobCalendar(options?: JobCalendarOptions): Promise<JobCalendar> {
      return request<JobCalendar>("/jobs/calendar", jobCalendarQueryParams(options));
    },

    /** Authoritative active dispatch queue derived by the backend `/jobs/queue` (C121). */
    getJobQueue(options?: JobQueueOptions): Promise<JobQueueView> {
      return request<JobQueueView>("/jobs/queue", jobQueueQueryParams(options));
    },

    /** The backend derives the daily asset calendar; the live transport forwards it. */
    getAssetCalendar(options?: AssetCalendarOptions): Promise<AssetCalendar> {
      return request<AssetCalendar>("/assets/calendar", assetCalendarQueryParams(options));
    },

    /** Authoritative asset inventory metrics derived by the backend `/assets/stats`. */
    getAssetStats(options?: AssetStatsOptions): Promise<AssetStats> {
      return request<AssetStats>("/assets/stats", assetStatsQueryParams(options));
    },

    /** Newest-first authoritative asset feed derived by the backend `/assets/feed`. */
    getAssetFeed(options?: AssetFeedOptions): Promise<AssetFeed> {
      return request<AssetFeed>("/assets/feed", assetFeedQueryParams(options));
    },

    /** Authoritative asset-domain dashboard snapshot derived by `/assets/overview` (C474). */
    getAssetDomainOverview(
      options?: AssetDomainOverviewOptions,
    ): Promise<AssetDomainOverview> {
      return request<AssetDomainOverview>(
        "/assets/overview",
        assetDomainOverviewQueryParams(options),
      );
    },

    /** Authoritative conversation metrics derived by the backend `/conversations/stats`. */
    getConversationStats(options?: ConversationStatsOptions): Promise<ConversationStats> {
      return request<ConversationStats>(
        "/conversations/stats",
        conversationStatsQueryParams(options),
      );
    },

    /** Authoritative conversation-domain dashboard snapshot derived by `/conversations/overview` (C488). */
    getConversationDomainOverview(
      options?: ConversationDomainOverviewOptions,
    ): Promise<ConversationDomainOverview> {
      return request<ConversationDomainOverview>(
        "/conversations/overview",
        conversationDomainOverviewQueryParams(options),
      );
    },

    /** Newest-first authoritative conversation feed derived by `/conversations/feed`. */
    getConversationFeed(options?: ConversationFeedOptions): Promise<ConversationFeed> {
      return request<ConversationFeed>("/conversations/feed", conversationFeedQueryParams(options));
    },

    /** Authoritative conversation calendar derived by the backend `/conversations/calendar`. */
    getConversationCalendar(options?: ConversationCalendarOptions): Promise<ConversationCalendar> {
      return request<ConversationCalendar>(
        "/conversations/calendar",
        conversationCalendarQueryParams(options),
      );
    },

    /** Newest-first authoritative message feed derived by `/messages/feed` (C329). */
    getMessageFeed(options?: MessageFeedOptions): Promise<MessageFeed> {
      return request<MessageFeed>("/messages/feed", messageFeedQueryParams(options));
    },

    /** Authoritative message calendar derived by the backend `/messages/calendar` (C414). */
    getMessageCalendar(options?: MessageCalendarOptions): Promise<MessageCalendar> {
      return request<MessageCalendar>("/messages/calendar", messageCalendarQueryParams(options));
    },

    /** Authoritative message metrics derived by `/messages/stats` (C333). */
    getMessageStats(options?: MessageStatsOptions): Promise<MessageStats> {
      return request<MessageStats>("/messages/stats", messageStatsQueryParams(options));
    },

    /** Compact authoritative message-domain dashboard snapshot from `/messages/overview` (C560). */
    getMessageDomainOverview(
      options?: MessageDomainOverviewOptions,
    ): Promise<MessageDomainOverview> {
      return request<MessageDomainOverview>(
        "/messages/overview",
        messageDomainOverviewQueryParams(options),
      );
    },

    /** Newest-first authoritative comment feed derived by `/comments/feed` (C149). */
    getCommentFeed(options?: CommentFeedOptions): Promise<CommentFeed> {
      return request<CommentFeed>("/comments/feed", commentFeedQueryParams(options));
    },

    /** The backend derives the daily comment calendar; the live transport forwards it. */
    getCommentCalendar(options?: CommentCalendarOptions): Promise<CommentCalendar> {
      return request<CommentCalendar>("/comments/calendar", commentCalendarQueryParams(options));
    },

    /** Authoritative comment metrics derived by `/comments/stats` (C165). */
    getCommentStats(options?: CommentStatsOptions): Promise<CommentStats> {
      return request<CommentStats>("/comments/stats", commentStatsQueryParams(options));
    },

    /** Authoritative comment-domain dashboard snapshot derived by `/comments/overview` (C500). */
    getCommentDomainOverview(
      options?: CommentDomainOverviewOptions,
    ): Promise<CommentDomainOverview> {
      return request<CommentDomainOverview>(
        "/comments/overview",
        commentDomainOverviewQueryParams(options),
      );
    },

    /**
     * Authoritative single-comment snapshot; the backend 404s on an unknown
     * comment, which is normalized to `undefined` like the other detail lookups
     * (C254).
     */
    async getCommentOverview(
      commentId: string,
      options?: CommentOverviewOptions,
    ): Promise<CommentOverview | undefined> {
      try {
        return await request<CommentOverview>(
          `/comments/${encodeURIComponent(commentId)}/overview`,
          commentOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Authoritative project portfolio metrics derived by the backend `/projects/stats`. */
    getProjectStats(options?: ProjectStatsOptions): Promise<ProjectStats> {
      return request<ProjectStats>("/projects/stats", projectStatsQueryParams(options));
    },

    /** Authoritative project-domain dashboard snapshot derived by `/projects/overview` (C483). */
    getProjectDomainOverview(
      options?: ProjectDomainOverviewOptions,
    ): Promise<ProjectDomainOverview> {
      return request<ProjectDomainOverview>(
        "/projects/overview",
        projectDomainOverviewQueryParams(options),
      );
    },

    /** Authoritative project calendar from the backend `/projects/calendar` (C423). */
    getProjectCalendar(options?: ProjectCalendarOptions): Promise<ProjectCalendar> {
      return request<ProjectCalendar>("/projects/calendar", projectCalendarQueryParams(options));
    },

    /** Newest-first authoritative project feed derived by the backend `/projects/feed` (C145). */
    getProjectFeed(options?: ProjectFeedOptions): Promise<ProjectFeed> {
      return request<ProjectFeed>("/projects/feed", projectFeedQueryParams(options));
    },

    /** Authoritative provider fleet metrics derived by the backend `/providers/stats`. */
    getProviderStats(options?: ProviderStatsOptions): Promise<ProviderStats> {
      return request<ProviderStats>("/providers/stats", providerStatsQueryParams(options));
    },

    /** Deterministic authoritative provider feed derived by the backend `/providers/feed` (C185). */
    getProviderFeed(options?: ProviderFeedOptions): Promise<ProviderFeed> {
      return request<ProviderFeed>("/providers/feed", providerFeedQueryParams(options));
    },

    /** Authoritative provider-fleet dashboard snapshot from GET /providers/overview (C517). */
    getProviderDomainOverview(
      options?: ProviderDomainOverviewOptions,
    ): Promise<ProviderDomainOverview> {
      return request<ProviderDomainOverview>(
        "/providers/overview",
        providerDomainOverviewQueryParams(options),
      );
    },

    /**
     * Authoritative single-provider overview; the backend 404s on an unknown
     * provider, which is normalized to `undefined` like the other detail
     * lookups (C217).
     */
    async getProviderOverview(providerId: string): Promise<ProviderOverview | undefined> {
      try {
        return await request<ProviderOverview>(
          `/providers/${encodeURIComponent(providerId)}/overview`,
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Authoritative extension registry/installation metrics derived by `/extensions/stats`. */
    getExtensionStats(options?: ExtensionStatsOptions): Promise<ExtensionStats> {
      return request<ExtensionStats>("/extensions/stats", extensionStatsQueryParams(options));
    },

    /** Newest-first authoritative extension installation feed derived by `/extensions/feed` (C173). */
    getExtensionFeed(options?: ExtensionFeedOptions): Promise<ExtensionFeed> {
      return request<ExtensionFeed>("/extensions/feed", extensionFeedQueryParams(options));
    },

    /** Authoritative extension-fleet dashboard snapshot from GET /extensions/overview (C521). */
    getExtensionDomainOverview(
      options?: ExtensionDomainOverviewOptions,
    ): Promise<ExtensionDomainOverview> {
      return request<ExtensionDomainOverview>(
        "/extensions/overview",
        extensionDomainOverviewQueryParams(options),
      );
    },

    /** Newest-first authoritative extension-installation calendar derived by `/extensions/calendar` (C442). */
    getExtensionCalendar(options?: ExtensionCalendarOptions): Promise<ExtensionCalendar> {
      return request<ExtensionCalendar>(
        "/extensions/calendar",
        extensionCalendarQueryParams(options),
      );
    },

    /**
     * Authoritative single-extension overview; the backend 404s on an unknown
     * extension, which is normalized to `undefined` like the other detail
     * lookups (C222).
     */
    async getExtensionOverview(extensionId: string): Promise<ExtensionOverview | undefined> {
      try {
        return await request<ExtensionOverview>(
          `/extensions/${encodeURIComponent(extensionId)}/overview`,
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Newest-first authoritative organization feed derived by `/orgs/feed` (C161). */
    getOrganizationFeed(options?: OrganizationFeedOptions): Promise<OrganizationFeed> {
      return request<OrganizationFeed>("/orgs/feed", organizationFeedQueryParams(options));
    },

    /** Authoritative organization calendar derived by `/orgs/calendar` (C458). */
    getOrganizationCalendar(options?: OrganizationCalendarOptions): Promise<OrganizationCalendar> {
      return request<OrganizationCalendar>(
        "/orgs/calendar",
        organizationCalendarQueryParams(options),
      );
    },

    /** Authoritative organization/membership metrics derived by `/orgs/stats`. */
    getOrganizationStats(options?: OrganizationStatsOptions): Promise<OrganizationStats> {
      return request<OrganizationStats>("/orgs/stats", organizationStatsQueryParams(options));
    },

    /** Authoritative organization-domain dashboard snapshot derived by `/orgs/overview` (C541). */
    getOrganizationDomainOverview(
      options?: OrganizationDomainOverviewOptions,
    ): Promise<OrganizationDomainOverview> {
      return request<OrganizationDomainOverview>(
        "/orgs/overview",
        organizationDomainOverviewQueryParams(options),
      );
    },

    /** Authoritative user/community metrics derived by `/users/stats` (C337). */
    getUserStats(options?: UserStatsOptions): Promise<UserStats> {
      return request<UserStats>("/users/stats", userStatsQueryParams(options));
    },

    /** Newest-first authoritative account feed derived by `/users/feed` (C341). */
    getUserFeed(options?: UserFeedOptions): Promise<UserFeed> {
      return request<UserFeed>("/users/feed", userFeedQueryParams(options));
    },

    /** Authoritative user/community dashboard snapshot derived by `/users/overview` (C550). */
    getUserDomainOverview(
      options?: UserDomainOverviewOptions,
    ): Promise<UserDomainOverview> {
      return request<UserDomainOverview>(
        "/users/overview",
        userDomainOverviewQueryParams(options),
      );
    },

    /** Authoritative user/account calendar derived by `/users/calendar` (C462). */
    getUserCalendar(options?: UserCalendarOptions): Promise<UserCalendar> {
      return request<UserCalendar>("/users/calendar", userCalendarQueryParams(options));
    },

    /**
     * Authoritative single-organization overview; the backend 404s on an unknown
     * organization, which is normalized to `undefined` like the other detail
     * lookups (C226).
     */
    async getOrganizationOverview(
      orgId: string,
      options?: OrganizationOverviewOptions,
    ): Promise<OrganizationOverview | undefined> {
      try {
        return await request<OrganizationOverview>(
          `/orgs/${encodeURIComponent(orgId)}/overview`,
          organizationOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /**
     * Authoritative single-user profile snapshot; the backend 404s on an unknown
     * user, which is normalized to `undefined` like the other detail lookups
     * (C262).
     */
    async getUserOverview(
      userId: string,
      options?: UserOverviewOptions,
    ): Promise<UserOverview | undefined> {
      try {
        return await request<UserOverview>(
          `/users/${encodeURIComponent(userId)}/overview`,
          userOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /**
     * Authoritative single-membership snapshot; the backend 404s on an unknown
     * organization, user or membership, which is normalized to `undefined` like
     * the other detail lookups (C266).
     */
    async getMembershipOverview(
      orgId: string,
      userId: string,
      options?: MembershipOverviewOptions,
    ): Promise<MembershipOverview | undefined> {
      try {
        return await request<MembershipOverview>(
          `/orgs/${encodeURIComponent(orgId)}/members/${encodeURIComponent(userId)}/overview`,
          membershipOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Newest-first authoritative membership feed derived by `/memberships/feed`. */
    getMembershipFeed(options?: MembershipFeedOptions): Promise<MembershipFeed> {
      return request<MembershipFeed>("/memberships/feed", membershipFeedQueryParams(options));
    },

    /** Authoritative membership metrics derived by `/memberships/stats` (C361). */
    getMembershipStats(options?: MembershipStatsOptions): Promise<MembershipStats> {
      return request<MembershipStats>("/memberships/stats", membershipStatsQueryParams(options));
    },

    /** Compact authoritative membership-domain dashboard snapshot from `/memberships/overview` (C564). */
    getMembershipDomainOverview(
      options?: MembershipDomainOverviewOptions,
    ): Promise<MembershipDomainOverview> {
      return request<MembershipDomainOverview>(
        "/memberships/overview",
        membershipDomainOverviewQueryParams(options),
      );
    },

    /** Authoritative membership calendar derived by `/memberships/calendar` (C439). */
    getMembershipCalendar(options?: MembershipCalendarOptions): Promise<MembershipCalendar> {
      return request<MembershipCalendar>(
        "/memberships/calendar",
        membershipCalendarQueryParams(options),
      );
    },

    /** Authoritative production-pipeline metrics derived by `/pipelines/stats`. */
    getPipelineStats(options?: PipelineStatsOptions): Promise<PipelineStats> {
      return request<PipelineStats>("/pipelines/stats", pipelineStatsQueryParams(options));
    },

    /** Authoritative production-pipeline calendar derived by `/pipelines/calendar` (C446). */
    getPipelineCalendar(options?: PipelineCalendarOptions): Promise<PipelineCalendar> {
      return request<PipelineCalendar>(
        "/pipelines/calendar",
        pipelineCalendarQueryParams(options),
      );
    },

    /** Newest-first authoritative production-pipeline feed derived by `/pipelines/feed` (C177). */
    getPipelineFeed(options?: PipelineFeedOptions): Promise<PipelineFeed> {
      return request<PipelineFeed>("/pipelines/feed", pipelineFeedQueryParams(options));
    },

    /** Authoritative pipeline-domain dashboard snapshot derived by `/pipelines/overview` (C466). */
    getPipelineOverview(options?: PipelineOverviewOptions): Promise<PipelineOverview> {
      return request<PipelineOverview>(
        "/pipelines/overview",
        pipelineOverviewQueryParams(options),
      );
    },

    /**
     * Authoritative single-chain snapshot; the backend 404s on an unknown chain,
     * which is normalized to `undefined` like the other detail lookups (C234).
     */
    async getChainOverview(
      chainId: string,
      options?: ChainOverviewOptions,
    ): Promise<ChainOverview | undefined> {
      try {
        return await request<ChainOverview>(
          `/pipelines/${encodeURIComponent(chainId)}/overview`,
          chainOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Authoritative asset-lineage metrics derived by `/lineage/stats`. */
    getLineageStats(options?: LineageStatsOptions): Promise<LineageStats> {
      return request<LineageStats>("/lineage/stats", lineageStatsQueryParams(options));
    },

    /** Newest-first authoritative asset lineage feed derived by `/lineage/feed` (C157). */
    getLineageFeed(options?: LineageFeedOptions): Promise<LineageFeed> {
      return request<LineageFeed>("/lineage/feed", lineageFeedQueryParams(options));
    },

    /** Authoritative lineage-domain dashboard snapshot from GET /lineage/overview (C525). */
    getLineageDomainOverview(
      options?: LineageDomainOverviewOptions,
    ): Promise<LineageDomainOverview> {
      return request<LineageDomainOverview>(
        "/lineage/overview",
        lineageDomainOverviewQueryParams(options),
      );
    },

    /** Authoritative lineage calendar derived by `/lineage/calendar` (C430). */
    getLineageCalendar(options?: LineageCalendarOptions): Promise<LineageCalendar> {
      return request<LineageCalendar>("/lineage/calendar", lineageCalendarQueryParams(options));
    },

    /**
     * Authoritative single-relationship snapshot; the backend 404s on an unknown
     * relationship (or one whose source is soft-deleted/unknown), normalized to
     * `undefined` like the other detail lookups (C258).
     */
    async getLineageOverview(
      relationshipId: string,
      options?: LineageOverviewOptions,
    ): Promise<LineageOverview | undefined> {
      try {
        return await request<LineageOverview>(
          `/lineage/${encodeURIComponent(relationshipId)}/overview`,
          lineageOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Authoritative collaboration metrics derived by `/collaboration/stats`. */
    getCollaborationStats(options?: CollaborationStatsOptions): Promise<CollaborationStats> {
      return request<CollaborationStats>(
        "/collaboration/stats",
        collaborationStatsQueryParams(options),
      );
    },

    /** Newest-first authoritative collaboration feed derived by `/collaboration/feed` (C197). */
    getCollaborationFeed(options?: CollaborationFeedOptions): Promise<CollaborationFeed> {
      return request<CollaborationFeed>(
        "/collaboration/feed",
        collaborationFeedQueryParams(options),
      );
    },

    /** Authoritative collaboration-domain dashboard snapshot from GET /collaboration/overview (C529). */
    getCollaborationDomainOverview(
      options?: CollaborationDomainOverviewOptions,
    ): Promise<CollaborationDomainOverview> {
      return request<CollaborationDomainOverview>(
        "/collaboration/overview",
        collaborationDomainOverviewQueryParams(options),
      );
    },

    /** Authoritative collaboration calendar derived by `/collaboration/calendar` (C454). */
    getCollaborationCalendar(
      options?: CollaborationCalendarOptions,
    ): Promise<CollaborationCalendar> {
      return request<CollaborationCalendar>(
        "/collaboration/calendar",
        collaborationCalendarQueryParams(options),
      );
    },

    /**
     * Authoritative single collaboration-signal snapshot; the backend 404s on a
     * well-formed key with no live signal, normalized to `undefined` like the
     * other detail lookups (C294). Malformed keys surface as 422.
     */
    async getCollaborationOverview(
      signalKey: string,
      options?: CollaborationOverviewOptions,
    ): Promise<CollaborationOverview | undefined> {
      try {
        return await request<CollaborationOverview>(
          `/collaboration/${encodeURIComponent(signalKey)}/overview`,
          collaborationOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Authoritative orchestration metrics derived by `/orchestration/stats`. */
    getOrchestrationStats(options?: OrchestrationStatsOptions): Promise<OrchestrationStats> {
      return request<OrchestrationStats>(
        "/orchestration/stats",
        orchestrationStatsQueryParams(options),
      );
    },

    /** Newest-first authoritative orchestration feed derived by `/orchestration/feed` (C181). */
    getOrchestrationFeed(options?: OrchestrationFeedOptions): Promise<OrchestrationFeed> {
      return request<OrchestrationFeed>("/orchestration/feed", orchestrationFeedQueryParams(options));
    },

    /** Authoritative orchestration-domain dashboard snapshot derived by `/orchestration/overview` (C470). */
    getOrchestrationOverview(
      options?: OrchestrationOverviewOptions,
    ): Promise<OrchestrationOverview> {
      return request<OrchestrationOverview>(
        "/orchestration/overview",
        orchestrationOverviewQueryParams(options),
      );
    },

    /** Authoritative orchestration calendar from `/orchestration/calendar` (C434). */
    getOrchestrationCalendar(
      options?: OrchestrationCalendarOptions,
    ): Promise<OrchestrationCalendar> {
      return request<OrchestrationCalendar>(
        "/orchestration/calendar",
        orchestrationCalendarQueryParams(options),
      );
    },

    /**
     * Authoritative single-plan snapshot; the backend 404s on an unknown plan,
     * which is normalized to `undefined` like the other detail lookups (C238).
     */
    async getPlanOverview(
      planId: string,
      options?: PlanOverviewOptions,
    ): Promise<PlanOverview | undefined> {
      try {
        return await request<PlanOverview>(
          `/orchestration/plans/${encodeURIComponent(planId)}/overview`,
          planOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /**
     * Authoritative single-run snapshot; the backend 404s on an unknown run,
     * which is normalized to `undefined` like the other detail lookups (C242).
     */
    async getRunOverview(
      runId: string,
      options?: RunOverviewOptions,
    ): Promise<RunOverview | undefined> {
      try {
        return await request<RunOverview>(
          `/orchestration/runs/${encodeURIComponent(runId)}/overview`,
          runOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Liveness probe; the router stays 200, so callers gate on `status`. */
    getHealth(): Promise<HealthResponse> {
      return request<HealthResponse>("/health");
    },

    /** API contract version + build identifier from GET /version. */
    getVersion(): Promise<VersionResponse> {
      return request<VersionResponse>("/version");
    },

    async getHomeSummary(): Promise<HomeSummary> {
      const [projects, assets, jobs, providers] = await Promise.all([
        request<Project[]>("/projects"),
        listAssets(),
        optional(() => listJobs(), [] as readonly Job[]),
        optional(() => request<Provider[]>("/providers"), [] as readonly Provider[]),
      ]);
      return {
        projects: projects
          .filter((project) => !project.archived)
          .map((project) => ({
            id: project.id,
            name: project.name,
            description: project.description ?? "",
            assetCount: assets.filter((asset) => asset.project_id === project.id).length,
            updatedAt: project.updated_at,
          })),
        recentAssets: newestFirst(assets).slice(0, 6),
        activeJobs: jobs.filter(
          (job) => job.status === "queued" || job.status === "running",
        ),
        providers: providers.map((provider) => ({
          id: provider.id,
          name: provider.name,
          status: provider.status,
          operations: (provider.capabilities ?? []).map((capability) => capability.operation_id),
        })),
      };
    },

    listProjects: () => request<Project[]>("/projects"),

    getProject: (projectId) => maybe(() => request<Project>(`/projects/${projectId}`)),

    listAssets,

    getAsset: (assetId) => maybe(() => request<Asset>(`/assets/${assetId}`)),

    updateAsset(assetId: string, body: AssetUpdate): Promise<Asset> {
      return request<Asset>(`/assets/${encodeURIComponent(assetId)}`, undefined, {
        method: "PATCH",
        body,
      });
    },

    async listRecentAssets(limit = 6): Promise<readonly Asset[]> {
      return newestFirst(await request<Asset[]>("/assets", { limit })).slice(0, limit);
    },

    listAssetsByProject: (projectId) => listAssets({ project_id: projectId }),

    listJobs: (projectId, status) =>
      listJobs({ project_id: projectId, status }),

    listJobsByProject: (projectId) => listJobs({ project_id: projectId }),

    getJob: (jobId) => maybe(() => request<Job>(`/jobs/${jobId}`)),

    /** Authoritative per-job execution log; the backend 404s on an unknown job. */
    async getJobLogs(
      jobId: string,
      options?: JobLogsOptions,
    ): Promise<JobLogFrame | undefined> {
      try {
        return await request<JobLogFrame>(
          `/jobs/${encodeURIComponent(jobId)}/logs`,
          jobLogsQueryParams(options),
        );
      } catch (cause) {
        // Detail lookups resolve to undefined; every other failure (e.g. a 422
        // for malformed filters) is surfaced to the hook.
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Recoverable job-event stream; the backend 404s on an unknown job. */
    async getJobEventFrame(
      jobId: string,
      options?: JobEventFrameOptions,
    ): Promise<JobEventFrame | undefined> {
      try {
        return await request<JobEventFrame>(
          `/jobs/${encodeURIComponent(jobId)}/events`,
          jobEventFrameQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    async getProjectDetail(projectId: string): Promise<ProjectDetail | undefined> {
      const project = await maybe(() => request<Project>(`/projects/${projectId}`));
      if (!project) return undefined;
      const [assets, jobs] = await Promise.all([
        listAssets({ project_id: projectId }),
        optional(() => listJobs({ project_id: projectId }), [] as readonly Job[]),
      ]);
      return { project, assets, jobs };
    },

    /**
     * Authoritative single-asset overview; the backend 404s on an unknown
     * asset, which is normalized to `undefined` like the other detail lookups.
     */
    async getAssetOverview(
      assetId: string,
      options?: AssetOverviewOptions,
    ): Promise<AssetOverview | undefined> {
      try {
        return await request<AssetOverview>(
          `/assets/${encodeURIComponent(assetId)}/overview`,
          assetOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /**
     * Authoritative single-asset-version overview; both 404s (unknown asset and
     * unknown version) normalize to `undefined` like the other detail lookups.
     */
    async getVersionOverview(
      assetId: string,
      version: number,
      options?: VersionOverviewOptions,
    ): Promise<VersionOverview | undefined> {
      try {
        return await request<VersionOverview>(
          `/assets/${encodeURIComponent(assetId)}/versions/${version}/overview`,
          versionOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /**
     * Authoritative single-project overview; the backend 404s on an unknown
     * project, which is normalized to `undefined` like the other detail lookups.
     */
    async getProjectOverview(
      projectId: string,
      options?: ProjectOverviewOptions,
    ): Promise<ProjectOverview | undefined> {
      try {
        return await request<ProjectOverview>(
          `/projects/${encodeURIComponent(projectId)}/overview`,
          projectOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /**
     * Authoritative single-conversation overview; the backend 404s on an
     * unknown conversation, which is normalized to `undefined` like the other
     * detail lookups.
     */
    async getConversationOverview(
      conversationId: string,
      options?: ConversationOverviewOptions,
    ): Promise<ConversationOverview | undefined> {
      try {
        return await request<ConversationOverview>(
          `/conversations/${encodeURIComponent(conversationId)}/overview`,
          conversationOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /**
     * Authoritative single-message overview; the backend 404s on an unknown
     * conversation or a message absent from it, both normalized to `undefined`
     * like the other detail lookups.
     */
    async getMessageOverview(
      conversationId: string,
      messageId: string,
      options?: MessageOverviewOptions,
    ): Promise<MessageOverview | undefined> {
      try {
        return await request<MessageOverview>(
          `/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/overview`,
          messageOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /**
     * Authoritative single-job overview; the backend 404s on an unknown job,
     * which is normalized to `undefined` like the other detail lookups.
     */
    async getJobOverview(
      jobId: string,
      options?: JobOverviewOptions,
    ): Promise<JobOverview | undefined> {
      try {
        return await request<JobOverview>(
          `/jobs/${encodeURIComponent(jobId)}/overview`,
          jobOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /**
     * Authoritative single-event overview; the backend 404s on an unknown job or
     * a sequence absent from it, both normalized to `undefined` like the other
     * detail lookups.
     */
    async getEventOverview(
      jobId: string,
      seq: number,
      options?: EventOverviewOptions,
    ): Promise<EventOverview | undefined> {
      try {
        return await request<EventOverview>(
          `/jobs/${encodeURIComponent(jobId)}/events/${seq}/overview`,
          eventOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    async getProjectAudit(
      projectId: string,
      query?: AuditQuery,
    ): Promise<AuditTrail | undefined> {
      try {
        return await request<AuditTrail>(
          `/projects/${encodeURIComponent(projectId)}/audit`,
          auditQueryParams(query),
        );
      } catch (cause) {
        // The authoritative endpoint 404s on unknown projects; detail lookups
        // resolve to undefined, but every other failure is surfaced to the hook.
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    listProviders: () => request<Provider[]>("/providers"),

    getProvider: (providerId) => maybe(() => request<Provider>(`/providers/${providerId}`)),

    async listWorkflowTemplates(projectId?: string): Promise<readonly Asset[]> {
      const templates = await request<Asset[]>("/assets", {
        type: "resource",
        tag: "template",
        project_id: projectId,
        limit: 200,
      });
      return [...templates].sort((a, b) => a.name.localeCompare(b.name));
    },

    /** Authoritative engine export paths for a project from GET /projects/{id}/exports (C14 follow-up). */
    getProjectExports(projectId: string): Promise<readonly ExportRow[]> {
      return request<ExportRow[]>(`/projects/${encodeURIComponent(projectId)}/exports`);
    },

    /** Authoritative engine export paths for one asset from GET /assets/{id}/exports (404 → undefined). */
    async getAssetExports(assetId: string): Promise<readonly ExportRow[] | undefined> {
      try {
        return await request<ExportRow[]>(`/assets/${encodeURIComponent(assetId)}/exports`);
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    getOperations: () => request<OperationCatalog>("/operations"),

    /** Deterministic authoritative operation feed derived by the backend `/operations/feed` (C189). */
    getOperationFeed(options?: OperationFeedOptions): Promise<OperationFeed> {
      return request<OperationFeed>("/operations/feed", operationFeedQueryParams(options));
    },

    /** Authoritative catalog metrics derived by the backend `/operations/stats`. */
    getOperationStats: () => request<OperationStats>("/operations/stats"),

    /** Authoritative operation-catalog dashboard snapshot derived by `/operations/overview` (C537). */
    getOperationDomainOverview(
      options?: OperationDomainOverviewOptions,
    ): Promise<OperationDomainOverview> {
      return request<OperationDomainOverview>(
        "/operations/overview",
        operationDomainOverviewQueryParams(options),
      );
    },

    /** Authoritative per-operation execution metrics derived by the backend `/operations/{id}/stats` (C345). */
    getOperationExecutionStats(
      operationId: string,
      options?: OperationExecutionStatsOptions,
    ): Promise<OperationExecutionStats> {
      return request<OperationExecutionStats>(
        `/operations/${encodeURIComponent(operationId)}/stats`,
        operationExecutionStatsQueryParams(options),
      );
    },

    /**
     * Newest-first authoritative job feed derived by the backend
     * `/operations/{id}/jobs` (C349); the backend 404 on an unknown operation is
     * surfaced to the hook like the other required snapshot queries.
     */
    getOperationJobFeed(
      operationId: string,
      options?: OperationJobFeedOptions,
    ): Promise<OperationJobFeed> {
      return request<OperationJobFeed>(
        `/operations/${encodeURIComponent(operationId)}/jobs`,
        operationJobFeedQueryParams(options),
      );
    },

    /**
     * Authoritative single-operation overview; the backend 404s on an unknown
     * operation, which is normalized to `undefined` like the other detail
     * lookups (C230).
     */
    async getOperationOverview(operationId: string): Promise<OperationOverview | undefined> {
      try {
        return await request<OperationOverview>(
          `/operations/${encodeURIComponent(operationId)}/overview`,
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Authoritative capability-catalog metrics derived by the backend `/capabilities/stats` (C310). */
    getCapabilityStats: () => request<CapabilityStats>("/capabilities/stats"),

    /** Deterministic authoritative capability feed derived by `/capabilities/feed`, optionally filtered/limited (C315). */
    getCapabilityFeed(options?: CapabilityFeedOptions): Promise<CapabilityFeed> {
      return request<CapabilityFeed>("/capabilities/feed", capabilityFeedQueryParams(options));
    },

    /** Authoritative capability-domain dashboard snapshot derived by `/capabilities/overview` (C545). */
    getCapabilityDomainOverview(
      options?: CapabilityDomainOverviewOptions,
    ): Promise<CapabilityDomainOverview> {
      return request<CapabilityDomainOverview>(
        "/capabilities/overview",
        capabilityDomainOverviewQueryParams(options),
      );
    },

    /**
     * Authoritative single-capability overview; the backend 404s on an unknown
     * capability (absent from both the catalog and every provider), which is
     * normalized to `undefined` like the other detail lookups (C298).
     */
    async getCapabilityOverview(operationId: string): Promise<CapabilityOverview | undefined> {
      try {
        return await request<CapabilityOverview>(
          `/capabilities/${encodeURIComponent(operationId)}/overview`,
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    async listCapabilities(operationId?: string): Promise<readonly CapabilityMatch[]> {
      // `/capabilities` may return flat rows or full providers depending on the
      // backend build; accept both so the picker never breaks during rollout.
      const raw = await request<unknown>("/capabilities", { operation_id: operationId });
      const rows = Array.isArray(raw) ? raw : [];
      const matches: CapabilityMatch[] = [];
      for (const row of rows) {
        if (!row || typeof row !== "object") continue;
        const item = row as Record<string, unknown>;
        if (typeof item["operation_id"] === "string") {
          if (operationId && item["operation_id"] !== operationId) continue;
          matches.push({
            provider_id: String(item["provider_id"] ?? ""),
            provider_name: String(item["provider_name"] ?? ""),
            location: (item["location"] as CapabilityMatch["location"]) ?? "local",
            status: (item["status"] as CapabilityMatch["status"]) ?? "available",
            operation_id: item["operation_id"],
            schema_versions: Array.isArray(item["schema_versions"])
              ? (item["schema_versions"] as string[])
              : [],
          });
          continue;
        }
        if (Array.isArray(item["capabilities"])) {
          const provider = row as Provider;
          for (const capability of provider.capabilities ?? []) {
            if (operationId && capability.operation_id !== operationId) continue;
            matches.push({
              provider_id: provider.id,
              provider_name: provider.name,
              location: provider.location,
              status: provider.status,
              operation_id: capability.operation_id,
              schema_versions: capability.schema_versions ?? [],
            });
          }
        }
      }
      return matches;
    },

    async listConversations(projectId: string): Promise<readonly Conversation[]> {
      const conversations = await request<Conversation[]>("/conversations", {
        project_id: projectId,
      });
      return [...conversations].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    },

    getConversation: (conversationId) =>
      maybe(() => request<Conversation>(`/conversations/${conversationId}`)),

    async listMessages(conversationId: string, limit?: number): Promise<readonly Message[]> {
      const messages = await request<Message[]>(`/conversations/${conversationId}/messages`, {
        limit,
      });
      const ordered = [...messages].sort((a, b) => a.created_at.localeCompare(b.created_at));
      return limit === undefined ? ordered : ordered.slice(-limit);
    },

    sendMessage(conversationId: string, body: MessageCreate): Promise<Message> {
      return request<Message>(
        `/conversations/${encodeURIComponent(conversationId)}/messages`,
        undefined,
        { method: "POST", body },
      );
    },

    openConversationStream(conversationId: string, resumeFrom?: number): ConversationStream {
      const suffix = resumeFrom === undefined ? "" : `?since=${resumeFrom}`;
      const url = `${root.replace(/^http/, "ws")}/conversations/${encodeURIComponent(conversationId)}/stream${suffix}`;
      const factory =
        options.webSocketImpl ??
        ((target: string) => new WebSocket(target) as unknown as StreamSocket);
      const socket = factory(url);
      return {
        onEvent(handler) {
          const listener = (event: { data?: unknown }) => {
            if (typeof event?.data !== "string") return;
            try {
              handler(parseStreamEvent(event.data));
            } catch {
              // Ignore malformed frames from older backend builds.
            }
          };
          socket.addEventListener("message", listener);
          return () => socket.removeEventListener("message", listener);
        },
        close() {
          socket.close();
        },
      };
    },

    login: (body) =>
      request<SessionResponse>("/auth/login", undefined, {
        method: "POST",
        body,
        auth: false,
      }),

    refreshSession: (body) =>
      request<TokenPair>("/auth/refresh", undefined, {
        method: "POST",
        body,
        auth: false,
      }),

    getSession: () => request<SessionResponse>("/auth/session"),

    logout: () => request<void>("/auth/logout", undefined, { method: "POST" }),

    getCurrentUser: () => request<User>("/auth/me"),

    listOrganizations: () => request<Organization[]>("/orgs"),

    getOrchestrationRun: (runId) =>
      maybe(() => request<OrchestrationRun>(`/orchestration/runs/${runId}`)),

    listPresence: (projectId) =>
      request<Presence[]>("/presence", { project_id: projectId }),

    async listComments(projectId, assetId): Promise<readonly Comment[]> {
      const comments = await request<Comment[]>("/comments", {
        project_id: projectId,
        asset_id: assetId,
      });
      return newestFirst(comments);
    },

    getStorageStats: (projectId) =>
      request<StorageStats>("/storage/stats", { project_id: projectId }),

    listExtensions: () => request<Extension[]>("/extensions"),

    getExtension: (extensionId) =>
      maybe(() => request<Extension>(`/extensions/${extensionId}`)),

    search(query: string, options?: SearchOptions): Promise<SearchResponse> {
      return request<SearchResponse>("/search", searchQueryParams(query, options));
    },

    /** Compact cross-domain autocomplete suggestions derived by `/search/suggest` (C353). */
    searchSuggest(query: string, options?: SearchSuggestOptions): Promise<SearchSuggestResponse> {
      return request<SearchSuggestResponse>("/search/suggest", searchSuggestQueryParams(query, options));
    },

    /** Newest-first authoritative searchable-document feed derived by `/search/feed` (C302). */
    getSearchFeed(options?: SearchFeedOptions): Promise<SearchFeed> {
      return request<SearchFeed>("/search/feed", searchFeedQueryParams(options));
    },

    /** Authoritative search-document calendar derived by `/search/calendar` (C450). */
    getSearchCalendar(options?: SearchCalendarOptions): Promise<SearchCalendar> {
      return request<SearchCalendar>("/search/calendar", searchCalendarQueryParams(options));
    },

    /**
     * Authoritative single searchable-document overview; the backend 404s on an
     * unknown document, normalized to `undefined` like other detail lookups.
     */
    async getSearchOverview(
      kind: SearchResultKind,
      id: string,
      options?: SearchOverviewOptions,
    ): Promise<SearchOverview | undefined> {
      try {
        return await request<SearchOverview>(
          `/search/${encodeURIComponent(kind)}/${encodeURIComponent(id)}/overview`,
          searchOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Authoritative search-index metrics derived by the backend `/search/stats`. */
    getSearchStats(options?: SearchStatsOptions): Promise<SearchStats> {
      return request<SearchStats>("/search/stats", searchStatsQueryParams(options));
    },

    /** Authoritative search-domain dashboard snapshot derived by `/search/overview` (C555). */
    getSearchDomainOverview(
      options?: SearchDomainOverviewOptions,
    ): Promise<SearchDomainOverview> {
      return request<SearchDomainOverview>(
        "/search/overview",
        searchDomainOverviewQueryParams(options),
      );
    },

    /** Authoritative upload-ticket metrics derived by the backend `/uploads/stats`. */
    getUploadStats(options?: UploadStatsOptions): Promise<UploadStats> {
      return request<UploadStats>("/uploads/stats", uploadStatsQueryParams(options));
    },

    /** Newest-first authoritative upload-ticket feed derived by the backend `/uploads/feed`. */
    getUploadFeed(options?: UploadFeedOptions): Promise<UploadFeed> {
      return request<UploadFeed>("/uploads/feed", uploadFeedQueryParams(options));
    },

    /** Authoritative upload-ticket calendar derived by the backend `/uploads/calendar`. */
    getUploadCalendar(options?: UploadCalendarOptions): Promise<UploadCalendar> {
      return request<UploadCalendar>("/uploads/calendar", uploadCalendarQueryParams(options));
    },

    /** Authoritative upload-domain dashboard snapshot derived by `/uploads/overview` (C504). */
    getUploadDomainOverview(
      options?: UploadDomainOverviewOptions,
    ): Promise<UploadDomainOverview> {
      return request<UploadDomainOverview>(
        "/uploads/overview",
        uploadDomainOverviewQueryParams(options),
      );
    },

    /**
     * Authoritative single-upload-ticket snapshot; the backend 404s on an
     * unknown ticket, which is normalized to `undefined` like the other detail
     * lookups (C246).
     */
    async getUploadOverview(uploadId: string): Promise<UploadOverview | undefined> {
      try {
        return await request<UploadOverview>(
          `/uploads/${encodeURIComponent(uploadId)}/overview`,
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Authoritative event-domain dashboard snapshot from GET /events/overview (C534). */
    getEventDomainOverview(
      options?: EventDomainOverviewOptions,
    ): Promise<EventDomainOverview> {
      return request<EventDomainOverview>(
        "/events/overview",
        eventDomainOverviewQueryParams(options),
      );
    },

    /** Authoritative job event stream metrics derived by the backend `/events/stats`. */
    getEventStats(options?: EventStatsOptions): Promise<EventStats> {
      return request<EventStats>("/events/stats", eventStatsQueryParams(options));
    },

    /** Newest-first authoritative job event feed derived by `/events/feed` (C169). */
    getEventFeed(options?: EventFeedOptions): Promise<EventFeed> {
      return request<EventFeed>("/events/feed", eventFeedQueryParams(options));
    },

    /** Authoritative event calendar derived by `/events/calendar` (C418). */
    getEventCalendar(options?: EventCalendarOptions): Promise<EventCalendar> {
      return request<EventCalendar>("/events/calendar", eventCalendarQueryParams(options));
    },

    /** Authoritative job retry metrics derived by the backend `/retries/stats`. */
    getRetryStats(options?: RetryStatsOptions): Promise<RetryStats> {
      return request<RetryStats>("/retries/stats", retryStatsQueryParams(options));
    },

    /** Newest-first authoritative job retry feed derived by `/retries/feed` (C193). */
    getRetryFeed(options?: RetryFeedOptions): Promise<RetryFeed> {
      return request<RetryFeed>("/retries/feed", retryFeedQueryParams(options));
    },

    /** Authoritative retry calendar derived by `/retries/calendar` (C426). */
    getRetryCalendar(options?: RetryCalendarOptions): Promise<RetryCalendar> {
      return request<RetryCalendar>("/retries/calendar", retryCalendarQueryParams(options));
    },

    /** Authoritative retry-domain dashboard snapshot derived by `/retries/overview` (C552). */
    getRetryDomainOverview(
      options?: RetryDomainOverviewOptions,
    ): Promise<RetryDomainOverview> {
      return request<RetryDomainOverview>(
        "/retries/overview",
        retryDomainOverviewQueryParams(options),
      );
    },

    /**
     * Authoritative single-retried-job snapshot; the backend 404s on an unknown
     * job or one with no accepted retries, both normalized to `undefined` like
     * the other detail lookups (C286).
     */
    async getRetryOverview(
      jobId: string,
      options?: RetryOverviewOptions,
    ): Promise<RetryOverview | undefined> {
      try {
        return await request<RetryOverview>(
          `/retries/${encodeURIComponent(jobId)}/overview`,
          retryOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** Authoritative asset version metrics derived by the backend `/versions/stats`. */
    getVersionStats(options?: VersionStatsOptions): Promise<VersionStats> {
      return request<VersionStats>("/versions/stats", versionStatsQueryParams(options));
    },

    /** Newest-first authoritative asset version feed derived by `/versions/feed` (C153). */
    getVersionFeed(options?: VersionFeedOptions): Promise<VersionFeed> {
      return request<VersionFeed>("/versions/feed", versionFeedQueryParams(options));
    },

    /** The backend derives the daily version calendar; the live transport forwards it. */
    getVersionCalendar(options?: VersionCalendarOptions): Promise<VersionCalendar> {
      return request<VersionCalendar>("/versions/calendar", versionCalendarQueryParams(options));
    },

    /** Authoritative version-domain dashboard snapshot derived by `/versions/overview` (C496). */
    getVersionDomainOverview(
      options?: VersionDomainOverviewOptions,
    ): Promise<VersionDomainOverview> {
      return request<VersionDomainOverview>(
        "/versions/overview",
        versionDomainOverviewQueryParams(options),
      );
    },

    /** Authoritative publish-receipt metrics derived by the backend `/publishes/stats`. */
    getPublishStats(options?: PublishStatsOptions): Promise<PublishStats> {
      return request<PublishStats>("/publishes/stats", publishStatsQueryParams(options));
    },

    /** Authoritative publish-domain dashboard snapshot derived by `/publishes/overview` (C492). */
    getPublishDomainOverview(
      options?: PublishDomainOverviewOptions,
    ): Promise<PublishDomainOverview> {
      return request<PublishDomainOverview>(
        "/publishes/overview",
        publishDomainOverviewQueryParams(options),
      );
    },

    /** Newest-first authoritative publish feed derived by the backend `/publishes`. */
    getPublishFeed(options?: PublishFeedOptions): Promise<PublishFeed> {
      return request<PublishFeed>("/publishes", publishFeedQueryParams(options));
    },

    /** The backend derives the daily publish calendar; the live transport forwards it. */
    getPublishCalendar(options?: PublishCalendarOptions): Promise<PublishCalendar> {
      return request<PublishCalendar>("/publishes/calendar", publishCalendarQueryParams(options));
    },

    /**
     * Authoritative single-publication snapshot; the backend 404s on an unknown
     * asset or one without a usable receipt, both normalized to `undefined` like
     * the other detail lookups (C278).
     */
    async getPublishOverview(
      assetId: string,
      options?: PublishOverviewOptions,
    ): Promise<PublishOverview | undefined> {
      try {
        return await request<PublishOverview>(
          `/publishes/${encodeURIComponent(assetId)}/overview`,
          publishOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    getTags(options?: TagOptions): Promise<TagIndex> {
      return request<TagIndex>("/tags", tagQueryParams(options));
    },

    /**
     * Authoritative single-tag snapshot; the backend 404s on an unknown tag or
     * project scope, both normalized to `undefined` like the other detail
     * lookups (C282).
     */
    async getTagOverview(
      tag: string,
      options?: TagOverviewOptions,
    ): Promise<TagOverview | undefined> {
      try {
        return await request<TagOverview>(
          `/tags/${encodeURIComponent(tag)}/overview`,
          tagOverviewQueryParams(options),
        );
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },

    /** The backend derives the daily tag calendar; the live transport forwards it (unknown project 404s surface to the hook). */
    getTagCalendar(options?: TagCalendarOptions): Promise<TagCalendar> {
      return request<TagCalendar>("/tags/calendar", tagCalendarQueryParams(options));
    },

    /** Authoritative tag-domain dashboard snapshot from GET /tags/overview (unknown project 404s surface to the hook). */
    getTagDomainOverview(options?: TagDomainOverviewOptions): Promise<TagDomainOverview> {
      return request<TagDomainOverview>("/tags/overview", tagDomainOverviewQueryParams(options));
    },

    /** Newest-first authoritative tag feed from GET /tags/feed (unknown project 404s surface to the hook). */
    getTagFeed(options?: TagFeedOptions): Promise<TagFeed> {
      return request<TagFeed>("/tags/feed", tagFeedQueryParams(options));
    },

    /** Authoritative tag-index metrics from GET /tags/stats (unknown project 404s surface to the hook). */
    getTagStats(options?: TagStatsOptions): Promise<TagStats> {
      return request<TagStats>("/tags/stats", tagStatsQueryParams(options));
    },

    async getAssetImpact(
      assetId: string,
      options?: ImpactOptions,
    ): Promise<AssetImpact | undefined> {
      try {
        return await request<AssetImpact>(
          `/assets/${encodeURIComponent(assetId)}/impact`,
          impactQueryParams(options),
        );
      } catch (cause) {
        // The authoritative endpoint 404s on unknown roots; detail lookups
        // resolve to undefined, but every other failure is surfaced to the hook.
        if (cause instanceof ApiError && cause.status === 404) return undefined;
        throw cause;
      }
    },
  };
}
