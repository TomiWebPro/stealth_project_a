import type { UseMutationResult, UseQueryResult } from "@tanstack/react-query";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useApiClient } from "../app/apiContext";
import type { ActivityOptions } from "../lib/activity";
import type { ActivityCalendarOptions } from "../lib/activityCalendar";
import type { JobCalendarOptions } from "../lib/jobCalendar";
import type { TimelineOptions } from "../lib/timeline";
import type { TimelineCalendarOptions } from "../lib/timelineCalendar";
import type { TimelineDomainOverviewOptions } from "../lib/timelineDomainOverview";
import type { TimelineOverviewOptions } from "../lib/timelineOverview";
import type { TimelineStatsOptions } from "../lib/timelineStats";
import type { ActivityOverviewOptions } from "../lib/activityOverview";
import type { ActivityStatsOptions } from "../lib/activityStats";
import type { ActivityDomainOverviewOptions } from "../lib/activityDomainOverview";
import type { ProviderDomainOverviewOptions } from "../lib/providerDomainOverview";
import type { AssetCalendarOptions } from "../lib/assetCalendar";
import type { AssetDomainOverviewOptions } from "../lib/assetDomainOverview";
import type { AssetFeedOptions } from "../lib/assetFeed";
import type { AssetOverviewOptions } from "../lib/assetOverview";
import type { VersionOverviewOptions } from "../lib/versionOverview";
import type { AssetStatsOptions } from "../lib/assetStats";
import type { AuditQuery } from "../lib/audit";
import type { CapabilityFeedOptions } from "../lib/capabilityFeed";
import type { CapabilityDomainOverviewOptions } from "../lib/capabilityDomainOverview";
import type { CapabilityMatch } from "../lib/catalog";
import type { ChainOverviewOptions } from "../lib/chainOverview";
import type { CollaborationCalendarOptions } from "../lib/collaborationCalendar";
import type { CollaborationDomainOverviewOptions } from "../lib/collaborationDomainOverview";
import type { CollaborationFeedOptions } from "../lib/collaborationFeed";
import type { CollaborationOverviewOptions } from "../lib/collaborationOverview";
import type { CollaborationStatsOptions } from "../lib/collaborationStats";
import type { CommentCalendarOptions } from "../lib/commentCalendar";
import type { CommentDomainOverviewOptions } from "../lib/commentDomainOverview";
import type { CommentStatsOptions } from "../lib/commentStats";
import type { CommentFeedOptions } from "../lib/commentFeed";
import type { CommentOverviewOptions } from "../lib/commentOverview";
import type { ConversationCalendarOptions } from "../lib/conversationCalendar";
import type { ConversationDomainOverviewOptions } from "../lib/conversationDomainOverview";
import type { ConversationFeedOptions } from "../lib/conversationFeed";
import type { ConversationOverviewOptions } from "../lib/conversationOverview";
import type { ConversationStatsOptions } from "../lib/conversationStats";
import type { DashboardOptions } from "../lib/dashboard";
import type { EventCalendarOptions } from "../lib/eventCalendar";
import type { EventDomainOverviewOptions } from "../lib/eventDomainOverview";
import type { OperationDomainOverviewOptions } from "../lib/operationDomainOverview";
import type { EventFeedOptions } from "../lib/eventFeed";
import type { EventOverviewOptions } from "../lib/eventOverview";
import type { EventStatsOptions } from "../lib/eventStats";
import type { ExtensionCalendarOptions } from "../lib/extensionCalendar";
import type { ExtensionDomainOverviewOptions } from "../lib/extensionDomainOverview";
import type { ExtensionFeedOptions } from "../lib/extensionFeed";
import type { ExtensionStatsOptions } from "../lib/extensionStats";
import type { LineageDomainOverviewOptions } from "../lib/lineageDomainOverview";
import type { HomeSummary } from "../lib/homeSummary";
import type { ImpactOptions } from "../lib/impact";
import type { ExportRow } from "../lib/exports";
import type { JobDomainOverviewOptions } from "../lib/jobDomainOverview";
import type { JobEventFrameOptions } from "../lib/jobEventFrame";
import type { JobFeedOptions } from "../lib/jobFeed";
import type { JobLogsOptions } from "../lib/jobLogs";
import type { JobOverviewOptions } from "../lib/jobOverview";
import type { JobQueueOptions } from "../lib/jobQueue";
import type { JobStatsOptions } from "../lib/jobStats";
import type { LineageCalendarOptions } from "../lib/lineageCalendar";
import type { LineageFeedOptions } from "../lib/lineageFeed";
import type { LineageOverviewOptions } from "../lib/lineageOverview";
import type { LineageStatsOptions } from "../lib/lineageStats";
import type { OperationFeedOptions } from "../lib/operationFeed";
import type { OperationJobFeedOptions } from "../lib/operationJobFeed";
import type { OperationExecutionStatsOptions } from "../lib/operationExecutionStats";
import type { OrganizationDomainOverviewOptions } from "../lib/organizationDomainOverview";
import type { UserDomainOverviewOptions } from "../lib/userDomainOverview";
import type { OrganizationCalendarOptions } from "../lib/organizationCalendar";
import type { OrganizationFeedOptions } from "../lib/organizationFeed";
import type { OrganizationOverviewOptions } from "../lib/organizationOverview";
import type { MembershipOverviewOptions } from "../lib/membershipOverview";
import type { MembershipFeed, MembershipFeedOptions } from "../lib/membershipFeed";
import type { MembershipStats, MembershipStatsOptions } from "../lib/membershipStats";
import type { MembershipDomainOverviewOptions } from "../lib/membershipDomainOverview";
import type { MembershipCalendar, MembershipCalendarOptions } from "../lib/membershipCalendar";
import type { MessageOverviewOptions } from "../lib/messageOverview";
import type { MessageCalendarOptions } from "../lib/messageCalendar";
import type { MessageFeedOptions } from "../lib/messageFeed";
import type { MessageDomainOverviewOptions } from "../lib/messageDomainOverview";
import type { MessageStatsOptions } from "../lib/messageStats";
import type { UserOverviewOptions } from "../lib/userOverview";
import type { OrganizationStatsOptions } from "../lib/organizationStats";
import type { UserCalendarOptions } from "../lib/userCalendar";
import type { UserFeedOptions } from "../lib/userFeed";
import type { UserStatsOptions } from "../lib/userStats";
import type { OrchestrationStatsOptions } from "../lib/orchestrationStats";
import type { OrchestrationFeedOptions } from "../lib/orchestrationFeed";
import type { OrchestrationOverviewOptions } from "../lib/orchestrationOverview";
import type { OrchestrationCalendarOptions } from "../lib/orchestrationCalendar";
import type { PipelineCalendarOptions } from "../lib/pipelineCalendar";
import type { PipelineFeedOptions } from "../lib/pipelineFeed";
import type { PipelineOverviewOptions } from "../lib/pipelineOverview";
import type { PipelineStatsOptions } from "../lib/pipelineStats";
import type { PlanOverviewOptions } from "../lib/planOverview";
import type { RunOverviewOptions } from "../lib/runOverview";
import type { ProjectDetail } from "../lib/projectDetail";
import type { ProjectCalendarOptions } from "../lib/projectCalendar";
import type { ProjectDomainOverviewOptions } from "../lib/projectDomainOverview";
import type { ProjectFeedOptions } from "../lib/projectFeed";
import type { ProjectOverviewOptions } from "../lib/projectOverview";
import type { ProjectStatsOptions } from "../lib/projectStats";
import type { ProviderFeedOptions } from "../lib/providerFeed";
import type { ProviderStatsOptions } from "../lib/providerStats";
import type { PublishCalendarOptions } from "../lib/publishCalendar";
import type { PublishDomainOverviewOptions } from "../lib/publishDomainOverview";
import type { PublishFeedOptions } from "../lib/publishFeed";
import type { PublishOverviewOptions } from "../lib/publishOverview";
import type { PublishStatsOptions } from "../lib/publishStats";
import type { RetryCalendarOptions } from "../lib/retryCalendar";
import type { RetryDomainOverviewOptions } from "../lib/retryDomainOverview";
import type { RetryFeedOptions } from "../lib/retryFeed";
import type { RetryOverviewOptions } from "../lib/retryOverview";
import type { RetryStatsOptions } from "../lib/retryStats";
import type { SearchOptions } from "../lib/search";
import type { SearchCalendarOptions } from "../lib/searchCalendar";
import type { SearchDomainOverviewOptions } from "../lib/searchDomainOverview";
import type { SearchFeedOptions } from "../lib/searchFeed";
import type { SearchOverviewOptions } from "../lib/searchOverview";
import type { SearchStatsOptions } from "../lib/searchStats";
import type { SearchSuggestOptions } from "../lib/searchSuggest";
import type { TagCalendarOptions } from "../lib/tagCalendar";
import type { TagDomainOverviewOptions } from "../lib/tagDomainOverview";
import type { TagFeedOptions } from "../lib/tagFeed";
import type { TagOptions } from "../lib/tags";
import type { TagOverviewOptions } from "../lib/tagOverview";
import type { TagStatsOptions } from "../lib/tagStats";
import type { UploadCalendarOptions } from "../lib/uploadCalendar";
import type { UploadDomainOverviewOptions } from "../lib/uploadDomainOverview";
import type { UploadFeedOptions } from "../lib/uploadFeed";
import type { UploadStatsOptions } from "../lib/uploadStats";
import type { VersionCalendarOptions } from "../lib/versionCalendar";
import type { VersionDomainOverviewOptions } from "../lib/versionDomainOverview";
import type { VersionFeedOptions } from "../lib/versionFeed";
import type { VersionStatsOptions } from "../lib/versionStats";
import type { WorkspaceHealthOptions } from "../lib/workspaceHealth";
import type { WorkspaceOverviewOptions } from "../lib/workspaceOverview";
import type { WorkspaceProjectBoardOptions } from "../lib/workspaceProjects";
import type { WorkspaceAssetBoardOptions } from "../lib/workspaceAssets";
import type { WorkspaceJobBoardOptions } from "../lib/workspaceJobs";
import type { WorkspaceConversationBoardOptions } from "../lib/workspaceConversations";
import type { WorkspaceCommentBoardOptions } from "../lib/workspaceComments";
import type { WorkspaceUploadBoardOptions } from "../lib/workspaceUploads";
import type { WorkspacePublishBoardOptions } from "../lib/workspacePublishes";
import type { WorkspaceActivityBoardOptions } from "../lib/workspaceActivity";
import type { WorkspaceMessagesBoardOptions } from "../lib/workspaceMessages";
import type { WorkspaceRetriesBoardOptions } from "../lib/workspaceRetries";
import type { WorkspaceExtensionsBoardOptions } from "../lib/workspaceExtensions";
import type { WorkspaceProvidersBoardOptions } from "../lib/workspaceProviders";
import type {
  WorkspaceCapabilityBoard,
  WorkspaceCapabilityBoardOptions,
} from "../lib/workspaceCapabilities";
import type { WorkspaceTagBoard, WorkspaceTagBoardOptions } from "../lib/workspaceTags";
import type { WorkspaceStats, WorkspaceStatsOptions } from "../lib/workspaceStats";
import type { WorkspaceDomains, WorkspaceDomainsOptions } from "../lib/workspaceDomains";
import type { WorkspaceFeeds, WorkspaceFeedsOptions } from "../lib/workspaceFeeds";
import type { WorkspacePeaks, WorkspacePeaksOptions } from "../lib/workspacePeaks";
import type { WorkspaceTrends, WorkspaceTrendsOptions } from "../lib/workspaceTrends";
import type { WorkspaceStreaks, WorkspaceStreaksOptions } from "../lib/workspaceStreaks";
import type { WorkspaceWeekdaysOptions } from "../lib/workspaceWeekdays";
import type { WorkspaceUsersBoardOptions } from "../lib/workspaceUsers";
import type { WorkspaceOrganizationsBoardOptions } from "../lib/workspaceOrganizations";
import type { WorkspaceOperationsBoardOptions } from "../lib/workspaceOperations";
import type { WorkspacePipelinesBoardOptions } from "../lib/workspacePipelines";
import type { WorkspaceMembershipsBoardOptions } from "../lib/workspaceMemberships";
import type { WorkspaceSearchBoardOptions } from "../lib/workspaceSearch";
import type { WorkspaceCollaborationBoardOptions } from "../lib/workspaceCollaboration";
import type { WorkspaceTimelineBoardOptions } from "../lib/workspaceTimeline";
import type { WorkspaceOrchestrationBoardOptions } from "../lib/workspaceOrchestration";
import type { WorkspaceCalendarOptions } from "../lib/workspaceCalendar";
import type { WorkspaceEventBoardOptions } from "../lib/workspaceEvents";
import type { WorkspaceVersionBoardOptions } from "../lib/workspaceVersions";
import type { WorkspaceLineageBoardOptions } from "../lib/workspaceLineage";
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
  HealthResponse,
  VersionResponse,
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
  LoginRequest,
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
  MembershipDomainOverview,
  MembershipOverview,
  UserCalendar,
  UserDomainOverview,
  UserFeed,
  UserOverview,
  UserStats,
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
  RunOverview,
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
  RefreshRequest,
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
  StreamEvent,
  TagCalendar,
  TagDomainOverview,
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
} from "../lib/types";
import { queryKeys } from "../lib/queryKeys";

/** Authoritative liveness probe from `GET /health`; callers gate on `status`. */
export function useHealth(): UseQueryResult<HealthResponse> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.health.probe(),
    queryFn: () => api.getHealth(),
  });
}

/** Authoritative API contract version + build identifier from `GET /version`. */
export function useVersion(): UseQueryResult<VersionResponse> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.version.current(),
    queryFn: () => api.getVersion(),
  });
}

export function useHomeSummary(): UseQueryResult<HomeSummary> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.home.summary(),
    queryFn: () => api.getHomeSummary(),
  });
}

/** Newest-first authoritative workspace activity feed (C29). */
export function useActivity(options?: ActivityOptions): UseQueryResult<ActivityFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.activity.feed(options),
    queryFn: () => api.getActivity(options),
  });
}

/** Authoritative activity calendar from `/activity/calendar`, optionally project-scoped (C382). */
export function useActivityCalendar(
  options?: ActivityCalendarOptions,
): UseQueryResult<ActivityCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.activityCalendar.calendar(options),
    queryFn: () => api.getActivityCalendar(options),
  });
}

/** Authoritative activity-domain dashboard snapshot from `/activity/overview`, optionally project-scoped (C513). */
export function useActivityDomainOverview(
  options?: ActivityDomainOverviewOptions,
): UseQueryResult<ActivityDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.activityDomainOverview.overview(options),
    queryFn: () => api.getActivityDomainOverview(options),
  });
}

/** Newest-first authoritative unified workspace timeline (C365). */
export function useTimeline(options?: TimelineOptions): UseQueryResult<Timeline> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.timeline.feed(options),
    queryFn: () => api.getTimeline(options),
  });
}

/** Authoritative timeline activity calendar from `/timeline/calendar`, optionally project-scoped (C378). */
export function useTimelineCalendar(
  options?: TimelineCalendarOptions,
): UseQueryResult<TimelineCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.timelineCalendar.calendar(options),
    queryFn: () => api.getTimelineCalendar(options),
  });
}

/** Authoritative timeline metrics from `/timeline/stats`, optionally project-scoped (C369). */
export function useTimelineStats(
  options?: TimelineStatsOptions,
): UseQueryResult<TimelineStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.timelineStats.summary(options),
    queryFn: () => api.getTimelineStats(options),
  });
}

/** Compact authoritative timeline-domain dashboard snapshot from `/timeline/overview`, optionally project/kind scoped (C570). */
export function useTimelineDomainOverview(
  options?: TimelineDomainOverviewOptions,
): UseQueryResult<TimelineDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.timelineDomainOverview.overview(options),
    queryFn: () => api.getTimelineDomainOverview(options),
  });
}

/**
 * Authoritative single timeline-entry snapshot (identity, joined project,
 * project-scoped counts and same-project siblings) from
 * `/timeline/{kind}:{uuid}/overview` (C374).
 */
export function useTimelineOverview(
  entryKey: string,
  options?: TimelineOverviewOptions,
): UseQueryResult<TimelineOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.timelineOverview.detail(entryKey, options),
    queryFn: () => api.getTimelineOverview(entryKey, options),
  });
}

/** Authoritative activity metrics from `/activity/stats`, optionally project-scoped (C89). */
export function useActivityStats(
  options?: ActivityStatsOptions,
): UseQueryResult<ActivityStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.activityStats.summary(options),
    queryFn: () => api.getActivityStats(options),
  });
}

/**
 * Authoritative single activity-event snapshot (identity, joined project,
 * project-scoped counts and same-project siblings) from `/activity/{id}/overview`
 * (C290); a well-formed id with no live event resolves to `undefined`.
 */
export function useActivityOverview(
  eventId: string,
  options?: ActivityOverviewOptions,
): UseQueryResult<ActivityOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.activityOverview.detail(eventId, options),
    queryFn: () => api.getActivityOverview(eventId, options),
  });
}

/** Authoritative workspace snapshot from the backend `/dashboard` endpoint (C25). */
export function useDashboard(options?: DashboardOptions): UseQueryResult<DashboardSummary> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.dashboard.summary(options),
    queryFn: () => api.getDashboard(options),
  });
}

/** Authoritative workspace operational-health snapshot from `/workspace/health`, optionally project-scoped (C577). */
export function useWorkspaceHealth(
  options?: WorkspaceHealthOptions,
): UseQueryResult<WorkspaceHealth> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceHealth.summary(options),
    queryFn: () => api.getWorkspaceHealth(options),
  });
}

/** Authoritative workspace command-center snapshot from `/workspace/overview`, optionally project-scoped (C581). */
export function useWorkspaceOverview(
  options?: WorkspaceOverviewOptions,
): UseQueryResult<WorkspaceOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceOverview.summary(options),
    queryFn: () => api.getWorkspaceOverview(options),
  });
}

/** Authoritative workspace project board from `/workspace/projects`, optionally status/limit filtered (C585). */
export function useWorkspaceProjectBoard(
  options?: WorkspaceProjectBoardOptions,
): UseQueryResult<WorkspaceProjectBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceProjects.board(options),
    queryFn: () => api.getWorkspaceProjectBoard(options),
  });
}

/** Authoritative workspace asset board from `/workspace/assets`, optionally type/status/project/limit filtered (C588). */
export function useWorkspaceAssetBoard(
  options?: WorkspaceAssetBoardOptions,
): UseQueryResult<WorkspaceAssetBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceAssets.board(options),
    queryFn: () => api.getWorkspaceAssetBoard(options),
  });
}

/** Authoritative workspace job board from `/workspace/jobs`, optionally status/project/limit filtered (C588). */
export function useWorkspaceJobBoard(
  options?: WorkspaceJobBoardOptions,
): UseQueryResult<WorkspaceJobBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceJobs.board(options),
    queryFn: () => api.getWorkspaceJobBoard(options),
  });
}

/** Authoritative workspace conversation board from `/workspace/conversations`, optionally role/project/limit filtered. */
export function useWorkspaceConversationBoard(
  options?: WorkspaceConversationBoardOptions,
): UseQueryResult<WorkspaceConversationBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceConversations.board(options),
    queryFn: () => api.getWorkspaceConversationBoard(options),
  });
}

/** Authoritative workspace comment board from `/workspace/comments`, optionally reference/project/limit filtered. */
export function useWorkspaceCommentBoard(
  options?: WorkspaceCommentBoardOptions,
): UseQueryResult<WorkspaceCommentBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceComments.board(options),
    queryFn: () => api.getWorkspaceCommentBoard(options),
  });
}

/** Authoritative workspace upload board from `/workspace/uploads`, optionally status/project/limit filtered. */
export function useWorkspaceUploadBoard(
  options?: WorkspaceUploadBoardOptions,
): UseQueryResult<WorkspaceUploadBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceUploads.board(options),
    queryFn: () => api.getWorkspaceUploadBoard(options),
  });
}

/** Authoritative workspace publish board from `/workspace/publishes`, optionally type/project/limit filtered. */
export function useWorkspacePublishBoard(
  options?: WorkspacePublishBoardOptions,
): UseQueryResult<WorkspacePublishBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspacePublishes.board(options),
    queryFn: () => api.getWorkspacePublishBoard(options),
  });
}

/** Authoritative workspace event board from `/workspace/events`, optionally type/project/limit filtered. */
export function useWorkspaceEvents(
  options?: WorkspaceEventBoardOptions,
): UseQueryResult<WorkspaceEventBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceEvents.board(options),
    queryFn: () => api.getWorkspaceEvents(options),
  });
}

/** Authoritative workspace version board from `/workspace/versions`, optionally project/limit filtered. */
export function useWorkspaceVersions(
  options?: WorkspaceVersionBoardOptions,
): UseQueryResult<WorkspaceVersionBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceVersions.board(options),
    queryFn: () => api.getWorkspaceVersions(options),
  });
}

/** Authoritative workspace lineage board from `/workspace/lineage`, optionally project/limit filtered. */
export function useWorkspaceLineage(
  options?: WorkspaceLineageBoardOptions,
): UseQueryResult<WorkspaceLineageBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceLineage.board(options),
    queryFn: () => api.getWorkspaceLineage(options),
  });
}

/** Authoritative workspace activity board from `/workspace/activity`, optionally kind/project/limit filtered. */
export function useWorkspaceActivity(
  options?: WorkspaceActivityBoardOptions,
): UseQueryResult<WorkspaceActivityBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceActivity.board(options),
    queryFn: () => api.getWorkspaceActivity(options),
  });
}

/** Authoritative workspace message board from `/workspace/messages`, optionally role/project/limit filtered. */
export function useWorkspaceMessages(
  options?: WorkspaceMessagesBoardOptions,
): UseQueryResult<WorkspaceMessageBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceMessages.board(options),
    queryFn: () => api.getWorkspaceMessages(options),
  });
}

/** Authoritative workspace retry board from `/workspace/retries`, optionally status/project/limit filtered. */
export function useWorkspaceRetries(
  options?: WorkspaceRetriesBoardOptions,
): UseQueryResult<WorkspaceRetryBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceRetries.board(options),
    queryFn: () => api.getWorkspaceRetries(options),
  });
}

/** Authoritative workspace extension board from `/workspace/extensions`, optionally type/status/limit filtered. */
export function useWorkspaceExtensions(
  options?: WorkspaceExtensionsBoardOptions,
): UseQueryResult<WorkspaceExtensionBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceExtensions.board(options),
    queryFn: () => api.getWorkspaceExtensions(options),
  });
}

/** Authoritative workspace provider board from `/workspace/providers`, optionally location/status/limit filtered (C643). */
export function useWorkspaceProviders(
  options?: WorkspaceProvidersBoardOptions,
): UseQueryResult<WorkspaceProviderBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceProviders.board(options),
    queryFn: () => api.getWorkspaceProviders(options),
  });
}

/** Authoritative workspace capability board from `/workspace/capabilities`, optionally location/status/limit filtered (C652). */
export function useWorkspaceCapabilities(
  options?: WorkspaceCapabilityBoardOptions,
): UseQueryResult<WorkspaceCapabilityBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceCapabilities.board(options),
    queryFn: () => api.getWorkspaceCapabilities(options),
  });
}

/** Authoritative workspace tag board from `/workspace/tags`, optionally project/limit scoped (C696). */
export function useWorkspaceTags(
  options?: WorkspaceTagBoardOptions,
): UseQueryResult<WorkspaceTagBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceTags.board(options),
    queryFn: () => api.getWorkspaceTags(options),
  });
}

/** Authoritative workspace statistics rollup from `/workspace/stats`, optionally domain/project scoped (C698). */
export function useWorkspaceStats(
  options?: WorkspaceStatsOptions,
): UseQueryResult<WorkspaceStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceStats.snapshot(options),
    queryFn: () => api.getWorkspaceStats(options),
  });
}

/** Authoritative workspace domain directory from `/workspace/domains`, optionally domain/project scoped. */
export function useWorkspaceDomains(
  options?: WorkspaceDomainsOptions,
): UseQueryResult<WorkspaceDomains> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceDomains.snapshot(options),
    queryFn: () => api.getWorkspaceDomains(options),
  });
}

/** Authoritative workspace feed directory from `/workspace/feeds`, optionally domain/project scoped. */
export function useWorkspaceFeeds(
  options?: WorkspaceFeedsOptions,
): UseQueryResult<WorkspaceFeeds> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceFeeds.snapshot(options),
    queryFn: () => api.getWorkspaceFeeds(options),
  });
}

/** Authoritative workspace peak-activity directory from `/workspace/peaks`, optionally domain/project scoped. */
export function useWorkspacePeaks(
  options?: WorkspacePeaksOptions,
): UseQueryResult<WorkspacePeaks> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspacePeaks.snapshot(options),
    queryFn: () => api.getWorkspacePeaks(options),
  });
}

/** Authoritative workspace activity-trend directory from `/workspace/trends`, optionally domain/project/window scoped. */
export function useWorkspaceTrends(
  options?: WorkspaceTrendsOptions,
): UseQueryResult<WorkspaceTrends> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceTrends.snapshot(options),
    queryFn: () => api.getWorkspaceTrends(options),
  });
}

/** Authoritative workspace activity-streak directory from `/workspace/streaks`, optionally domain/project/window scoped. */
export function useWorkspaceStreaks(
  options?: WorkspaceStreaksOptions,
): UseQueryResult<WorkspaceStreaks> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceStreaks.snapshot(options),
    queryFn: () => api.getWorkspaceStreaks(options),
  });
}

/** Authoritative workspace activity weekday-profile directory, optionally domain/project/window scoped. */
export function useWorkspaceWeekdays(
  options?: WorkspaceWeekdaysOptions,
): UseQueryResult<WorkspaceWeekdays> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceWeekdays.snapshot(options),
    queryFn: () => api.getWorkspaceWeekdays(options),
  });
}

/** Authoritative workspace user board from `/workspace/users`, optionally org/limit filtered (C647). */
export function useWorkspaceUsers(
  options?: WorkspaceUsersBoardOptions,
): UseQueryResult<WorkspaceUserBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceUsers.board(options),
    queryFn: () => api.getWorkspaceUsers(options),
  });
}

/** Authoritative workspace organization board from `/workspace/organizations`, optionally org/limit filtered (C659). */
export function useWorkspaceOrganizations(
  options?: WorkspaceOrganizationsBoardOptions,
): UseQueryResult<WorkspaceOrganizationBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceOrganizations.board(options),
    queryFn: () => api.getWorkspaceOrganizations(options),
  });
}

/** Authoritative workspace operation board from `/workspace/operations`, optionally streaming/provider/limit filtered (C663). */
export function useWorkspaceOperations(
  options?: WorkspaceOperationsBoardOptions,
): UseQueryResult<WorkspaceOperationBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceOperations.board(options),
    queryFn: () => api.getWorkspaceOperations(options),
  });
}

/** Authoritative workspace pipeline board from `/workspace/pipelines`, optionally project/limit filtered (C667). */
export function useWorkspacePipelines(
  options?: WorkspacePipelinesBoardOptions,
): UseQueryResult<WorkspacePipelineBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspacePipelines.board(options),
    queryFn: () => api.getWorkspacePipelines(options),
  });
}

/** Authoritative workspace membership board from `/workspace/memberships`, optionally org/role/limit filtered (C671). */
export function useWorkspaceMemberships(
  options?: WorkspaceMembershipsBoardOptions,
): UseQueryResult<WorkspaceMembershipBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceMemberships.board(options),
    queryFn: () => api.getWorkspaceMemberships(options),
  });
}

/** Authoritative workspace search board from `/workspace/search`, optionally project/kind/limit filtered (C675). */
export function useWorkspaceSearch(
  options?: WorkspaceSearchBoardOptions,
): UseQueryResult<WorkspaceSearchBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceSearch.board(options),
    queryFn: () => api.getWorkspaceSearch(options),
  });
}

/** Authoritative workspace collaboration board from `/workspace/collaboration`, optionally project/signal/limit filtered (C680). */
export function useWorkspaceCollaboration(
  options?: WorkspaceCollaborationBoardOptions,
): UseQueryResult<WorkspaceCollaborationBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceCollaboration.board(options),
    queryFn: () => api.getWorkspaceCollaboration(options),
  });
}

/** Authoritative workspace timeline board from `/workspace/timeline`, optionally project/kind/limit filtered (C683). */
export function useWorkspaceTimeline(
  options?: WorkspaceTimelineBoardOptions,
): UseQueryResult<WorkspaceTimelineBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceTimeline.board(options),
    queryFn: () => api.getWorkspaceTimeline(options),
  });
}

/** Authoritative workspace orchestration board from `/workspace/orchestration`, optionally project/kind/limit filtered (C686). */
export function useWorkspaceOrchestration(
  options?: WorkspaceOrchestrationBoardOptions,
): UseQueryResult<WorkspaceOrchestrationBoard> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceOrchestration.board(options),
    queryFn: () => api.getWorkspaceOrchestration(options),
  });
}

/** Authoritative cross-domain workspace calendar from `/workspace/calendar`, optionally domain/project/day filtered (C690). */
export function useWorkspaceCalendar(
  options?: WorkspaceCalendarOptions,
): UseQueryResult<WorkspaceCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.workspaceCalendar.calendar(options),
    queryFn: () => api.getWorkspaceCalendar(options),
  });
}

/** Authoritative job execution metrics from `/jobs/stats`, optionally project-scoped (C40). */
export function useJobStats(options?: JobStatsOptions): UseQueryResult<JobStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.jobStats.summary(options),
    queryFn: () => api.getJobStats(options),
  });
}

/** Newest-first authoritative job feed from `/jobs/feed`, optionally project/status-scoped (C141). */
export function useJobFeed(options?: JobFeedOptions): UseQueryResult<JobFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.jobFeed.feed(options),
    queryFn: () => api.getJobFeed(options),
  });
}

/** Authoritative job-domain dashboard snapshot from `/jobs/overview`, optionally project-scoped (C479). */
export function useJobDomainOverview(
  options?: JobDomainOverviewOptions,
): UseQueryResult<JobDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.jobDomainOverview.overview(options),
    queryFn: () => api.getJobDomainOverview(options),
  });
}

/** Authoritative job calendar from `/jobs/calendar`, optionally project/status-scoped (C386). */
export function useJobCalendar(options?: JobCalendarOptions): UseQueryResult<JobCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.jobCalendar.calendar(options),
    queryFn: () => api.getJobCalendar(options),
  });
}

/** Authoritative asset inventory metrics from `/assets/stats`, optionally project-scoped (C49). */
export function useAssetStats(options?: AssetStatsOptions): UseQueryResult<AssetStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.assetStats.summary(options),
    queryFn: () => api.getAssetStats(options),
  });
}

/** Authoritative asset calendar from `/assets/calendar`, optionally project/type-scoped (C390). */
export function useAssetCalendar(options?: AssetCalendarOptions): UseQueryResult<AssetCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.assetCalendar.calendar(options),
    queryFn: () => api.getAssetCalendar(options),
  });
}

/** Newest-first authoritative asset feed from `/assets/feed`, optionally project-scoped (C137). */
export function useAssetFeed(options?: AssetFeedOptions): UseQueryResult<AssetFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.assetFeed.feed(options),
    queryFn: () => api.getAssetFeed(options),
  });
}

/** Authoritative asset-domain dashboard snapshot from `/assets/overview`, optionally project-scoped (C474). */
export function useAssetDomainOverview(
  options?: AssetDomainOverviewOptions,
): UseQueryResult<AssetDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.assetDomainOverview.overview(options),
    queryFn: () => api.getAssetDomainOverview(options),
  });
}

/** Authoritative conversation/message metrics from `/conversations/stats`, optionally project-scoped (C45). */
export function useConversationStats(
  options?: ConversationStatsOptions,
): UseQueryResult<ConversationStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.conversationStats.summary(options),
    queryFn: () => api.getConversationStats(options),
  });
}

/** Authoritative conversation-domain dashboard snapshot from `/conversations/overview`, optionally project-scoped (C488). */
export function useConversationDomainOverview(
  options?: ConversationDomainOverviewOptions,
): UseQueryResult<ConversationDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.conversationDomainOverview.overview(options),
    queryFn: () => api.getConversationDomainOverview(options),
  });
}

/** Newest-first authoritative conversation feed from `/conversations/feed`, optionally project-scoped (C133). */
export function useConversationFeed(options?: ConversationFeedOptions): UseQueryResult<ConversationFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.conversationFeed.feed(options),
    queryFn: () => api.getConversationFeed(options),
  });
}

/** Authoritative conversation calendar from `/conversations/calendar`, optionally project-scoped (C410). */
export function useConversationCalendar(
  options?: ConversationCalendarOptions,
): UseQueryResult<ConversationCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.conversationCalendar.calendar(options),
    queryFn: () => api.getConversationCalendar(options),
  });
}

/** Newest-first authoritative message feed from `/messages/feed`, optionally conversation/project/role scoped (C329). */
export function useMessageFeed(options?: MessageFeedOptions): UseQueryResult<MessageFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.messageFeed.feed(options),
    queryFn: () => api.getMessageFeed(options),
  });
}

/** Authoritative message calendar from `/messages/calendar`, optionally conversation/project/role scoped (C414). */
export function useMessageCalendar(
  options?: MessageCalendarOptions,
): UseQueryResult<MessageCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.messageCalendar.calendar(options),
    queryFn: () => api.getMessageCalendar(options),
  });
}

/** Authoritative message metrics from `/messages/stats`, optionally conversation/project/role/status scoped (C333). */
export function useMessageStats(options?: MessageStatsOptions): UseQueryResult<MessageStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.messageStats.summary(options),
    queryFn: () => api.getMessageStats(options),
  });
}

/** Compact authoritative message-domain dashboard snapshot from `/messages/overview`, optionally conversation/project/role scoped (C560). */
export function useMessageDomainOverview(
  options?: MessageDomainOverviewOptions,
): UseQueryResult<MessageDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.messageDomainOverview.overview(options),
    queryFn: () => api.getMessageDomainOverview(options),
  });
}

/** Newest-first authoritative comment feed from `/comments/feed`, optionally project-scoped (C149). */
export function useCommentFeed(options?: CommentFeedOptions): UseQueryResult<CommentFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.commentFeed.feed(options),
    queryFn: () => api.getCommentFeed(options),
  });
}

/** Authoritative comment calendar from `/comments/calendar`, optionally project-scoped (C402). */
export function useCommentCalendar(
  options?: CommentCalendarOptions,
): UseQueryResult<CommentCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.commentCalendar.calendar(options),
    queryFn: () => api.getCommentCalendar(options),
  });
}

/** Authoritative comment metrics from `/comments/stats`, optionally project-scoped (C165). */
export function useCommentStats(options?: CommentStatsOptions): UseQueryResult<CommentStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.commentStats.summary(options),
    queryFn: () => api.getCommentStats(options),
  });
}

/** Authoritative comment-domain dashboard snapshot from `/comments/overview`, optionally project-scoped (C500). */
export function useCommentDomainOverview(
  options?: CommentDomainOverviewOptions,
): UseQueryResult<CommentDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.commentDomainOverview.overview(options),
    queryFn: () => api.getCommentDomainOverview(options),
  });
}

/**
 * Authoritative single-comment snapshot (identity, context, activity and
 * same-thread siblings) from `/comments/{id}/overview` (C254).
 */
export function useCommentOverview(
  commentId: string,
  options?: CommentOverviewOptions,
): UseQueryResult<CommentOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.commentOverview.detail(commentId, options),
    queryFn: () => api.getCommentOverview(commentId, options),
  });
}

/** Authoritative project portfolio metrics from `/projects/stats`, optionally org-scoped (C53). */
export function useProjectStats(options?: ProjectStatsOptions): UseQueryResult<ProjectStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.projectStats.summary(options),
    queryFn: () => api.getProjectStats(options),
  });
}

/** Authoritative project-domain dashboard snapshot from `/projects/overview`, optionally org-scoped (C483). */
export function useProjectDomainOverview(
  options?: ProjectDomainOverviewOptions,
): UseQueryResult<ProjectDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.projectDomainOverview.overview(options),
    queryFn: () => api.getProjectDomainOverview(options),
  });
}

/** Authoritative project calendar from `/projects/calendar`, optionally org/lifecycle-scoped (C423). */
export function useProjectCalendar(options?: ProjectCalendarOptions): UseQueryResult<ProjectCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.projectCalendar.calendar(options),
    queryFn: () => api.getProjectCalendar(options),
  });
}

/** Newest-first authoritative project feed from `/projects/feed`, optionally org/lifecycle-scoped (C145). */
export function useProjectFeed(options?: ProjectFeedOptions): UseQueryResult<ProjectFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.projectFeed.feed(options),
    queryFn: () => api.getProjectFeed(options),
  });
}

/** Authoritative provider fleet metrics from `/providers/stats`, optionally filtered (C57). */
export function useProviderStats(options?: ProviderStatsOptions): UseQueryResult<ProviderStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.providerStats.summary(options),
    queryFn: () => api.getProviderStats(options),
  });
}

/** Deterministic authoritative provider feed from `/providers/feed`, optionally filtered/limited (C185). */
export function useProviderFeed(options?: ProviderFeedOptions): UseQueryResult<ProviderFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.providerFeed.feed(options),
    queryFn: () => api.getProviderFeed(options),
  });
}

/** Authoritative provider-fleet dashboard snapshot from `/providers/overview`, optionally filtered (C517). */
export function useProviderDomainOverview(
  options?: ProviderDomainOverviewOptions,
): UseQueryResult<ProviderDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.providerDomainOverview.overview(options),
    queryFn: () => api.getProviderDomainOverview(options),
  });
}

/**
 * Authoritative single-provider snapshot (identity, advertised operations and
 * catalog bindings) from `/providers/{id}/overview` (C217).
 */
export function useProviderOverview(providerId: string): UseQueryResult<ProviderOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.providerOverview.detail(providerId),
    queryFn: () => api.getProviderOverview(providerId),
  });
}

/**
 * Authoritative single-capability snapshot (catalog binding, advertising
 * providers and zero-filled breakdowns) from `/capabilities/{id}/overview`
 * (C298).
 */
export function useCapabilityOverview(
  operationId: string,
): UseQueryResult<CapabilityOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.capabilityOverview.detail(operationId),
    queryFn: () => api.getCapabilityOverview(operationId),
  });
}

/** Authoritative capability-catalog metrics from `/capabilities/stats` (C310). */
export function useCapabilityStats(): UseQueryResult<CapabilityStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.capabilityStats.summary(),
    queryFn: () => api.getCapabilityStats(),
  });
}

/** Deterministic authoritative capability feed from `/capabilities/feed`, optionally filtered/limited (C315). */
export function useCapabilityFeed(
  options?: CapabilityFeedOptions,
): UseQueryResult<CapabilityFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.capabilityFeed.feed(options),
    queryFn: () => api.getCapabilityFeed(options),
  });
}

/**
 * Authoritative capability-domain dashboard snapshot from `/capabilities/overview`,
 * optionally filtered by location/status and page-bounded (C545).
 */
export function useCapabilityDomainOverview(
  options?: CapabilityDomainOverviewOptions,
): UseQueryResult<CapabilityDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.capabilityDomainOverview.overview(options),
    queryFn: () => api.getCapabilityDomainOverview(options),
  });
}

/** Authoritative extension registry/installation metrics from `/extensions/stats`, optionally filtered (C61). */
export function useExtensionStats(
  options?: ExtensionStatsOptions,
): UseQueryResult<ExtensionStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.extensionStats.summary(options),
    queryFn: () => api.getExtensionStats(options),
  });
}

/** Newest-first authoritative extension installation feed from `/extensions/feed`, optionally filtered/limited (C173). */
export function useExtensionFeed(
  options?: ExtensionFeedOptions,
): UseQueryResult<ExtensionFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.extensionFeed.feed(options),
    queryFn: () => api.getExtensionFeed(options),
  });
}

/** Authoritative extension-fleet dashboard snapshot from `/extensions/overview`, optionally filtered (C521). */
export function useExtensionDomainOverview(
  options?: ExtensionDomainOverviewOptions,
): UseQueryResult<ExtensionDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.extensionDomainOverview.overview(options),
    queryFn: () => api.getExtensionDomainOverview(options),
  });
}

/** Newest-first authoritative extension-installation calendar from `/extensions/calendar` (C442). */
export function useExtensionCalendar(
  options?: ExtensionCalendarOptions,
): UseQueryResult<ExtensionCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.extensionCalendar.calendar(options),
    queryFn: () => api.getExtensionCalendar(options),
  });
}

/**
 * Authoritative single-extension snapshot (manifest identity, trust and declared
 * scope) from `/extensions/{id}/overview` (C222).
 */
export function useExtensionOverview(
  extensionId: string,
): UseQueryResult<ExtensionOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.extensionOverview.detail(extensionId),
    queryFn: () => api.getExtensionOverview(extensionId),
  });
}

/** Newest-first authoritative organization feed from `/orgs/feed`, with joined activity counts (C161). */
export function useOrganizationFeed(
  options?: OrganizationFeedOptions,
): UseQueryResult<OrganizationFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.organizationFeed.feed(options),
    queryFn: () => api.getOrganizationFeed(options),
  });
}

/** Authoritative organization calendar from `/orgs/calendar`, optionally page-bounded (C458). */
export function useOrganizationCalendar(
  options?: OrganizationCalendarOptions,
): UseQueryResult<OrganizationCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.organizationCalendar.days(options),
    queryFn: () => api.getOrganizationCalendar(options),
  });
}

/** Authoritative organization/membership metrics from `/orgs/stats`, optionally org-scoped (C69). */
export function useOrganizationStats(
  options?: OrganizationStatsOptions,
): UseQueryResult<OrganizationStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.organizationStats.summary(options),
    queryFn: () => api.getOrganizationStats(options),
  });
}

/**
 * Authoritative organization-domain dashboard snapshot from `/orgs/overview`,
 * optionally org-scoped and page-bounded (C541).
 */
export function useOrganizationDomainOverview(
  options?: OrganizationDomainOverviewOptions,
): UseQueryResult<OrganizationDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.organizationDomainOverview.overview(options),
    queryFn: () => api.getOrganizationDomainOverview(options),
  });
}

/**
 * Authoritative user/community dashboard snapshot from `/users/overview`,
 * optionally org-scoped and page-bounded (C550).
 */
export function useUserDomainOverview(
  options?: UserDomainOverviewOptions,
): UseQueryResult<UserDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.userDomainOverview.overview(options),
    queryFn: () => api.getUserDomainOverview(options),
  });
}

/** Authoritative user/community metrics from `/users/stats`, optionally org-scoped (C337). */
export function useUserStats(options?: UserStatsOptions): UseQueryResult<UserStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.userStats.summary(options),
    queryFn: () => api.getUserStats(options),
  });
}

/** Newest-first authoritative account feed from `/users/feed`, optionally org-scoped/limited (C341). */
export function useUserFeed(options?: UserFeedOptions): UseQueryResult<UserFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.userFeed.feed(options),
    queryFn: () => api.getUserFeed(options),
  });
}

/** Authoritative user/account calendar from `/users/calendar`, optionally org-scoped/page-bounded (C462). */
export function useUserCalendar(options?: UserCalendarOptions): UseQueryResult<UserCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.userCalendar.days(options),
    queryFn: () => api.getUserCalendar(options),
  });
}

/**
 * Authoritative single-organization snapshot (identity, whole-scope counts,
 * zero-filled role breakdown and recent members/projects) from
 * `/orgs/{id}/overview`, optionally bounding the recent lists (C226).
 */
export function useOrganizationOverview(
  orgId: string,
  options?: OrganizationOverviewOptions,
): UseQueryResult<OrganizationOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.organizationOverview.detail(orgId, options),
    queryFn: () => api.getOrganizationOverview(orgId, options),
  });
}

/**
 * Authoritative single-user profile snapshot (identity, memberships, whole-scope
 * counts and bounded recent projects/comments) from `/users/{id}/overview`,
 * optionally bounding the recent lists (C262).
 */
export function useUserOverview(
  userId: string,
  options?: UserOverviewOptions,
): UseQueryResult<UserOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.userOverview.detail(userId, options),
    queryFn: () => api.getUserOverview(userId, options),
  });
}

/**
 * Authoritative single-membership snapshot (joined org/user identity, role,
 * whole-scope org-scoped counts and bounded recent projects/comments) from
 * `/orgs/{org}/members/{user}/overview`, optionally bounding the recent lists
 * (C266).
 */
export function useMembershipOverview(
  orgId: string,
  userId: string,
  options?: MembershipOverviewOptions,
): UseQueryResult<MembershipOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.membershipOverview.detail(orgId, userId, options),
    queryFn: () => api.getMembershipOverview(orgId, userId, options),
  });
}

/**
 * Newest-first authoritative membership feed from `/memberships/feed`, optionally
 * org/role-scoped and page-bounded, with a whole-scope `total`.
 */
export function useMembershipFeed(
  options?: MembershipFeedOptions,
): UseQueryResult<MembershipFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.membershipFeed.feed(options),
    queryFn: () => api.getMembershipFeed(options),
  });
}

/** Authoritative membership metrics from `/memberships/stats`, optionally org/role-scoped (C361). */
export function useMembershipStats(
  options?: MembershipStatsOptions,
): UseQueryResult<MembershipStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.membershipStats.summary(options),
    queryFn: () => api.getMembershipStats(options),
  });
}

/** Compact authoritative membership-domain dashboard snapshot from `/memberships/overview`, optionally org/role scoped (C564). */
export function useMembershipDomainOverview(
  options?: MembershipDomainOverviewOptions,
): UseQueryResult<MembershipDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.membershipDomainOverview.overview(options),
    queryFn: () => api.getMembershipDomainOverview(options),
  });
}

/** Authoritative membership calendar from `/memberships/calendar`, optionally org/role-scoped (C439). */
export function useMembershipCalendar(
  options?: MembershipCalendarOptions,
): UseQueryResult<MembershipCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.membershipCalendar.calendar(options),
    queryFn: () => api.getMembershipCalendar(options),
  });
}

/** Authoritative production-pipeline calendar from `/pipelines/calendar`, optionally project/kind-scoped (C446). */
export function usePipelineCalendar(
  options?: PipelineCalendarOptions,
): UseQueryResult<PipelineCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.pipelineCalendar.calendar(options),
    queryFn: () => api.getPipelineCalendar(options),
  });
}

/** Authoritative production-pipeline metrics from `/pipelines/stats`, optionally project-scoped (C73). */
export function usePipelineStats(
  options?: PipelineStatsOptions,
): UseQueryResult<PipelineStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.pipelineStats.summary(options),
    queryFn: () => api.getPipelineStats(options),
  });
}

/** Newest-first authoritative production-pipeline feed from `/pipelines/feed`, optionally project/kind-scoped (C177). */
export function usePipelineFeed(
  options?: PipelineFeedOptions,
): UseQueryResult<PipelineFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.pipelineFeed.feed(options),
    queryFn: () => api.getPipelineFeed(options),
  });
}

/** Authoritative pipeline-domain dashboard snapshot from `/pipelines/overview`, optionally project-scoped (C466). */
export function usePipelineOverview(
  options?: PipelineOverviewOptions,
): UseQueryResult<PipelineOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.pipelineOverview.overview(options),
    queryFn: () => api.getPipelineOverview(options),
  });
}

/**
 * Authoritative single-chain snapshot (identity, counts and bounded recent
 * linked jobs/assets) from `/pipelines/{id}/overview` (C234).
 */
export function useChainOverview(
  chainId: string,
  options?: ChainOverviewOptions,
): UseQueryResult<ChainOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.chainOverview.detail(chainId, options),
    queryFn: () => api.getChainOverview(chainId, options),
  });
}

/** Authoritative asset-lineage metrics from `/lineage/stats`, optionally project-scoped (C77). */
export function useLineageStats(
  options?: LineageStatsOptions,
): UseQueryResult<LineageStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.lineageStats.summary(options),
    queryFn: () => api.getLineageStats(options),
  });
}

/** Newest-first authoritative asset lineage feed from `/lineage/feed`, optionally project-scoped (C157). */
export function useLineageFeed(
  options?: LineageFeedOptions,
): UseQueryResult<LineageFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.lineageFeed.feed(options),
    queryFn: () => api.getLineageFeed(options),
  });
}

/** Authoritative lineage-domain dashboard snapshot from `/lineage/overview`, optionally project-scoped (C525). */
export function useLineageDomainOverview(
  options?: LineageDomainOverviewOptions,
): UseQueryResult<LineageDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.lineageDomainOverview.overview(options),
    queryFn: () => api.getLineageDomainOverview(options),
  });
}

/** Authoritative lineage calendar from `/lineage/calendar`, optionally project-scoped (C430). */
export function useLineageCalendar(
  options?: LineageCalendarOptions,
): UseQueryResult<LineageCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.lineageCalendar.calendar(options),
    queryFn: () => api.getLineageCalendar(options),
  });
}

/**
 * Authoritative single-relationship snapshot (both endpoints, source project
 * context, whole-source-asset activity and bounded sibling links) from
 * `/lineage/{id}/overview` (C258).
 */
export function useLineageOverview(
  relationshipId: string,
  options?: LineageOverviewOptions,
): UseQueryResult<LineageOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.lineageOverview.detail(relationshipId, options),
    queryFn: () => api.getLineageOverview(relationshipId, options),
  });
}

/** Authoritative collaboration metrics from `/collaboration/stats`, optionally project-scoped (C81). */
export function useCollaborationStats(
  options?: CollaborationStatsOptions,
): UseQueryResult<CollaborationStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.collaborationStats.summary(options),
    queryFn: () => api.getCollaborationStats(options),
  });
}

/** Newest-first authoritative collaboration feed from `/collaboration/feed`, optionally project/signal-scoped (C197). */
export function useCollaborationFeed(
  options?: CollaborationFeedOptions,
): UseQueryResult<CollaborationFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.collaborationFeed.feed(options),
    queryFn: () => api.getCollaborationFeed(options),
  });
}

/** Authoritative collaboration-domain dashboard snapshot from `/collaboration/overview`, optionally project-scoped (C529). */
export function useCollaborationDomainOverview(
  options?: CollaborationDomainOverviewOptions,
): UseQueryResult<CollaborationDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.collaborationDomainOverview.overview(options),
    queryFn: () => api.getCollaborationDomainOverview(options),
  });
}

/** Authoritative collaboration calendar from `/collaboration/calendar`, optionally project/signal-scoped (C454). */
export function useCollaborationCalendar(
  options?: CollaborationCalendarOptions,
): UseQueryResult<CollaborationCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.collaborationCalendar.days(options),
    queryFn: () => api.getCollaborationCalendar(options),
  });
}

/**
 * Authoritative single collaboration-signal snapshot from
 * `/collaboration/{signal_key}/overview` (C294); a well-formed key with no live
 * signal resolves to `undefined`.
 */
export function useCollaborationOverview(
  signalKey: string,
  options?: CollaborationOverviewOptions,
): UseQueryResult<CollaborationOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.collaborationOverview.detail(signalKey, options),
    queryFn: () => api.getCollaborationOverview(signalKey, options),
  });
}

/** Authoritative orchestration metrics from `/orchestration/stats`, optionally project-scoped (C85). */
export function useOrchestrationStats(
  options?: OrchestrationStatsOptions,
): UseQueryResult<OrchestrationStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.orchestrationStats.summary(options),
    queryFn: () => api.getOrchestrationStats(options),
  });
}

/** Newest-first authoritative orchestration feed from `/orchestration/feed`, optionally project/kind-scoped (C181). */
export function useOrchestrationFeed(
  options?: OrchestrationFeedOptions,
): UseQueryResult<OrchestrationFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.orchestrationFeed.feed(options),
    queryFn: () => api.getOrchestrationFeed(options),
  });
}

/** Authoritative orchestration-domain dashboard snapshot from `/orchestration/overview`, optionally project/kind-scoped (C470). */
export function useOrchestrationOverview(
  options?: OrchestrationOverviewOptions,
): UseQueryResult<OrchestrationOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.orchestrationOverview.overview(options),
    queryFn: () => api.getOrchestrationOverview(options),
  });
}

/** Authoritative orchestration calendar from `/orchestration/calendar` (C434). */
export function useOrchestrationCalendar(
  options?: OrchestrationCalendarOptions,
): UseQueryResult<OrchestrationCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.orchestrationCalendar.calendar(options),
    queryFn: () => api.getOrchestrationCalendar(options),
  });
}

/**
 * Authoritative single-plan snapshot (identity, whole-scope counts and bounded
 * recent runs) from `/orchestration/plans/{id}/overview` (C238).
 */
export function usePlanOverview(
  planId: string,
  options?: PlanOverviewOptions,
): UseQueryResult<PlanOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.planOverview.detail(planId, options),
    queryFn: () => api.getPlanOverview(planId, options),
  });
}

/**
 * Authoritative single-run snapshot (identity, joined context and bounded recent
 * linked jobs) from `/orchestration/runs/{id}/overview` (C242).
 */
export function useRunOverview(
  runId: string,
  options?: RunOverviewOptions,
): UseQueryResult<RunOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.runOverview.detail(runId, options),
    queryFn: () => api.getRunOverview(runId, options),
  });
}

export function useProjects(): UseQueryResult<readonly Project[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.projects.all(),
    queryFn: () => api.listProjects(),
  });
}

export function useProject(projectId: string): UseQueryResult<Project | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.projects.byId(projectId),
    queryFn: () => api.getProject(projectId),
  });
}

export function useProjectDetail(projectId: string): UseQueryResult<ProjectDetail | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.projects.detail(projectId),
    queryFn: () => api.getProjectDetail(projectId),
  });
}

/**
 * Authoritative single-asset snapshot (identity, published flag, counts and a
 * bounded newest-version list) from `/assets/{id}/overview` (C205).
 */
export function useAssetOverview(
  assetId: string,
  options?: AssetOverviewOptions,
): UseQueryResult<AssetOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.assetOverview.detail(assetId, options),
    queryFn: () => api.getAssetOverview(assetId, options),
  });
}

/**
 * Authoritative single asset-version snapshot (identity + storage, joined
 * project context, `is_latest` and whole-asset version counts with a bounded
 * sibling list) from `/assets/{id}/versions/{version}/overview` (C250).
 */
export function useVersionOverview(
  assetId: string,
  version: number,
  options?: VersionOverviewOptions,
): UseQueryResult<VersionOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.versionOverview.detail(assetId, version, options),
    queryFn: () => api.getVersionOverview(assetId, version, options),
  });
}

/**
 * Authoritative single-conversation snapshot (identity, zero-filled message
 * counts, last-message preview and a bounded newest-message list) from
 * `/conversations/{id}/overview` (C209).
 */
export function useConversationOverview(
  conversationId: string,
  options?: ConversationOverviewOptions,
): UseQueryResult<ConversationOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.conversationOverview.detail(conversationId, options),
    queryFn: () => api.getConversationOverview(conversationId, options),
  });
}

/**
 * Authoritative single-message snapshot (identity, joined conversation/project,
 * 1-based position, whole-conversation role/status counts and a bounded
 * newest-first sibling page) from `/conversations/{id}/messages/{id}/overview`
 * (C270). Unknown conversations/messages resolve to `undefined`.
 */
export function useMessageOverview(
  conversationId: string,
  messageId: string,
  options?: MessageOverviewOptions,
): UseQueryResult<MessageOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.messageOverview.detail(conversationId, messageId, options),
    queryFn: () => api.getMessageOverview(conversationId, messageId, options),
  });
}

/**
 * Authoritative single-job snapshot (identity, event/retry counts and a bounded
 * newest-event list) from `/jobs/{id}/overview` (C213).
 */
export function useJobOverview(
  jobId: string,
  options?: JobOverviewOptions,
): UseQueryResult<JobOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.jobOverview.detail(jobId, options),
    queryFn: () => api.getJobOverview(jobId, options),
  });
}

/**
 * Authoritative single-event snapshot (identity, joined job/project context,
 * whole-job zero-filled type counts and a bounded newest-first sibling page)
 * from `/jobs/{id}/events/{seq}/overview` (C274). Unknown jobs/events resolve to
 * `undefined`.
 */
export function useEventOverview(
  jobId: string,
  seq: number,
  options?: EventOverviewOptions,
): UseQueryResult<EventOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.eventOverview.detail(jobId, seq, options),
    queryFn: () => api.getEventOverview(jobId, seq, options),
  });
}

/**
 * Authoritative single-project snapshot (counts + recent jobs/assets) from
 * `/projects/{id}/overview`, optionally bounding the recent lists (C201).
 */
export function useProjectOverview(
  projectId: string,
  options?: ProjectOverviewOptions,
): UseQueryResult<ProjectOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.projectOverview.detail(projectId, options),
    queryFn: () => api.getProjectOverview(projectId, options),
  });
}

/** Newest-first authoritative audit feed (C20) for one project. */
export function useProjectAudit(
  projectId: string,
  query?: AuditQuery,
): UseQueryResult<AuditTrail | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.audit.trail(projectId, query),
    queryFn: () => api.getProjectAudit(projectId, query),
  });
}

export function useAssets(): UseQueryResult<readonly Asset[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.assets.all(),
    queryFn: () => api.listAssets(),
  });
}

export function useAsset(assetId: string): UseQueryResult<Asset | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.assets.byId(assetId),
    queryFn: () => api.getAsset(assetId),
  });
}

export interface UpdateAssetVariables {
  readonly assetId: string;
  readonly body: AssetUpdate;
}

/**
 * Persist an asset metadata patch through the active transport, then refresh
 * every derived asset view (list, detail, recent, project detail, home summary).
 */
export function useUpdateAsset(): UseMutationResult<Asset, Error, UpdateAssetVariables> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ assetId, body }: UpdateAssetVariables) => api.updateAsset(assetId, body),
    onSuccess: () => {
      for (const queryKey of queryKeys.assetWriteRoots()) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}

export function useRecentAssets(limit = 6): UseQueryResult<readonly Asset[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.assets.recent(limit),
    queryFn: () => api.listRecentAssets(limit),
  });
}

export function useAssetsByProject(projectId: string): UseQueryResult<readonly Asset[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.assets.byProject(projectId),
    queryFn: () => api.listAssetsByProject(projectId),
  });
}

export function useJobs(
  projectId?: string,
  status?: Job["status"],
): UseQueryResult<readonly Job[]> {
  const api = useApiClient();
  const params = projectId || status ? { projectId, status } : undefined;
  return useQuery({
    queryKey: params ? queryKeys.jobs.list(params) : queryKeys.jobs.all(),
    queryFn: () => api.listJobs(projectId, status),
  });
}

export function useJobsByProject(projectId: string): UseQueryResult<readonly Job[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.jobs.byProject(projectId),
    queryFn: () => api.listJobsByProject(projectId),
  });
}

export function useJob(jobId: string): UseQueryResult<Job | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.jobs.byId(jobId),
    queryFn: () => api.getJob(jobId),
  });
}

/** Chronological, level-filtered, paginated console log for one job (C117). */
export function useJobLogs(
  jobId: string,
  options?: JobLogsOptions,
): UseQueryResult<JobLogFrame | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.jobLogs.frame(jobId, options),
    queryFn: () => api.getJobLogs(jobId, options),
    enabled: Boolean(jobId),
  });
}

/** Recoverable job-event stream with a resume cursor from `/jobs/{id}/events`. */
export function useJobEventFrame(
  jobId: string,
  options?: JobEventFrameOptions,
): UseQueryResult<JobEventFrame | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.jobEventFrame.stream(jobId, options),
    queryFn: () => api.getJobEventFrame(jobId, options),
    enabled: Boolean(jobId),
  });
}

/** Authoritative active dispatch queue from `/jobs/queue`, optionally project-scoped (C121). */
export function useJobQueue(options?: JobQueueOptions): UseQueryResult<JobQueueView> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.jobQueue.view(options),
    queryFn: () => api.getJobQueue(options),
  });
}

export function useProviders(): UseQueryResult<readonly Provider[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.providers.all(),
    queryFn: () => api.listProviders(),
  });
}

export function useProvider(providerId: string): UseQueryResult<Provider | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.providers.byId(providerId),
    queryFn: () => api.getProvider(providerId),
  });
}


export function useWorkflowTemplates(projectId?: string): UseQueryResult<readonly Asset[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.assets.workflowTemplates(projectId),
    queryFn: () => api.listWorkflowTemplates(projectId),
  });
}

export function useOperations(): UseQueryResult<OperationCatalog> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.operations.catalog(),
    queryFn: () => api.getOperations(),
  });
}

/** Deterministic authoritative operation feed from `/operations/feed`, optionally filtered/limited (C189). */
export function useOperationFeed(options?: OperationFeedOptions): UseQueryResult<OperationFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.operationFeed.feed(options),
    queryFn: () => api.getOperationFeed(options),
  });
}

/** Authoritative operation catalog metrics from `/operations/stats` (C65). */
export function useOperationStats(): UseQueryResult<OperationStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.operationStats.summary(),
    queryFn: () => api.getOperationStats(),
  });
}

/**
 * Authoritative operation-catalog dashboard snapshot from `/operations/overview`,
 * optionally filtered by streaming/provider and page-bounded (C537).
 */
export function useOperationDomainOverview(
  options?: OperationDomainOverviewOptions,
): UseQueryResult<OperationDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.operationDomainOverview.overview(options),
    queryFn: () => api.getOperationDomainOverview(options),
  });
}

/** Authoritative single-operation execution metrics from `/operations/{id}/stats` (C345). */
export function useOperationExecutionStats(
  operationId: string,
  options?: OperationExecutionStatsOptions,
): UseQueryResult<OperationExecutionStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.operationExecutionStats.detail(operationId, options),
    queryFn: () => api.getOperationExecutionStats(operationId, options),
  });
}

/** Authoritative newest-first job feed from `/operations/{id}/jobs` (C349). */
export function useOperationJobFeed(
  operationId: string,
  options?: OperationJobFeedOptions,
): UseQueryResult<OperationJobFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.operationJobFeed.feed(operationId, options),
    queryFn: () => api.getOperationJobFeed(operationId, options),
  });
}

/** Authoritative single-operation snapshot from `/operations/{id}/overview` (C230). */
export function useOperationOverview(
  operationId: string,
): UseQueryResult<OperationOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.operationOverview.detail(operationId),
    queryFn: () => api.getOperationOverview(operationId),
  });
}

export function useCapabilities(operationId?: string): UseQueryResult<readonly CapabilityMatch[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.capabilities.list(operationId),
    queryFn: () => api.listCapabilities(operationId),
  });
}

export function useConversations(projectId: string): UseQueryResult<readonly Conversation[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.conversations.byProject(projectId),
    queryFn: () => api.listConversations(projectId),
  });
}

export function useConversation(conversationId: string): UseQueryResult<Conversation | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.conversations.byId(conversationId),
    queryFn: () => api.getConversation(conversationId),
  });
}

export function useMessages(
  conversationId: string,
  limit?: number,
): UseQueryResult<readonly Message[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.messages.byConversation(conversationId, limit),
    queryFn: () => api.listMessages(conversationId, limit),
  });
}

export interface SendMessageVariables {
  readonly conversationId: string;
  readonly body: MessageCreate;
}

/** Send a message through the active transport and refresh the message cache. */
export function useSendMessage(): UseMutationResult<Message, Error, SendMessageVariables> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, body }: SendMessageVariables) =>
      api.sendMessage(conversationId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.messages.all() });
    },
  });
}

/**
 * Subscribe to a conversation's event stream for the lifetime of the component.
 * Pass a `useCallback`-stable `onEvent` (and `conversationId = null` to disable).
 */
export function useConversationStream(
  conversationId: string | null,
  onEvent: (event: StreamEvent) => void,
  resumeFrom?: number,
): void {
  const api = useApiClient();
  useEffect(() => {
    if (!conversationId) return;
    const stream = api.openConversationStream(conversationId, resumeFrom);
    const unsubscribe = stream.onEvent(onEvent);
    return () => {
      unsubscribe();
      stream.close();
    };
  }, [api, conversationId, resumeFrom, onEvent]);
}

/** Current session snapshot; reads never rotate or mint credentials (C726). */
export function useAuthSession(): UseQueryResult<SessionResponse> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.auth.session(),
    queryFn: () => api.getSession(),
  });
}

export function useLogin(): UseMutationResult<SessionResponse, Error, LoginRequest> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.login(body),
    onSuccess: (session) => {
      queryClient.setQueryData(queryKeys.auth.session(), session);
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.organizations() });
    },
  });
}

export function useRefreshSession(): UseMutationResult<TokenPair, Error, RefreshRequest> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => api.refreshSession(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.all() });
    },
  });
}

export function useLogout(): UseMutationResult<void, Error, void> {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.logout(),
    onSuccess: () => {
      // Signed-out screens must not retain cached user or workspace data.
      queryClient.clear();
    },
  });
}

export function useCurrentUser(): UseQueryResult<User> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: () => api.getCurrentUser(),
  });
}

export function useOrganizations(): UseQueryResult<readonly Organization[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.auth.organizations(),
    queryFn: () => api.listOrganizations(),
  });
}

export function useOrchestrationRun(runId: string): UseQueryResult<OrchestrationRun | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.orchestration.run(runId),
    queryFn: () => api.getOrchestrationRun(runId),
  });
}

export function usePresence(projectId: string): UseQueryResult<readonly Presence[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.collaboration.presence(projectId),
    queryFn: () => api.listPresence(projectId),
  });
}

export function useComments(
  projectId: string,
  assetId?: string,
): UseQueryResult<readonly Comment[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.collaboration.comments(projectId, assetId),
    queryFn: () => api.listComments(projectId, assetId),
  });
}

export function useStorageStats(projectId: string): UseQueryResult<StorageStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.storage.stats(projectId),
    queryFn: () => api.getStorageStats(projectId),
  });
}

export function useExtensions(): UseQueryResult<readonly Extension[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.extensions.all(),
    queryFn: () => api.listExtensions(),
  });
}

export function useExtension(extensionId: string): UseQueryResult<Extension | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.extensions.byId(extensionId),
    queryFn: () => api.getExtension(extensionId),
  });
}

/** Ranked cross-domain matches; disabled until the query has non-space text. */
export function useSearch(
  query: string,
  options?: SearchOptions,
): UseQueryResult<SearchResponse> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.search.results(query, options),
    queryFn: () => api.search(query, options),
    enabled: query.trim().length > 0,
  });
}

/** Compact cross-domain autocomplete suggestions from `/search/suggest`; disabled until the query has non-space text (C353). */
export function useSearchSuggest(
  query: string,
  options?: SearchSuggestOptions,
): UseQueryResult<SearchSuggestResponse> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.searchSuggest.suggestions(query, options),
    queryFn: () => api.searchSuggest(query, options),
    enabled: query.trim().length > 0,
  });
}

/** Newest-first authoritative searchable-document feed from `/search/feed`, optionally project/kind-scoped (C302). */
export function useSearchFeed(options?: SearchFeedOptions): UseQueryResult<SearchFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.searchFeed.feed(options),
    queryFn: () => api.getSearchFeed(options),
  });
}

/** Authoritative search-document calendar from `/search/calendar`, optionally project/kind-scoped (C450). */
export function useSearchCalendar(
  options?: SearchCalendarOptions,
): UseQueryResult<SearchCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.searchCalendar.days(options),
    queryFn: () => api.getSearchCalendar(options),
  });
}

/** Authoritative single searchable-document overview from `/search/{kind}/{id}/overview` (C306). */
export function useSearchOverview(
  kind: SearchResultKind,
  id: string,
  options?: SearchOverviewOptions,
): UseQueryResult<SearchOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.searchOverview.detail(kind, id, options),
    queryFn: () => api.getSearchOverview(kind, id, options),
    enabled: Boolean(kind) && Boolean(id),
  });
}

/** Authoritative search-index metrics from `/search/stats`, optionally project-scoped (C93). */
export function useSearchStats(
  options?: SearchStatsOptions,
): UseQueryResult<SearchStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.searchStats.summary(options),
    queryFn: () => api.getSearchStats(options),
  });
}

/** Authoritative search-domain dashboard snapshot from `/search/overview`, optionally project-scoped (C555). */
export function useSearchDomainOverview(
  options?: SearchDomainOverviewOptions,
): UseQueryResult<SearchDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.searchDomainOverview.overview(options),
    queryFn: () => api.getSearchDomainOverview(options),
  });
}

/** Authoritative upload-ticket metrics from `/uploads/stats`, optionally project-scoped (C97). */
export function useUploadStats(
  options?: UploadStatsOptions,
): UseQueryResult<UploadStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.uploadStats.summary(options),
    queryFn: () => api.getUploadStats(options),
  });
}

/** Newest-first authoritative upload feed from `/uploads/feed`, optionally project-scoped (C129). */
export function useUploadFeed(options?: UploadFeedOptions): UseQueryResult<UploadFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.uploadFeed.feed(options),
    queryFn: () => api.getUploadFeed(options),
  });
}

/** Authoritative upload calendar from `/uploads/calendar`, optionally project-scoped (C406). */
export function useUploadCalendar(
  options?: UploadCalendarOptions,
): UseQueryResult<UploadCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.uploadCalendar.calendar(options),
    queryFn: () => api.getUploadCalendar(options),
  });
}

/** Authoritative upload-domain dashboard snapshot from `/uploads/overview`, optionally project-scoped (C504). */
export function useUploadDomainOverview(
  options?: UploadDomainOverviewOptions,
): UseQueryResult<UploadDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.uploadDomainOverview.overview(options),
    queryFn: () => api.getUploadDomainOverview(options),
  });
}

/**
 * Authoritative single-upload-ticket snapshot (identity, byte accounting and
 * whole-project counts) from `/uploads/{id}/overview` (C246).
 */
export function useUploadOverview(uploadId: string): UseQueryResult<UploadOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.uploadOverview.detail(uploadId),
    queryFn: () => api.getUploadOverview(uploadId),
  });
}

/** Authoritative event-domain dashboard snapshot from `/events/overview`, optionally project-scoped (C534). */
export function useEventDomainOverview(
  options?: EventDomainOverviewOptions,
): UseQueryResult<EventDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.eventDomainOverview.overview(options),
    queryFn: () => api.getEventDomainOverview(options),
  });
}

/** Authoritative job event stream metrics from `/events/stats`, optionally project-scoped (C101). */
export function useEventStats(
  options?: EventStatsOptions,
): UseQueryResult<EventStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.eventStats.summary(options),
    queryFn: () => api.getEventStats(options),
  });
}

/** Newest-first authoritative job event feed from `/events/feed`, optionally project/type-scoped (C169). */
export function useEventFeed(
  options?: EventFeedOptions,
): UseQueryResult<EventFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.eventFeed.feed(options),
    queryFn: () => api.getEventFeed(options),
  });
}

/** Authoritative event calendar from `/events/calendar`, optionally project/type-scoped (C418). */
export function useEventCalendar(
  options?: EventCalendarOptions,
): UseQueryResult<EventCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.eventCalendar.calendar(options),
    queryFn: () => api.getEventCalendar(options),
  });
}

/** Authoritative job retry metrics from `/retries/stats`, optionally project-scoped (C105). */
export function useRetryStats(
  options?: RetryStatsOptions,
): UseQueryResult<RetryStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.retryStats.summary(options),
    queryFn: () => api.getRetryStats(options),
  });
}

/** Newest-first authoritative job retry feed from `/retries/feed`, optionally project-scoped (C193). */
export function useRetryFeed(
  options?: RetryFeedOptions,
): UseQueryResult<RetryFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.retryFeed.feed(options),
    queryFn: () => api.getRetryFeed(options),
  });
}

/** Authoritative retry calendar from `/retries/calendar`, optionally project-scoped (C426). */
export function useRetryCalendar(
  options?: RetryCalendarOptions,
): UseQueryResult<RetryCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.retryCalendar.calendar(options),
    queryFn: () => api.getRetryCalendar(options),
  });
}

/** Authoritative retry-domain dashboard snapshot from `/retries/overview`, optionally project-scoped (C552). */
export function useRetryDomainOverview(
  options?: RetryDomainOverviewOptions,
): UseQueryResult<RetryDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.retryDomainOverview.overview(options),
    queryFn: () => api.getRetryDomainOverview(options),
  });
}

/**
 * Authoritative single-retried-job snapshot (identity, joined project, whole-scope
 * retry counts and same-project siblings) from `/retries/{id}/overview` (C286);
 * unknown jobs and jobs without accepted retries resolve to `undefined`.
 */
export function useRetryOverview(
  jobId: string,
  options?: RetryOverviewOptions,
): UseQueryResult<RetryOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.retryOverview.detail(jobId, options),
    queryFn: () => api.getRetryOverview(jobId, options),
  });
}

/** Authoritative asset version metrics from `/versions/stats`, optionally project-scoped (C109). */
export function useVersionStats(
  options?: VersionStatsOptions,
): UseQueryResult<VersionStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.versionStats.summary(options),
    queryFn: () => api.getVersionStats(options),
  });
}

/** Newest-first authoritative asset version feed from `/versions/feed`, optionally project-scoped (C153). */
export function useVersionFeed(
  options?: VersionFeedOptions,
): UseQueryResult<VersionFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.versionFeed.feed(options),
    queryFn: () => api.getVersionFeed(options),
  });
}

/** Authoritative version calendar from `/versions/calendar`, optionally project-scoped (C394). */
export function useVersionCalendar(
  options?: VersionCalendarOptions,
): UseQueryResult<VersionCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.versionCalendar.calendar(options),
    queryFn: () => api.getVersionCalendar(options),
  });
}

/** Authoritative version-domain dashboard snapshot from `/versions/overview`, optionally project-scoped (C496). */
export function useVersionDomainOverview(
  options?: VersionDomainOverviewOptions,
): UseQueryResult<VersionDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.versionDomainOverview.overview(options),
    queryFn: () => api.getVersionDomainOverview(options),
  });
}

/** Authoritative publish-receipt metrics from `/publishes/stats`, optionally project-scoped (C113). */
export function usePublishStats(
  options?: PublishStatsOptions,
): UseQueryResult<PublishStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.publishStats.summary(options),
    queryFn: () => api.getPublishStats(options),
  });
}

/** Authoritative publish-domain dashboard snapshot from `/publishes/overview`, optionally project-scoped (C492). */
export function usePublishDomainOverview(
  options?: PublishDomainOverviewOptions,
): UseQueryResult<PublishDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.publishDomainOverview.overview(options),
    queryFn: () => api.getPublishDomainOverview(options),
  });
}

/** Newest-first authoritative publish feed from `/publishes`, optionally project-scoped (C125). */
export function usePublishFeed(options?: PublishFeedOptions): UseQueryResult<PublishFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.publishFeed.feed(options),
    queryFn: () => api.getPublishFeed(options),
  });
}

/** Authoritative publish calendar from `/publishes/calendar`, optionally project-scoped (C398). */
export function usePublishCalendar(
  options?: PublishCalendarOptions,
): UseQueryResult<PublishCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.publishCalendar.calendar(options),
    queryFn: () => api.getPublishCalendar(options),
  });
}

/**
 * Authoritative single-publication snapshot (receipt identity, project context,
 * whole-scope publish counts and same-project siblings) from
 * `/publishes/{id}/overview` (C278).
 */
export function usePublishOverview(
  assetId: string,
  options?: PublishOverviewOptions,
): UseQueryResult<PublishOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.publishOverview.detail(assetId, options),
    queryFn: () => api.getPublishOverview(assetId, options),
  });
}

/** Most-used-first asset tag facets, optionally scoped/filtered (C33). */
export function useTags(options?: TagOptions): UseQueryResult<TagIndex> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.tags.index(options),
    queryFn: () => api.getTags(options),
  });
}

/**
 * Authoritative single-tag snapshot (identity, joined project, whole-scope
 * counts and a bounded newest-first tagged-asset page) from
 * `/tags/{tag}/overview` (C282); unknown tags/projects resolve to `undefined`.
 */
export function useTagOverview(
  tag: string,
  options?: TagOverviewOptions,
): UseQueryResult<TagOverview | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.tagOverview.detail(tag, options),
    queryFn: () => api.getTagOverview(tag, options),
  });
}

/** Authoritative tag calendar from `/tags/calendar`, optionally project-scoped (C573). */
export function useTagCalendar(options?: TagCalendarOptions): UseQueryResult<TagCalendar> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.tagCalendar.calendar(options),
    queryFn: () => api.getTagCalendar(options),
  });
}

/** Authoritative tag-domain dashboard snapshot from `/tags/overview`, optionally project-scoped (C509). */
export function useTagDomainOverview(
  options?: TagDomainOverviewOptions,
): UseQueryResult<TagDomainOverview> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.tagDomainOverview.overview(options),
    queryFn: () => api.getTagDomainOverview(options),
  });
}

/** Newest-first authoritative tag feed derived by `/tags/feed`, optionally project-scoped (C325). */
export function useTagFeed(options?: TagFeedOptions): UseQueryResult<TagFeed> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.tagFeed.feed(options),
    queryFn: () => api.getTagFeed(options),
  });
}

/** Authoritative tag-index metrics derived by `/tags/stats`, optionally project-scoped. */
export function useTagStats(options?: TagStatsOptions): UseQueryResult<TagStats> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.tagStats.summary(options),
    queryFn: () => api.getTagStats(options),
  });
}

/** Transitive downstream impact of an asset; unknown roots resolve to undefined (C34). */
export function useAssetImpact(
  assetId: string,
  options?: ImpactOptions,
): UseQueryResult<AssetImpact | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.impact.asset(assetId, options),
    queryFn: () => api.getAssetImpact(assetId, options),
  });
}

/**
 * Authoritative engine export paths for every published asset in a project
 * from `/projects/{id}/exports` (C14 follow-up).
 */
export function useProjectExports(projectId: string): UseQueryResult<readonly ExportRow[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.projectExports.list(projectId),
    queryFn: () => api.getProjectExports(projectId),
  });
}

/**
 * Authoritative engine export paths for a single asset from
 * `/assets/{id}/exports`; an unknown asset resolves to undefined (C14 follow-up).
 */
export function useAssetExports(assetId: string): UseQueryResult<readonly ExportRow[] | undefined> {
  const api = useApiClient();
  return useQuery({
    queryKey: queryKeys.assetExports.list(assetId),
    queryFn: () => api.getAssetExports(assetId),
  });
}
