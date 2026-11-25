import type { ActivityOptions } from "./activity";
import type { ActivityCalendarOptions } from "./activityCalendar";
import type { ActivityDomainOverviewOptions } from "./activityDomainOverview";
import type { ActivityOverviewOptions } from "./activityOverview";
import type { ActivityStatsOptions } from "./activityStats";
import type { AssetCalendarOptions } from "./assetCalendar";
import type { AssetDomainOverviewOptions } from "./assetDomainOverview";
import type { AssetFeedOptions } from "./assetFeed";
import type { AssetOverviewOptions } from "./assetOverview";
import type { VersionOverviewOptions } from "./versionOverview";
import type { AssetStatsOptions } from "./assetStats";
import type { AuditQuery } from "./audit";
import type { CapabilityFeedOptions } from "./capabilityFeed";
import type { CapabilityDomainOverviewOptions } from "./capabilityDomainOverview";
import type { CapabilityMatch } from "./catalog";
import type { ChainOverviewOptions } from "./chainOverview";
import type { CollaborationCalendarOptions } from "./collaborationCalendar";
import type { CollaborationDomainOverviewOptions } from "./collaborationDomainOverview";
import type { CollaborationFeedOptions } from "./collaborationFeed";
import type { CollaborationOverviewOptions } from "./collaborationOverview";
import type { CollaborationStatsOptions } from "./collaborationStats";
import type { CommentCalendarOptions } from "./commentCalendar";
import type { CommentDomainOverviewOptions } from "./commentDomainOverview";
import type { CommentStatsOptions } from "./commentStats";
import type { CommentFeedOptions } from "./commentFeed";
import type { CommentOverviewOptions } from "./commentOverview";
import type { ConversationCalendarOptions } from "./conversationCalendar";
import type { ConversationDomainOverviewOptions } from "./conversationDomainOverview";
import type { ConversationFeedOptions } from "./conversationFeed";
import type { ConversationOverviewOptions } from "./conversationOverview";
import type { ConversationStatsOptions } from "./conversationStats";
import type { ConversationStream } from "./conversationStream";
export type { ConversationStream };
import type { DashboardOptions } from "./dashboard";
import type { EventCalendarOptions } from "./eventCalendar";
import type { EventDomainOverviewOptions } from "./eventDomainOverview";
import type { EventFeedOptions } from "./eventFeed";
import type { EventOverviewOptions } from "./eventOverview";
import type { EventStatsOptions } from "./eventStats";
import type { ExtensionCalendarOptions } from "./extensionCalendar";
import type { ExtensionDomainOverviewOptions } from "./extensionDomainOverview";
import type { ExtensionFeedOptions } from "./extensionFeed";
import type { ExtensionStatsOptions } from "./extensionStats";
import type { ExportRow } from "./exports";
import type { WorkspaceCapabilityBoard } from "./workspaceCapabilities";
import type { WorkspaceTagBoard } from "./workspaceTags";
import type { WorkspaceStats } from "./workspaceStats";
import type { WorkspaceDomains } from "./workspaceDomains";
import type { WorkspaceFeeds } from "./workspaceFeeds";
import type { WorkspacePeaks } from "./workspacePeaks";
import type { WorkspaceTrends } from "./workspaceTrends";
import type { WorkspaceStreaks } from "./workspaceStreaks";
import type { HomeSummary } from "./homeSummary";
import type { HealthResponse, VersionResponse } from "../types";
import type { LineageCalendarOptions } from "./lineageCalendar";
import type { LineageDomainOverviewOptions } from "./lineageDomainOverview";
import type { ImpactOptions } from "./impact";
import type { JobDomainOverviewOptions } from "./jobDomainOverview";
import type { JobEventFrameOptions } from "./jobEventFrame";
import type { JobFeedOptions } from "./jobFeed";
import type { JobCalendarOptions } from "./jobCalendar";
import type { JobLogsOptions } from "./jobLogs";
import type { JobOverviewOptions } from "./jobOverview";
import type { JobQueueOptions } from "./jobQueue";
import type { JobStatsOptions } from "./jobStats";
import type { LineageFeedOptions } from "./lineageFeed";
import type { LineageOverviewOptions } from "./lineageOverview";
import type { LineageStatsOptions } from "./lineageStats";
import type { MembershipOverviewOptions } from "./membershipOverview";
import type { MembershipCalendarOptions } from "./membershipCalendar";
import type { MembershipDomainOverviewOptions } from "./membershipDomainOverview";
import type { MembershipFeed, MembershipFeedOptions } from "./membershipFeed";
import type { MembershipStatsOptions } from "./membershipStats";
import type { MessageCalendarOptions } from "./messageCalendar";
import type { MessageFeedOptions } from "./messageFeed";
import type { MessageDomainOverviewOptions } from "./messageDomainOverview";
import type { MessageStatsOptions } from "./messageStats";
import type { MessageOverviewOptions } from "./messageOverview";
import type { UserOverviewOptions } from "./userOverview";
import type { OperationDomainOverviewOptions } from "./operationDomainOverview";
import type { OrganizationDomainOverviewOptions } from "./organizationDomainOverview";
import type { UserDomainOverviewOptions } from "./userDomainOverview";
import type { OperationFeedOptions } from "./operationFeed";
import type { OperationJobFeedOptions } from "./operationJobFeed";
import type { OperationExecutionStatsOptions } from "./operationExecutionStats";
import type { OrganizationCalendarOptions } from "./organizationCalendar";
import type { OrganizationFeedOptions } from "./organizationFeed";
import type { OrganizationOverviewOptions } from "./organizationOverview";
import type { OrganizationStatsOptions } from "./organizationStats";
import type { UserCalendarOptions } from "./userCalendar";
import type { UserFeedOptions } from "./userFeed";
import type { UserStatsOptions } from "./userStats";
import type { OrchestrationStatsOptions } from "./orchestrationStats";
import type { OrchestrationFeedOptions } from "./orchestrationFeed";
import type { OrchestrationOverviewOptions } from "./orchestrationOverview";
import type { OrchestrationCalendarOptions } from "./orchestrationCalendar";
import type { PipelineCalendarOptions } from "./pipelineCalendar";
import type { PipelineFeedOptions } from "./pipelineFeed";
import type { PipelineOverviewOptions } from "./pipelineOverview";
import type { PipelineStatsOptions } from "./pipelineStats";
import type { PlanOverviewOptions } from "./planOverview";
import type { RunOverviewOptions } from "./runOverview";
import type { ProjectCalendarOptions } from "./projectCalendar";
import type { ProjectDomainOverviewOptions } from "./projectDomainOverview";
import type { ProjectDetail } from "./projectDetail";
import type { ProjectFeedOptions } from "./projectFeed";
import type { ProjectOverviewOptions } from "./projectOverview";
import type { ProjectStatsOptions } from "./projectStats";
import type { ProviderFeedOptions } from "./providerFeed";
import type { ProviderStatsOptions } from "./providerStats";
import type { ProviderDomainOverviewOptions } from "./providerDomainOverview";
import type { PublishCalendarOptions } from "./publishCalendar";
import type { PublishDomainOverviewOptions } from "./publishDomainOverview";
import type { PublishFeedOptions } from "./publishFeed";
import type { PublishOverviewOptions } from "./publishOverview";
import type { PublishStatsOptions } from "./publishStats";
import type { RetryCalendarOptions } from "./retryCalendar";
import type { RetryDomainOverviewOptions } from "./retryDomainOverview";
import type { RetryFeedOptions } from "./retryFeed";
import type { RetryOverviewOptions } from "./retryOverview";
import type { RetryStatsOptions } from "./retryStats";
import type { SearchOptions } from "./search";
import type { SearchCalendarOptions } from "./searchCalendar";
import type { SearchDomainOverviewOptions } from "./searchDomainOverview";
import type { SearchFeedOptions } from "./searchFeed";
import type { SearchOverviewOptions } from "./searchOverview";
import type { SearchStatsOptions } from "./searchStats";
import type { SearchSuggestOptions } from "./searchSuggest";
import type { TagCalendarOptions } from "./tagCalendar";
import type { TagDomainOverviewOptions } from "./tagDomainOverview";
import type { TagFeedOptions } from "./tagFeed";
import type { TagOptions } from "./tags";
import type { TagOverviewOptions } from "./tagOverview";
import type { TagStatsOptions } from "./tagStats";
import type { TimelineOptions } from "./timeline";
import type { TimelineCalendarOptions } from "./timelineCalendar";
import type { TimelineDomainOverviewOptions } from "./timelineDomainOverview";
import type { TimelineOverviewOptions } from "./timelineOverview";
import type { TimelineStatsOptions } from "./timelineStats";
import type { UploadCalendarOptions } from "./uploadCalendar";
import type { UploadDomainOverviewOptions } from "./uploadDomainOverview";
import type { UploadFeedOptions } from "./uploadFeed";
import type { UploadStatsOptions } from "./uploadStats";
import type { VersionCalendarOptions } from "./versionCalendar";
import type { VersionDomainOverviewOptions } from "./versionDomainOverview";
import type { VersionFeedOptions } from "./versionFeed";
import type { VersionStatsOptions } from "./versionStats";
import type { WorkspaceHealthOptions } from "./workspaceHealth";
import type { WorkspaceOverviewOptions } from "./workspaceOverview";
import type { WorkspaceProjectBoardOptions } from "./workspaceProjects";
import type { WorkspaceAssetBoardOptions } from "./workspaceAssets";
import type { WorkspaceJobBoardOptions } from "./workspaceJobs";
import type { WorkspaceConversationBoardOptions } from "./workspaceConversations";
import type { WorkspaceCommentBoardOptions } from "./workspaceComments";
import type { WorkspaceUploadBoardOptions } from "./workspaceUploads";
import type { WorkspacePublishBoardOptions } from "./workspacePublishes";
import type { WorkspaceActivityBoardOptions } from "./workspaceActivity";
import type { WorkspaceMessagesBoardOptions } from "./workspaceMessages";
import type { WorkspaceRetriesBoardOptions } from "./workspaceRetries";
import type { WorkspaceExtensionsBoardOptions } from "./workspaceExtensions";
import type { WorkspaceProvidersBoardOptions } from "./workspaceProviders";
import type { WorkspaceCapabilityBoardOptions } from "./workspaceCapabilities";
import type { WorkspaceTagBoardOptions } from "./workspaceTags";
import type { WorkspaceStatsOptions } from "./workspaceStats";
import type { WorkspaceDomainsOptions } from "./workspaceDomains";
import type { WorkspaceFeedsOptions } from "./workspaceFeeds";
import type { WorkspacePeaksOptions } from "./workspacePeaks";
import type { WorkspaceTrendsOptions } from "./workspaceTrends";
import type { WorkspaceStreaksOptions } from "./workspaceStreaks";
import type { WorkspaceWeekdaysOptions } from "./workspaceWeekdays";
import type { WorkspaceUsersBoardOptions } from "./workspaceUsers";
import type { WorkspaceOrganizationsBoardOptions } from "./workspaceOrganizations";
import type { WorkspaceOperationsBoardOptions } from "./workspaceOperations";
import type { WorkspacePipelinesBoardOptions } from "./workspacePipelines";
import type { WorkspaceMembershipsBoardOptions } from "./workspaceMemberships";
import type { WorkspaceSearchBoardOptions } from "./workspaceSearch";
import type { WorkspaceCollaborationBoardOptions } from "./workspaceCollaboration";
import type { WorkspaceTimelineBoardOptions } from "./workspaceTimeline";
import type { WorkspaceOrchestrationBoardOptions } from "./workspaceOrchestration";
import type { WorkspaceCalendarOptions } from "./workspaceCalendar";
import type { WorkspaceEventBoardOptions } from "./workspaceEvents";
import type { WorkspaceVersionBoardOptions } from "./workspaceVersions";
import type { WorkspaceLineageBoardOptions } from "./workspaceLineage";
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
  LoginRequest,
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
  RefreshRequest,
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
import * as mockApi from "./mock/mockApi";

/**
 * Mock API client facade.
 *
 * Screens and query hooks depend on this interface only. A live HTTP client
 * implementing the same shape (against `src/api`) can be dropped in without
 * touching consumers. Payload types come from the shared contracts in
 * `src/types`; `HomeSummary` / `ProjectDetail` are assembled view models.
 */
export interface ApiClient {
  /** Authoritative liveness probe from `GET /health` (stays 200; gate on `status`). */
  getHealth(): Promise<HealthResponse>;
  /** Authoritative API contract version + build identifier from `GET /version`. */
  getVersion(): Promise<VersionResponse>;
  getHomeSummary(): Promise<HomeSummary>;
  /**
   * Newest-first authoritative workspace activity feed (C29). An unknown
   * `projectId` scope surfaces a normalized 404 `ApiError` on both transports.
   */
  getActivity(options?: ActivityOptions): Promise<ActivityFeed>;
  /**
   * Authoritative activity calendar from `/activity/calendar`, a newest-first page
   * of active UTC days optionally scoped by project. An unknown `projectId` scope
   * surfaces a normalized 404 `ApiError` on both transports (C382).
   */
  getActivityCalendar(options?: ActivityCalendarOptions): Promise<ActivityCalendar>;
  /**
   * Authoritative activity-domain dashboard snapshot (whole-scope event/participant
   * counts, zero-filled per-kind/per-project breakdowns, whole-scope recency and a
   * bounded newest-first recent-event page) from `/activity/overview`, optionally
   * project-scoped (C513).
   */
  getActivityDomainOverview(
    options?: ActivityDomainOverviewOptions,
  ): Promise<ActivityDomainOverview>;
  /**
   * Authoritative unified workspace timeline from `/timeline`, optionally scoped
   * by kind/project and bounded by limit. An unknown `projectId` scope surfaces a
   * normalized 404 `ApiError` on both transports (C365).
   */
  getTimeline(options?: TimelineOptions): Promise<Timeline>;
  /**
   * Authoritative timeline activity calendar from `/timeline/calendar`, a
   * newest-first page of active UTC days optionally scoped by project. An
   * unknown `projectId` scope surfaces a normalized 404 `ApiError` on both
   * transports (C378).
   */
  getTimelineCalendar(options?: TimelineCalendarOptions): Promise<TimelineCalendar>;
  /**
   * Authoritative timeline metrics derived by `/timeline/stats`, optionally
   * project-scoped. An unknown `projectId` scope surfaces a normalized 404
   * `ApiError` on both transports (C369).
   */
  getTimelineStats(options?: TimelineStatsOptions): Promise<TimelineStats>;
  /**
   * Compact timeline-domain dashboard snapshot (whole-scope entry/project totals,
   * zero-filled kind/project breakdowns, newest-entry recency and a bounded
   * newest-first recent-entry page) from `/timeline/overview`, optionally
   * project/kind scoped (C570). Stats-shared counts stay whole-scope; only the
   * recent page is narrowed by `kind`.
   */
  getTimelineDomainOverview(
    options?: TimelineDomainOverviewOptions,
  ): Promise<TimelineDomainOverview>;
  /**
   * Authoritative single timeline-entry snapshot (identity, joined project,
   * project-scoped counts and same-project siblings) from
   * `/timeline/{kind}:{uuid}/overview`; a well-formed key with no live entry
   * resolves to `undefined` and a malformed key surfaces a normalized 422
   * `ApiError` on both transports (C374).
   */
  getTimelineOverview(
    entryKey: string,
    options?: TimelineOverviewOptions,
  ): Promise<TimelineOverview | undefined>;
  /** Authoritative activity metrics derived by `/activity/stats`, optionally project-scoped (C89). */
  getActivityStats(options?: ActivityStatsOptions): Promise<ActivityStats>;
  /**
   * Authoritative single activity-event snapshot (identity, joined project,
   * project-scoped counts and same-project siblings) from `/activity/{id}/overview`;
   * a well-formed id with no live event resolves to `undefined` (C290).
   */
  getActivityOverview(
    eventId: string,
    options?: ActivityOverviewOptions,
  ): Promise<ActivityOverview | undefined>;
  /** Authoritative workspace snapshot derived by the backend `/dashboard` endpoint (C25). */
  getDashboard(options?: DashboardOptions): Promise<DashboardSummary>;
  /**
   * Authoritative workspace operational-health readiness snapshot from
   * `/workspace/health`, optionally project-scoped (jobs + storage only). An
   * unknown `projectId` scope surfaces a normalized 404 `ApiError` and a
   * malformed one a 422 on both transports (C577).
   */
  getWorkspaceHealth(options?: WorkspaceHealthOptions): Promise<WorkspaceHealth>;
  /**
   * Authoritative workspace command-center snapshot from `/workspace/overview`:
   * whole-scope entity counts, the readiness block and a bounded newest-first
   * activity page in one call. Counts/health are never bounded by `recentLimit`;
   * an unknown `projectId` surfaces a normalized 404 and a malformed one or an
   * out-of-range limit a 422 on both transports (C581).
   */
  getWorkspaceOverview(options?: WorkspaceOverviewOptions): Promise<WorkspaceOverview>;
  /**
   * Authoritative workspace project board from `/workspace/projects`: a bounded
   * newest-first page of per-project lifecycle/count/readiness snapshots whose
   * whole-scope `total` and zero-filled lifecycle breakdown are never bounded by
   * `limit` (C585). An invalid `status` or out-of-range `limit` surfaces a
   * normalized 422 `ApiError` on both transports.
   */
  getWorkspaceProjectBoard(
    options?: WorkspaceProjectBoardOptions,
  ): Promise<WorkspaceProjectBoard>;
  /**
   * Authoritative workspace asset board from `/workspace/assets`: a bounded
   * newest-first page of per-asset overview snapshots whose whole-scope `total`
   * and zero-filled type/status breakdowns are never bounded by `limit` (C588).
   * An invalid type/status/limit or malformed project id surfaces a normalized
   * 422 `ApiError` and an unknown project a 404 on both transports.
   */
  getWorkspaceAssetBoard(
    options?: WorkspaceAssetBoardOptions,
  ): Promise<WorkspaceAssetBoard>;
  /**
   * Authoritative workspace job board from `/workspace/jobs`: a bounded
   * newest-first page of per-job overview snapshots whose whole-scope `total`
   * and zero-filled status breakdown are never bounded by `limit` (C588).
   * An invalid status/limit or malformed project id surfaces a normalized 422
   * `ApiError` and an unknown project a 404 on both transports.
   */
  getWorkspaceJobBoard(
    options?: WorkspaceJobBoardOptions,
  ): Promise<WorkspaceJobBoard>;
  /**
   * Authoritative workspace conversation board from `/workspace/conversations`:
   * a bounded newest-first page of per-conversation overview snapshots whose
   * whole-scope `total` and zero-filled role breakdown are never bounded by
   * `limit`. An invalid role/limit or malformed project id surfaces a normalized
   * 422 `ApiError` and an unknown project a 404 on both transports.
   */
  getWorkspaceConversationBoard(
    options?: WorkspaceConversationBoardOptions,
  ): Promise<WorkspaceConversationBoard>;
  /**
   * Authoritative workspace comment board from `/workspace/comments`: a bounded
   * newest-first page of per-comment overview snapshots whose whole-scope `total`
   * and zero-filled reference breakdown are never bounded by `limit`. An invalid
   * reference/limit or malformed project id surfaces a normalized 422 `ApiError`
   * and an unknown project a 404 on both transports.
   */
  getWorkspaceCommentBoard(
    options?: WorkspaceCommentBoardOptions,
  ): Promise<WorkspaceCommentBoard>;
  /**
   * Authoritative workspace upload board from `/workspace/uploads`: a bounded
   * newest-first page of per-ticket overview snapshots whose whole-scope `total`
   * and zero-filled status breakdown are never bounded by `limit`. An invalid
   * status/limit or malformed project id surfaces a normalized 422 `ApiError`
   * and an unknown project a 404 on both transports.
   */
  getWorkspaceUploadBoard(
    options?: WorkspaceUploadBoardOptions,
  ): Promise<WorkspaceUploadBoard>;
  /**
   * Authoritative workspace publish board from `/workspace/publishes`: a bounded
   * newest-first page of per-publication snapshots whose whole-scope `total`
   * and zero-filled type breakdown are never bounded by `limit`. An invalid
   * type/limit or malformed project id surfaces a normalized 422 `ApiError`
   * and an unknown project a 404 on both transports.
   */
  getWorkspacePublishBoard(
    options?: WorkspacePublishBoardOptions,
  ): Promise<WorkspacePublishBoard>;
  /**
   * Authoritative workspace event board from `/workspace/events`: a bounded
   * newest-first page of per-event snapshots whose whole-scope `total` and
   * zero-filled type breakdown are never bounded by `limit`. An invalid
   * type/limit or malformed project id surfaces a normalized 422 `ApiError`
   * and an unknown project a 404 on both transports.
   */
  getWorkspaceEvents(options?: WorkspaceEventBoardOptions): Promise<WorkspaceEventBoard>;
  /**
   * Authoritative workspace version board from `/workspace/versions`: a bounded
   * newest-first page of per-version snapshots whose whole-scope `total` and
   * ascending `by_version` breakdown are never bounded by `limit`. A malformed
   * project id or out-of-range limit surfaces a normalized 422 `ApiError` and an
   * unknown project a 404 on both transports.
   */
  getWorkspaceVersions(
    options?: WorkspaceVersionBoardOptions,
  ): Promise<WorkspaceVersionBoard>;
  /**
   * Authoritative workspace lineage board from `/workspace/lineage`: a bounded
   * newest-first page of per-relationship snapshots whose whole-scope `total` and
   * zero-filled `by_type` breakdown are never bounded by `limit`. Each row reuses
   * the canonical single-relationship overview derivation. A malformed project id
   * or out-of-range limit surfaces a normalized 422 `ApiError` and an unknown
   * project a 404 on both transports (C619).
   */
  getWorkspaceLineage(
    options?: WorkspaceLineageBoardOptions,
  ): Promise<WorkspaceLineageBoard>;
  /**
   * Authoritative workspace activity board from `/workspace/activity`: a bounded
   * newest-first page of per-event snapshots whose whole-scope `total` and
   * zero-filled `by_kind` breakdown are never bounded by `limit`. An invalid
   * kind/limit or malformed project id surfaces a normalized 422 `ApiError` and an
   * unknown project a 404 on both transports.
   */
  getWorkspaceActivity(
    options?: WorkspaceActivityBoardOptions,
  ): Promise<WorkspaceActivityBoard>;
  /**
   * Authoritative workspace message board from `/workspace/messages`: a bounded
   * newest-first page of per-message snapshots whose whole-scope `total` and
   * zero-filled `by_role` breakdown are never bounded by `limit`. An invalid
   * role/limit or malformed project id surfaces a normalized 422 `ApiError` and an
   * unknown project a 404 on both transports.
   */
  getWorkspaceMessages(
    options?: WorkspaceMessagesBoardOptions,
  ): Promise<WorkspaceMessageBoard>;
  /**
   * Authoritative workspace retry board from `/workspace/retries`: a bounded
   * newest-first page of per-retried-job snapshots whose whole-scope `total` and
   * zero-filled `by_status` breakdown are never bounded by `limit`. An invalid
   * status/limit or malformed project id surfaces a normalized 422 `ApiError` and
   * an unknown project a 404 on both transports.
   */
  getWorkspaceRetries(
    options?: WorkspaceRetriesBoardOptions,
  ): Promise<WorkspaceRetryBoard>;
  /**
   * Authoritative workspace extension board from `/workspace/extensions`: a
   * bounded newest-first page of per-extension snapshots whose whole-scope
   * `total` and zero-filled `by_status`/`by_type` breakdowns are never bounded
   * by `limit`. Each row reuses the canonical single-extension overview
   * derivation. An invalid type/status or out-of-range `limit` surfaces a
   * normalized 422 `ApiError` on both transports.
   */
  getWorkspaceExtensions(
    options?: WorkspaceExtensionsBoardOptions,
  ): Promise<WorkspaceExtensionBoard>;
  /**
   * Authoritative workspace provider board from `/workspace/providers`: a bounded
   * page of per-provider snapshots ordered by ascending `(name, provider_id)` whose
   * whole-scope `total` and zero-filled `by_status`/`by_location` breakdowns are
   * never bounded by `limit`. Each row reuses the canonical single-provider
   * overview derivation. An invalid location/status or out-of-range `limit`
   * surfaces a normalized 422 `ApiError` on both transports (C643).
   */
  getWorkspaceProviders(
    options?: WorkspaceProvidersBoardOptions,
  ): Promise<WorkspaceProviderBoard>;
  /**
   * Authoritative workspace user board from `/workspace/users`: a bounded
   * newest-first page of per-account snapshots whose whole-scope `total` and
   * zero-filled `by_role` breakdown are never bounded by `limit`. Each row reuses
   * the canonical single-user overview derivation. An optional `org_id` narrows
   * only `by_role`; a malformed org id or out-of-range `limit` surfaces a
   * normalized 422 `ApiError` on both transports (C647).
   */
  getWorkspaceUsers(options?: WorkspaceUsersBoardOptions): Promise<WorkspaceUserBoard>;
  /**
   * Authoritative workspace organization board from `/workspace/organizations`: a
   * bounded newest-first page of per-organization snapshots whose whole-scope
   * `total` and zero-filled `by_role` breakdown are never bounded by `limit`.
   * Each row reuses the canonical single-organization overview derivation. An
   * optional `org_id` narrows only `by_role`; a malformed org id or out-of-range
   * `limit` surfaces a normalized 422 `ApiError` on both transports (C659).
   */
  getWorkspaceOrganizations(
    options?: WorkspaceOrganizationsBoardOptions,
  ): Promise<WorkspaceOrganizationBoard>;
  /**
   * Authoritative workspace operation board from `/workspace/operations`: a
   * bounded ascending `(title, operation_id)` page of per-operation snapshots
   * whose whole-scope `total` and zero-filled `by_output_type`/`by_input_type`
   * breakdowns are never bounded by `limit`. Each row reuses the canonical
   * single-operation overview derivation. Optional `streaming`/`provider_id`
   * narrow rows, total and breakdowns together; an invalid filter or
   * out-of-range `limit` surfaces a normalized 422 `ApiError` on both
   * transports (C663).
   */
  getWorkspaceOperations(
    options?: WorkspaceOperationsBoardOptions,
  ): Promise<WorkspaceOperationBoard>;
  /**
   * Authoritative workspace pipeline board from `/workspace/pipelines`: a bounded
   * newest-first `(created_at, chain_id)` page of per-chain snapshots whose
   * whole-scope `total` and zero-filled `by_kind`/`by_project` breakdowns are
   * never bounded by `limit`. Each row reuses the canonical single-chain
   * overview derivation. An optional `project_id` narrows rows, total and
   * breakdowns together; a malformed id or out-of-range `limit` surfaces a
   * normalized 422 `ApiError` and an unknown project a 404 on both transports
   * (C667).
   */
  getWorkspacePipelines(
    options?: WorkspacePipelinesBoardOptions,
  ): Promise<WorkspacePipelineBoard>;
  /**
   * Authoritative workspace membership board from `/workspace/memberships`: a bounded
   * newest-first `(joined_at, org_id, user_id)` page of per-membership snapshots whose
   * whole-scope `total` and zero-filled `by_role`/`by_organization` breakdowns are
   * never bounded by `limit`. Each row reuses the canonical single-membership overview
   * derivation. Optional `org_id`/`role` narrow rows, total and breakdowns together;
   * a malformed id/role or out-of-range `limit` surfaces a normalized 422 `ApiError`
   * and an unknown org yields a zero-filled board on both transports (C671).
   */
  getWorkspaceMemberships(
    options?: WorkspaceMembershipsBoardOptions,
  ): Promise<WorkspaceMembershipBoard>;
  /**
   * Authoritative workspace search board from `/workspace/search`: a bounded
   * newest-first `(updated_at, kind, id)` page of per-document snapshots whose
   * whole-scope `total` and zero-filled `by_kind` breakdown are never bounded by
   * `limit`. Each row reuses the canonical single-document overview derivation.
   * An optional `project_id`/`kind` narrows rows and total together (the
   * breakdown keeps describing the whole project scope); a malformed id/kind or
   * out-of-range limit surfaces a normalized 422 `ApiError` and an unknown project
   * a 404 on both transports (C675).
   */
  getWorkspaceSearch(
    options?: WorkspaceSearchBoardOptions,
  ): Promise<WorkspaceSearchBoard>;
  /**
   * Authoritative workspace collaboration board from `/workspace/collaboration`: a
   * bounded newest-first `(occurred_at, signal_id, signal, project_id)` page of
   * per-signal snapshots whose whole-scope `total` and zero-filled `by_state`
   * breakdown are never bounded by `limit`. Each row reuses the canonical
   * single-collaboration-signal overview counts. An optional `project_id` narrows
   * rows, total and breakdown together while an optional `signal` narrows rows and
   * total only; a malformed id/signal or out-of-range `limit` surfaces a normalized
   * 422 `ApiError` and an unknown project a 404 on both transports (C680).
   */
  getWorkspaceCollaboration(
    options?: WorkspaceCollaborationBoardOptions,
  ): Promise<WorkspaceCollaborationBoard>;
  /**
   * Authoritative workspace timeline board from `/workspace/timeline`: a bounded
   * newest-first `(occurred_at, kind, id)` page of per-entry snapshots whose
   * whole-scope `total` and zero-filled `by_kind` breakdown are never bounded by
   * `limit`. Each row reuses the canonical single-entry overview's joined project
   * context and project-scoped counts. An optional `project_id` narrows rows,
   * total and breakdown together while an optional `kind` narrows rows and total
   * only; a malformed id/kind or out-of-range `limit` surfaces a normalized 422
   * `ApiError` and an unknown project a 404 on both transports (C683).
   */
  getWorkspaceTimeline(
    options?: WorkspaceTimelineBoardOptions,
  ): Promise<WorkspaceTimelineBoard>;
  /**
   * Authoritative workspace orchestration board from `/workspace/orchestration`:
   * a bounded newest-first `(created_at, kind, id)` page of per-entry snapshots
   * whose whole-scope `total` and zero-filled `by_stage` breakdown are never
   * bounded by `limit`. Each row reuses the canonical single-entry plan/run
   * overview's whole-entry count block. An optional `project_id` narrows rows,
   * total and breakdown together while an optional `kind` narrows rows and total
   * only; a malformed id/kind or out-of-range `limit` surfaces a normalized 422
   * `ApiError` and an unknown project a 404 on both transports (C686).
   */
  getWorkspaceOrchestration(
    options?: WorkspaceOrchestrationBoardOptions,
  ): Promise<WorkspaceOrchestrationBoard>;
  /**
   * Authoritative cross-domain workspace calendar from `/workspace/calendar`: a
   * bounded, newest-first page of active UTC days aggregated from all canonical
   * per-domain calendars. An optional `domain` narrows to one calendar, an
   * optional `project_id` scopes only the project-aware calendars, and `days`
   * bounds the page while totals/breakdowns stay whole-scope. A malformed
   * input surfaces a normalized 422 `ApiError` and an unknown project a 404 on
   * both transports (C690).
   */
  getWorkspaceCalendar(options?: WorkspaceCalendarOptions): Promise<WorkspaceCalendar>;
  /**
   * Authoritative workspace capability board from `/workspace/capabilities`: a
   * bounded page of per-capability snapshots ordered by ascending `operation_id`
   * whose whole-scope `total` and zero-filled `by_status`/`by_location`
   * breakdowns are never bounded by `limit`. Each row reuses the canonical
   * single-capability overview derivation. An optional `location`/`status`
   * narrows only the breakdowns; an invalid filter or out-of-range `limit`
   * surfaces a normalized 422 `ApiError` on both transports (C652).
   */
  getWorkspaceCapabilities(
    options?: WorkspaceCapabilityBoardOptions,
  ): Promise<WorkspaceCapabilityBoard>;
  /**
   * Authoritative workspace tag board from `/workspace/tags`: a bounded page of
   * per-tag snapshots ordered by the canonical tag feed whose whole-scope `total`
   * and zero-filled `by_project` breakdown are never bounded by `limit`. Each
   * row reuses the canonical single-tag overview derivation. An optional
   * `project_id` narrows only the breakdown; a malformed id / out-of-range
   * `limit` surfaces a 422 and an unknown project a 404 on both transports.
   */
  getWorkspaceTags(options?: WorkspaceTagBoardOptions): Promise<WorkspaceTagBoard>;
  /**
   * Authoritative workspace statistics rollup from `/workspace/stats`: a
   * zero-filled per-domain headline snapshot whose every count is read from its
   * own canonical `/{domain}/stats` derivation. An optional `domain` narrows to
   * one headline; an optional `project_id` validates the project (404) and
   * scopes only the domain derivations with a project axis. A malformed id or
   * domain surfaces a 422 on both transports.
   */
  getWorkspaceStats(options?: WorkspaceStatsOptions): Promise<WorkspaceStats>;
  /**
   * Authoritative workspace domain directory from `/workspace/domains`: a
   * zero-filled per-domain record/active-day snapshot whose every count is read
   * verbatim from that domain's own `/{domain}/stats` headline and
   * `/{domain}/calendar` total. An optional `domain` narrows to one domain; an
   * optional `project_id` validates the project (404) and scopes only the
   * project-aware domains. A malformed id or domain surfaces a 422 on both
   * transports.
   */
  getWorkspaceDomains(options?: WorkspaceDomainsOptions): Promise<WorkspaceDomains>;
  /**
   * Authoritative workspace feed directory from `/workspace/feeds`: a zero-filled
   * per-domain feed-size (`total`) and newest-active-day (`newest_day`) snapshot
   * whose every value is read from that domain's own `/{domain}/feed` and
   * `/{domain}/calendar` derivations. An optional `domain` narrows to one domain;
   * an optional `project_id` validates the project (404) and scopes only the
   * project-aware domains. A malformed id or domain surfaces a 422 on both
   * transports.
   */
  getWorkspaceFeeds(options?: WorkspaceFeedsOptions): Promise<WorkspaceFeeds>;
  /**
   * Authoritative workspace peak-activity directory from `/workspace/peaks`: a
   * zero-filled per-domain busiest-day (`peak_day`/`peak_count`) snapshot whose
   * every value is read from that domain's own `/{domain}/calendar` derivation.
   * An optional `domain` narrows to one domain; an optional `project_id`
   * validates the project (404) and scopes only the project-aware domains. A
   * malformed id or domain surfaces a 422 on both transports.
   */
  getWorkspacePeaks(options?: WorkspacePeaksOptions): Promise<WorkspacePeaks>;
  /**
   * Authoritative workspace activity-trend directory from `/workspace/trends`: a
   * zero-filled per-domain recent-vs-prior snapshot whose counts come from each
   * domain's own `/{domain}/calendar` derivation. An optional `domain` narrows to
   * one domain, `project_id` scopes only the project-aware domains (404 on an
   * unknown project) and `window` bounds both compared ranges (1..90). Malformed
   * filters surface a 422 on both transports.
   */
  getWorkspaceTrends(options?: WorkspaceTrendsOptions): Promise<WorkspaceTrends>;
  /**
   * Authoritative workspace activity-streak directory from `/workspace/streaks`: a
   * zero-filled per-domain current/longest active-day snapshot whose active days
   * come from each domain's own `/{domain}/calendar` derivation. An optional
   * `domain` narrows to one domain, `project_id` scopes only the project-aware
   * domains (404 on an unknown project) and `window` bounds the trailing history
   * (1..365). Malformed filters surface a 422 on both transports.
   */
  getWorkspaceStreaks(options?: WorkspaceStreaksOptions): Promise<WorkspaceStreaks>;
  /**
   * Authoritative workspace activity weekday-profile directory from
   * `/workspace/weekdays`: zero-filled Monday-first per-domain record counts from
   * each canonical calendar. `domain` narrows the directory, `project_id` scopes
   * only project-aware domains (unknown -> 404), and `window` bounds history
   * (1..365). Malformed filters surface a 422 on both transports.
   */
  getWorkspaceWeekdays(options?: WorkspaceWeekdaysOptions): Promise<WorkspaceWeekdays>;
  /** Authoritative job execution metrics derived by `/jobs/stats`, optionally project-scoped (C40). */
  getJobStats(options?: JobStatsOptions): Promise<JobStats>;
  /** Newest-first authoritative job feed derived by `/jobs/feed`, optionally project/status-scoped (C141). */
  getJobFeed(options?: JobFeedOptions): Promise<JobFeed>;
  /**
   * Authoritative job-domain dashboard snapshot (whole-scope counts, zero-filled
   * status/per-operation breakdowns and a bounded newest-first recent-job page)
   * from `/jobs/overview`, optionally project-scoped (C479).
   */
  getJobDomainOverview(
    options?: JobDomainOverviewOptions,
  ): Promise<JobDomainOverview>;
  /**
   * Authoritative job calendar from `/jobs/calendar`, a newest-first page of
   * active UTC days optionally scoped by project/status. An unknown `projectId`
   * scope surfaces a normalized 404 `ApiError` on both transports (C386).
   */
  getJobCalendar(options?: JobCalendarOptions): Promise<JobCalendar>;
  /**
   * Authoritative asset calendar from `/assets/calendar`, a newest-first page of
   * active UTC days optionally scoped by project/asset type. An unknown
   * `projectId` scope surfaces a normalized 404 `ApiError` on both transports (C390).
   */
  getAssetCalendar(options?: AssetCalendarOptions): Promise<AssetCalendar>;
  /** Authoritative asset inventory metrics derived by `/assets/stats`, optionally project-scoped (C49). */
  getAssetStats(options?: AssetStatsOptions): Promise<AssetStats>;
  /** Newest-first authoritative asset feed derived by `/assets/feed`, optionally project-scoped (C137). */
  getAssetFeed(options?: AssetFeedOptions): Promise<AssetFeed>;
  /**
   * Authoritative asset-domain dashboard snapshot (whole-scope counts, zero-filled
   * breakdowns and a bounded newest-first recent-asset page) from
   * `/assets/overview`, optionally project-scoped (C474).
   */
  getAssetDomainOverview(
    options?: AssetDomainOverviewOptions,
  ): Promise<AssetDomainOverview>;
  /** Authoritative conversation/message metrics derived by `/conversations/stats`, optionally project-scoped (C45). */
  getConversationStats(options?: ConversationStatsOptions): Promise<ConversationStats>;
  /**
   * Authoritative conversation-domain dashboard snapshot (whole-scope totals,
   * zero-filled message role/status breakdowns, activity recency and a bounded
   * newest-first recent-conversation page) from `/conversations/overview`,
   * optionally project-scoped (C488).
   */
  getConversationDomainOverview(
    options?: ConversationDomainOverviewOptions,
  ): Promise<ConversationDomainOverview>;
  /** Newest-first authoritative conversation feed derived by `/conversations/feed`, optionally project-scoped (C133). */
  getConversationFeed(options?: ConversationFeedOptions): Promise<ConversationFeed>;
  /**
   * Authoritative conversation calendar from `/conversations/calendar`, a newest-first page
   * of active UTC days optionally scoped by project. An unknown `projectId` scope surfaces a
   * normalized 404 `ApiError` on both transports (C410).
   */
  getConversationCalendar(options?: ConversationCalendarOptions): Promise<ConversationCalendar>;
  /** Newest-first authoritative comment feed derived by `/comments/feed`, optionally project-scoped (C149). */
  getCommentFeed(options?: CommentFeedOptions): Promise<CommentFeed>;
  /**
   * Authoritative comment calendar from `/comments/calendar`, a newest-first page
   * of active UTC days optionally scoped by project. An unknown `projectId` scope
   * surfaces a normalized 404 `ApiError` on both transports (C402).
   */
  getCommentCalendar(options?: CommentCalendarOptions): Promise<CommentCalendar>;
  /** Authoritative comment metrics derived by `/comments/stats`, optionally project-scoped (C165). */
  getCommentStats(options?: CommentStatsOptions): Promise<CommentStats>;
  /**
   * Authoritative comment-domain dashboard snapshot (whole-scope comment/author/
   * project totals, zero-filled reference/per-project/per-author breakdowns,
   * comment recency and a bounded newest-first recent-comment page) from
   * `/comments/overview`, optionally project-scoped (C500).
   */
  getCommentDomainOverview(
    options?: CommentDomainOverviewOptions,
  ): Promise<CommentDomainOverview>;
  /**
   * Authoritative single-comment snapshot (identity, joined project, reference,
   * whole-project/thread activity and same-thread siblings) from
   * `/comments/{id}/overview`; unknown comments resolve to `undefined` (C254).
   */
  getCommentOverview(
    commentId: string,
    options?: CommentOverviewOptions,
  ): Promise<CommentOverview | undefined>;
  /** Authoritative project portfolio metrics derived by `/projects/stats`, optionally org-scoped (C53). */
  getProjectStats(options?: ProjectStatsOptions): Promise<ProjectStats>;
  /**
   * Authoritative project-domain dashboard snapshot (whole-scope portfolio counts,
   * a zero-filled lifecycle breakdown and a bounded newest-first recent-project
   * page) from `/projects/overview`, optionally org-scoped (C483).
   */
  getProjectDomainOverview(
    options?: ProjectDomainOverviewOptions,
  ): Promise<ProjectDomainOverview>;
  /**
   * Authoritative project calendar from `/projects/calendar`, a newest-first page of
   * active UTC days optionally scoped by org/lifecycle. An unknown-but-valid org
   * yields a zero-filled calendar on both transports (C423).
   */
  getProjectCalendar(options?: ProjectCalendarOptions): Promise<ProjectCalendar>;
  /** Newest-first authoritative project feed derived by `/projects/feed`, optionally org/lifecycle-scoped (C145). */
  getProjectFeed(options?: ProjectFeedOptions): Promise<ProjectFeed>;
  /** Authoritative provider fleet metrics derived by `/providers/stats`, optionally filtered (C57). */
  getProviderStats(options?: ProviderStatsOptions): Promise<ProviderStats>;
  /** Deterministic authoritative provider feed derived by `/providers/feed`, optionally filtered/limited (C185). */
  getProviderFeed(options?: ProviderFeedOptions): Promise<ProviderFeed>;
  /**
   * Authoritative provider-fleet dashboard snapshot from `/providers/overview`:
   * whole-scope stats-shared totals/breakdowns plus a bounded deterministic
   * provider page, optionally filtered (C517).
   */
  getProviderDomainOverview(
    options?: ProviderDomainOverviewOptions,
  ): Promise<ProviderDomainOverview>;
  /** Authoritative extension registry/installation metrics derived by `/extensions/stats`, optionally filtered (C61). */
  getExtensionStats(options?: ExtensionStatsOptions): Promise<ExtensionStats>;
  /** Newest-first authoritative extension installation feed derived by `/extensions/feed`, optionally filtered/limited (C173). */
  getExtensionFeed(options?: ExtensionFeedOptions): Promise<ExtensionFeed>;
  /**
   * Authoritative extension-fleet dashboard snapshot from `/extensions/overview`:
   * whole-scope stats-shared totals/breakdowns plus a bounded deterministic
   * extension page, optionally filtered (C521).
   */
  getExtensionDomainOverview(
    options?: ExtensionDomainOverviewOptions,
  ): Promise<ExtensionDomainOverview>;
  /**
   * Authoritative extension-installation calendar from `/extensions/calendar`, a
   * newest-first page of active UTC days optionally scoped by type/status (C442).
   */
  getExtensionCalendar(options?: ExtensionCalendarOptions): Promise<ExtensionCalendar>;
  /**
   * Authoritative single-extension snapshot (manifest identity, trust and
   * declared scope) from `/extensions/{id}/overview`; unknown extensions
   * resolve to `undefined` (C222).
   */
  getExtensionOverview(extensionId: string): Promise<ExtensionOverview | undefined>;
  /** Newest-first authoritative organization feed derived by `/orgs/feed`, with joined member/project counts (C161). */
  getOrganizationFeed(options?: OrganizationFeedOptions): Promise<OrganizationFeed>;
  /**
   * Authoritative organization calendar from `/orgs/calendar`, a newest-first
   * page of active UTC days with a zero-filled adoption-activity breakdown
   * (C458). An invalid `limit` surfaces a normalized 422 `ApiError` on both
   * transports.
   */
  getOrganizationCalendar(options?: OrganizationCalendarOptions): Promise<OrganizationCalendar>;
  /** Authoritative organization/membership metrics derived by `/orgs/stats`, optionally org-scoped (C69). */
  getOrganizationStats(options?: OrganizationStatsOptions): Promise<OrganizationStats>;
  /**
   * Authoritative organization-domain dashboard snapshot from `/orgs/overview`:
   * stats-shared whole-scope totals/breakdowns plus a bounded deterministic
   * recent-organization page, optionally scoped by org (C541).
   */
  getOrganizationDomainOverview(
    options?: OrganizationDomainOverviewOptions,
  ): Promise<OrganizationDomainOverview>;
  /** Authoritative user/community metrics derived by `/users/stats`, optionally org-scoped (C337). */
  getUserStats(options?: UserStatsOptions): Promise<UserStats>;
  /** Newest-first authoritative account feed derived by `/users/feed`, optionally org-scoped/limited (C341). */
  getUserFeed(options?: UserFeedOptions): Promise<UserFeed>;
  /**
   * Authoritative user/community dashboard snapshot from `/users/overview`:
   * stats-shared whole-scope totals/breakdowns plus a bounded deterministic
   * recent-account page, optionally scoped by org (C550).
   */
  getUserDomainOverview(
    options?: UserDomainOverviewOptions,
  ): Promise<UserDomainOverview>;
  /**
   * Authoritative user/account calendar from `/users/calendar`, a newest-first
   * page of active UTC days with a zero-filled avatar-coverage breakdown
   * (C462). An invalid `org_id` or `limit` surfaces a normalized 422 `ApiError`
   * on both transports.
   */
  getUserCalendar(options?: UserCalendarOptions): Promise<UserCalendar>;
  /**
   * Authoritative single-organization snapshot (identity, whole-scope counts,
   * zero-filled role breakdown and recent members/projects) from
   * `/orgs/{id}/overview`; unknown organizations resolve to `undefined` (C226).
   */
  getOrganizationOverview(
    orgId: string,
    options?: OrganizationOverviewOptions,
  ): Promise<OrganizationOverview | undefined>;
  /**
   * Authoritative single-user profile snapshot (identity, memberships, whole-scope
   * counts and bounded recent projects/comments) from `/users/{id}/overview`;
   * unknown users resolve to `undefined` (C262).
   */
  getUserOverview(
    userId: string,
    options?: UserOverviewOptions,
  ): Promise<UserOverview | undefined>;
  /**
   * Authoritative single-membership snapshot (joined org/user identity, role and
   * whole-scope org-scoped counts plus bounded recent projects/comments) from
   * `/orgs/{org}/members/{user}/overview`; unknown org/user/membership resolve to
   * `undefined` (C266).
   */
  getMembershipOverview(
    orgId: string,
    userId: string,
    options?: MembershipOverviewOptions,
  ): Promise<MembershipOverview | undefined>;
  /** Newest-first authoritative membership feed derived by `/memberships/feed`, optionally org/role-scoped. */
  getMembershipFeed(options?: MembershipFeedOptions): Promise<MembershipFeed>;
  /** Authoritative membership metrics derived by `/memberships/stats`, optionally org/role-scoped (C361). */
  getMembershipStats(options?: MembershipStatsOptions): Promise<MembershipStats>;
  /**
   * Compact membership-domain dashboard snapshot (whole-scope membership totals,
   * zero-filled role/per-organization breakdowns, newest-membership recency and a
   * bounded newest-first recent-membership page) from `/memberships/overview`,
   * optionally org/role scoped (C564).
   */
  getMembershipDomainOverview(
    options?: MembershipDomainOverviewOptions,
  ): Promise<MembershipDomainOverview>;
  /**
   * Authoritative membership calendar from `/memberships/calendar`, a newest-first
   * page of active UTC days optionally scoped by org/role (C439). An
   * unknown-but-valid org yields a zero-filled calendar on both transports.
   */
  getMembershipCalendar(options?: MembershipCalendarOptions): Promise<MembershipCalendar>;
  /** Authoritative production-pipeline metrics derived by `/pipelines/stats`, optionally project-scoped (C73). */
  getPipelineStats(options?: PipelineStatsOptions): Promise<PipelineStats>;
  /**
   * Authoritative production-pipeline calendar from `/pipelines/calendar`, a
   * newest-first page of active UTC days optionally scoped by project/kind (C446).
   */
  getPipelineCalendar(options?: PipelineCalendarOptions): Promise<PipelineCalendar>;
  /** Newest-first authoritative production-pipeline feed derived by `/pipelines/feed`, optionally project/kind-scoped (C177). */
  getPipelineFeed(options?: PipelineFeedOptions): Promise<PipelineFeed>;
  /**
   * Authoritative pipeline-domain dashboard snapshot (whole-scope counts,
   * zero-filled breakdowns and a bounded newest-first recent-chain page) from
   * `/pipelines/overview`, optionally project-scoped (C466).
   */
  getPipelineOverview(options?: PipelineOverviewOptions): Promise<PipelineOverview>;
  /**
   * Authoritative single-chain snapshot (identity, whole-scope job/asset counts
   * and a bounded newest-first list of linked jobs/assets) from
   * `/pipelines/{id}/overview`; unknown chains resolve to `undefined` (C234).
   */
  getChainOverview(
    chainId: string,
    options?: ChainOverviewOptions,
  ): Promise<ChainOverview | undefined>;
  /** Authoritative asset-lineage metrics derived by `/lineage/stats`, optionally project-scoped (C77). */
  getLineageStats(options?: LineageStatsOptions): Promise<LineageStats>;
  /** Newest-first authoritative asset lineage feed derived by `/lineage/feed`, optionally project-scoped (C157). */
  getLineageFeed(options?: LineageFeedOptions): Promise<LineageFeed>;
  /**
   * Authoritative lineage-domain dashboard snapshot from `/lineage/overview`:
   * whole-scope stats-shared totals/breakdowns/recency plus a bounded newest-first
   * relationship page, optionally project-scoped (C525).
   */
  getLineageDomainOverview(
    options?: LineageDomainOverviewOptions,
  ): Promise<LineageDomainOverview>;
  /**
   * Authoritative lineage calendar from `/lineage/calendar`, a newest-first page of
   * active UTC days optionally scoped by project. An unknown project scope
   * surfaces a normalized 404 `ApiError` on both transports (C430).
   */
  getLineageCalendar(options?: LineageCalendarOptions): Promise<LineageCalendar>;
  /**
   * Authoritative single-relationship snapshot (both endpoints, source project
   * context, whole-source-asset activity and a bounded newest-first sibling
   * page) from `/lineage/{id}/overview`; unknown relationships resolve to
   * `undefined` (C258).
   */
  getLineageOverview(
    relationshipId: string,
    options?: LineageOverviewOptions,
  ): Promise<LineageOverview | undefined>;
  /** Authoritative collaboration metrics derived by `/collaboration/stats`, optionally project-scoped (C81). */
  getCollaborationStats(options?: CollaborationStatsOptions): Promise<CollaborationStats>;
  /** Newest-first authoritative collaboration feed derived by `/collaboration/feed`, optionally project/signal-scoped (C197). */
  getCollaborationFeed(options?: CollaborationFeedOptions): Promise<CollaborationFeed>;
  /**
   * Authoritative collaboration-domain dashboard snapshot from
   * `/collaboration/overview`: whole-scope stats-shared totals/breakdowns/recency
   * plus a bounded newest-first signal page, optionally project-scoped (C529).
   */
  getCollaborationDomainOverview(
    options?: CollaborationDomainOverviewOptions,
  ): Promise<CollaborationDomainOverview>;
  /**
   * Authoritative collaboration calendar from `/collaboration/calendar`, a newest-first
   * page of active UTC days optionally scoped by project/signal (C454).
   */
  getCollaborationCalendar(
    options?: CollaborationCalendarOptions,
  ): Promise<CollaborationCalendar>;
  /**
   * Authoritative single collaboration-signal snapshot (identity, joined project,
   * project-scoped counts and same-project siblings) from
   * `/collaboration/{signal_key}/overview`; a well-formed key with no live signal
   * resolves to `undefined` (C294).
   */
  getCollaborationOverview(
    signalKey: string,
    options?: CollaborationOverviewOptions,
  ): Promise<CollaborationOverview | undefined>;
  /** Authoritative orchestration metrics derived by `/orchestration/stats`, optionally project-scoped (C85). */
  getOrchestrationStats(options?: OrchestrationStatsOptions): Promise<OrchestrationStats>;
  /** Newest-first authoritative orchestration feed derived by `/orchestration/feed`, optionally project/kind-scoped (C181). */
  getOrchestrationFeed(options?: OrchestrationFeedOptions): Promise<OrchestrationFeed>;
  /**
   * Authoritative orchestration-domain dashboard snapshot (whole-scope counts,
   * zero-filled breakdowns and a bounded newest-first recent plan/run page) from
   * `/orchestration/overview`, optionally project/kind-scoped (C470).
   */
  getOrchestrationOverview(
    options?: OrchestrationOverviewOptions,
  ): Promise<OrchestrationOverview>;
  /**
   * Authoritative orchestration calendar from `/orchestration/calendar`, a
   * newest-first page of active UTC days optionally scoped by project/kind.
   * An unknown project scope surfaces a normalized 404 `ApiError` on both
   * transports (C434).
   */
  getOrchestrationCalendar(
    options?: OrchestrationCalendarOptions,
  ): Promise<OrchestrationCalendar>;
  /**
   * Authoritative single-plan snapshot (identity, project, whole-scope step/run/
   * job totals, zero-filled run-stage breakdown and bounded newest-first runs)
   * from `/orchestration/plans/{id}/overview`; unknown plans resolve to `undefined` (C238).
   */
  getPlanOverview(
    planId: string,
    options?: PlanOverviewOptions,
  ): Promise<PlanOverview | undefined>;
  /**
   * Authoritative single-run snapshot (identity, joined plan/project, whole-scope
   * job/step totals, zero-filled job-status breakdown and bounded newest-first
   * linked jobs) from `/orchestration/runs/{id}/overview`; unknown runs resolve to
   * `undefined` (C242).
   */
  getRunOverview(
    runId: string,
    options?: RunOverviewOptions,
  ): Promise<RunOverview | undefined>;
  listProjects(): Promise<readonly Project[]>;
  getProject(projectId: string): Promise<Project | undefined>;
  listAssets(): Promise<readonly Asset[]>;
  getAsset(assetId: string): Promise<Asset | undefined>;
  /** Persist an asset metadata patch through `PATCH /assets/{id}`. */
  updateAsset(assetId: string, body: AssetUpdate): Promise<Asset>;
  listRecentAssets(limit?: number): Promise<readonly Asset[]>;
  listAssetsByProject(projectId: string): Promise<readonly Asset[]>;
  listJobs(projectId?: string, status?: Job["status"]): Promise<readonly Job[]>;
  listJobsByProject(projectId: string): Promise<readonly Job[]>;
  getJob(jobId: string): Promise<Job | undefined>;
  /**
   * Chronological, severity-filtered, cursor-paginated console log derived from
   * a job's event stream (C117). Unknown jobs resolve to `undefined`, matching
   * the live 404-to-undefined detail-lookup mapping.
   */
  getJobLogs(jobId: string, options?: JobLogsOptions): Promise<JobLogFrame | undefined>;
  /**
   * Recoverable job-event stream with a resume cursor (live
   * `GET /jobs/{job_id}/events`). Unknown jobs resolve to `undefined`.
   */
  getJobEventFrame(jobId: string, options?: JobEventFrameOptions): Promise<JobEventFrame | undefined>;
  /**
   * Authoritative active (queued + running) dispatch queue in FIFO order with
   * whole-queue counters and a bounded, position-labelled page (C121).
   */
  getJobQueue(options?: JobQueueOptions): Promise<JobQueueView>;
  getProjectDetail(projectId: string): Promise<ProjectDetail | undefined>;
  /**
   * Authoritative single-asset snapshot (identity, published flag, cross-domain
   * counts and a bounded newest-version list) from `/assets/{id}/overview`;
   * unknown assets resolve to `undefined` (C205).
   */
  getAssetOverview(
    assetId: string,
    options?: AssetOverviewOptions,
  ): Promise<AssetOverview | undefined>;
  /**
   * Authoritative single asset-version snapshot (identity + storage, joined
   * project context, `is_latest` and whole-asset version counts with a bounded
   * sibling list) from `/assets/{id}/versions/{version}/overview`; an unknown
   * asset or version resolves to `undefined` (C250).
   */
  getVersionOverview(
    assetId: string,
    version: number,
    options?: VersionOverviewOptions,
  ): Promise<VersionOverview | undefined>;
  /**
   * Authoritative single-project snapshot (identity, cross-domain counts and a
   * bounded newest-first jobs/assets list) from `/projects/{id}/overview`;
   * unknown projects resolve to `undefined` (C201).
   */
  getProjectOverview(
    projectId: string,
    options?: ProjectOverviewOptions,
  ): Promise<ProjectOverview | undefined>;
  /**
   * Authoritative single-conversation snapshot (identity, zero-filled message
   * role/status counts, a last-message preview and a bounded newest-message
   * list) from `/conversations/{id}/overview`; unknown conversations resolve to
   * `undefined` (C209).
   */
  getConversationOverview(
    conversationId: string,
    options?: ConversationOverviewOptions,
  ): Promise<ConversationOverview | undefined>;
  /**
   * Authoritative single-message snapshot (identity, joined conversation/project,
   * 1-based position, whole-conversation role/status counts and a bounded
   * newest-first sibling page) from `/conversations/{id}/messages/{id}/overview`;
   * an unknown conversation or message resolves to `undefined` (C270).
   */
  getMessageOverview(
    conversationId: string,
    messageId: string,
    options?: MessageOverviewOptions,
  ): Promise<MessageOverview | undefined>;
  /** Newest-first authoritative message feed derived by `/messages/feed`, optionally conversation/project/role scoped (C329). */
  getMessageFeed(options?: MessageFeedOptions): Promise<MessageFeed>;
  /**
   * Authoritative message calendar from `/messages/calendar`, a newest-first page of
   * active UTC days optionally scoped by conversation/project/role. An unknown
   * conversation/project scope surfaces a normalized 404 `ApiError` on both
   * transports (C414).
   */
  getMessageCalendar(options?: MessageCalendarOptions): Promise<MessageCalendar>;
  /** Authoritative message metrics derived by `/messages/stats`, optionally conversation/project/role/status scoped (C333). */
  getMessageStats(options?: MessageStatsOptions): Promise<MessageStats>;
  /**
   * Compact message-domain dashboard snapshot (whole-scope message totals,
   * zero-filled role/status/per-conversation breakdowns, average content length,
   * newest-message recency and a bounded newest-first recent-message page) from
   * `/messages/overview`, optionally conversation/project/role scoped (C560).
   */
  getMessageDomainOverview(
    options?: MessageDomainOverviewOptions,
  ): Promise<MessageDomainOverview>;
  /**
   * Authoritative single-job snapshot (identity, event/retry counts and a
   * bounded newest-event list) from `/jobs/{id}/overview`; unknown jobs resolve
   * to `undefined` (C213).
   */
  getJobOverview(
    jobId: string,
    options?: JobOverviewOptions,
  ): Promise<JobOverview | undefined>;
  /**
   * Authoritative single-event snapshot (identity, joined job/project context,
   * whole-job zero-filled type counts and a bounded newest-first sibling page)
   * from `/jobs/{id}/events/{seq}/overview`; an unknown job or event resolves to
   * `undefined` (C274).
   */
  getEventOverview(
    jobId: string,
    seq: number,
    options?: EventOverviewOptions,
  ): Promise<EventOverview | undefined>;
  /** Newest-first authoritative audit feed; unknown projects resolve to undefined. */
  getProjectAudit(projectId: string, query?: AuditQuery): Promise<AuditTrail | undefined>;
  listProviders(): Promise<readonly Provider[]>;
  getProvider(providerId: string): Promise<Provider | undefined>;
  /**
   * Authoritative single-provider snapshot (identity, advertised operation ids
   * and catalog bindings) from `/providers/{id}/overview`; unknown providers
   * resolve to `undefined` (C217).
   */
  getProviderOverview(providerId: string): Promise<ProviderOverview | undefined>;
  listWorkflowTemplates(projectId?: string): Promise<readonly Asset[]>;
  /**
   * Authoritative engine export paths for every published asset in a project
   * from `/projects/{id}/exports`; an unknown project surfaces a normalized
   * 404 `ApiError` (C14 follow-up).
   */
  getProjectExports(projectId: string): Promise<readonly ExportRow[]>;
  /**
   * Authoritative engine export paths for a single asset from
   * `/assets/{id}/exports`; an unknown asset resolves to `undefined` (C14
   * follow-up).
   */
  getAssetExports(assetId: string): Promise<readonly ExportRow[] | undefined>;
  /** Static operation catalog (pipeline stages 1-9). */
  getOperations(): Promise<OperationCatalog>;
  /** Deterministic authoritative operation feed derived by `/operations/feed`, optionally filtered/limited (C189). */
  getOperationFeed(options?: OperationFeedOptions): Promise<OperationFeed>;
  /** Authoritative catalog metrics derived by `/operations/stats` (C65). */
  getOperationStats(): Promise<OperationStats>;
  /**
   * Authoritative operation-catalog dashboard snapshot from `/operations/overview`:
   * stats-shared whole-scope totals/breakdowns plus a bounded deterministic
   * operations page, optionally filtered by streaming/provider (C537).
   */
  getOperationDomainOverview(
    options?: OperationDomainOverviewOptions,
  ): Promise<OperationDomainOverview>;
  /**
   * Authoritative per-operation execution metrics from `/operations/{id}/stats`,
   * optionally project-scoped; an unknown operation surfaces a normalized 404
   * `ApiError` (C345).
   */
  getOperationExecutionStats(
    operationId: string,
    options?: OperationExecutionStatsOptions,
  ): Promise<OperationExecutionStats>;
  /**
   * Authoritative newest-first job feed for one catalog operation from
   * `/operations/{id}/jobs`; an unknown operation surfaces a normalized 404
   * `ApiError` (C349).
   */
  getOperationJobFeed(
    operationId: string,
    options?: OperationJobFeedOptions,
  ): Promise<OperationJobFeed>;
  /**
   * Authoritative single-operation snapshot (catalog identity, shape and
   * declared/actual provider bindings) from `/operations/{id}/overview`;
   * unknown operations resolve to `undefined` (C230).
   */
  getOperationOverview(operationId: string): Promise<OperationOverview | undefined>;
  /**
   * Authoritative single-capability snapshot (catalog binding, providers
   * advertising the operation and zero-filled health/location/version counts)
   * from `/capabilities/{id}/overview`; unknown capabilities resolve to
   * `undefined` (C298).
   */
  getCapabilityOverview(operationId: string): Promise<CapabilityOverview | undefined>;
  /** Authoritative capability-catalog metrics derived by `/capabilities/stats` (C310). */
  getCapabilityStats(): Promise<CapabilityStats>;
  /** Deterministic authoritative capability feed derived by `/capabilities/feed`, optionally filtered/limited (C315). */
  getCapabilityFeed(options?: CapabilityFeedOptions): Promise<CapabilityFeed>;
  /**
   * Authoritative capability-domain dashboard snapshot from `/capabilities/overview`:
   * stats-shared whole-scope totals/health/location breakdowns plus a bounded
   * deterministic capabilities page, optionally filtered by location/status (C545).
   */
  getCapabilityDomainOverview(
    options?: CapabilityDomainOverviewOptions,
  ): Promise<CapabilityDomainOverview>;
  /** Flattened provider capability rows, optionally filtered by operation id. */
  listCapabilities(operationId?: string): Promise<readonly CapabilityMatch[]>;
  listConversations(projectId: string): Promise<readonly Conversation[]>;
  getConversation(conversationId: string): Promise<Conversation | undefined>;
  listMessages(conversationId: string, limit?: number): Promise<readonly Message[]>;
  /** Persist a message through the conversations write API. */
  sendMessage(conversationId: string, body: MessageCreate): Promise<Message>;
  /** Open a resumable, transport-agnostic conversation event stream. */
  openConversationStream(conversationId: string, resumeFrom?: number): ConversationStream;
  /** Create a dev-local session; public endpoint, so no bearer token is required. */
  login(body: LoginRequest): Promise<SessionResponse>;
  /** Atomically consume a refresh token and rotate both session tokens (C726). */
  refreshSession(body: RefreshRequest): Promise<TokenPair>;
  /** Read the current session without minting replacement credentials (C726). */
  getSession(): Promise<SessionResponse>;
  /** Revoke the current access token and its paired refresh token (C726). */
  logout(): Promise<void>;
  getCurrentUser(): Promise<User>;
  listOrganizations(): Promise<readonly Organization[]>;
  getOrchestrationRun(runId: string): Promise<OrchestrationRun | undefined>;
  listPresence(projectId: string): Promise<readonly Presence[]>;
  listComments(projectId: string, assetId?: string): Promise<readonly Comment[]>;
  getStorageStats(projectId: string): Promise<StorageStats>;
  listExtensions(): Promise<readonly Extension[]>;
  getExtension(extensionId: string): Promise<Extension | undefined>;
  /** Ranked cross-domain (project/asset/conversation) matches (C22). */
  search(query: string, options?: SearchOptions): Promise<SearchResponse>;
  /**
   * Compact cross-domain autocomplete suggestions from `/search/suggest`,
   * ranked identically to `/search`; optionally kind-filtered and page-bounded (C353).
   */
  searchSuggest(query: string, options?: SearchSuggestOptions): Promise<SearchSuggestResponse>;
  /** Newest-first authoritative searchable-document feed derived by `/search/feed`, optionally project/kind-scoped (C302). */
  getSearchFeed(options?: SearchFeedOptions): Promise<SearchFeed>;
  /**
   * Authoritative search-document calendar from `/search/calendar`, a newest-first
   * page of active UTC days optionally scoped by project/kind (C450).
   */
  getSearchCalendar(options?: SearchCalendarOptions): Promise<SearchCalendar>;
  /**
   * Authoritative single searchable-document snapshot (identity, joined project,
   * whole-project/workspace counts and a bounded newest-sibling page) from
   * `/search/{kind}/{id}/overview`; an unknown document resolves to `undefined` (C306).
   */
  getSearchOverview(
    kind: SearchResultKind,
    id: string,
    options?: SearchOverviewOptions,
  ): Promise<SearchOverview | undefined>;
  /** Authoritative search-index metrics derived by `/search/stats`, optionally project-scoped (C93). */
  getSearchStats(options?: SearchStatsOptions): Promise<SearchStats>;
  /**
   * Compact search-domain dashboard snapshot (whole-scope searchable-document
   * total, zero-filled per-kind breakdown, newest-document recency and a bounded
   * newest-first recent-document page) from `/search/overview`, optionally
   * project-scoped (C555).
   */
  getSearchDomainOverview(
    options?: SearchDomainOverviewOptions,
  ): Promise<SearchDomainOverview>;
  /** Authoritative upload-ticket metrics derived by `/uploads/stats`, optionally project-scoped (C97). */
  getUploadStats(options?: UploadStatsOptions): Promise<UploadStats>;
  /** Newest-first authoritative upload-ticket feed derived by `/uploads/feed`, optionally project-scoped (C129). */
  getUploadFeed(options?: UploadFeedOptions): Promise<UploadFeed>;
  /**
   * Authoritative upload calendar from `/uploads/calendar`, a newest-first page
   * of active UTC days optionally scoped by project. An unknown `projectId`
   * scope surfaces a normalized 404 `ApiError` on both transports (C406).
   */
  getUploadCalendar(options?: UploadCalendarOptions): Promise<UploadCalendar>;
  /**
   * Authoritative upload-domain dashboard snapshot (whole-scope ticket/byte
   * totals, zero-filled pending/complete and per-project breakdowns, newest-ticket
   * recency and a bounded newest-first recent-ticket page) from
   * `/uploads/overview`, optionally project-scoped (C504).
   */
  getUploadDomainOverview(
    options?: UploadDomainOverviewOptions,
  ): Promise<UploadDomainOverview>;
  /**
   * Authoritative single-upload-ticket snapshot (identity, joined project, byte
   * accounting, derived byte signals and whole-project counts) from
   * `/uploads/{id}/overview`; unknown tickets resolve to `undefined` (C246).
   */
  getUploadOverview(uploadId: string): Promise<UploadOverview | undefined>;
  /**
   * Authoritative event-domain dashboard snapshot from `/events/overview`:
   * stats-shared whole-scope totals/breakdowns/recency plus a bounded newest-first
   * event page, optionally project-scoped (C534).
   */
  getEventDomainOverview(
    options?: EventDomainOverviewOptions,
  ): Promise<EventDomainOverview>;
  /** Authoritative job event stream metrics derived by `/events/stats`, optionally project-scoped (C101). */
  getEventStats(options?: EventStatsOptions): Promise<EventStats>;
  /** Newest-first authoritative job event feed derived by `/events/feed`, optionally project/type-scoped (C169). */
  getEventFeed(options?: EventFeedOptions): Promise<EventFeed>;
  /**
   * Authoritative event calendar from `/events/calendar`, a newest-first page of
   * active UTC days optionally scoped by project/type. An unknown project scope
   * surfaces a normalized 404 `ApiError` on both transports (C418).
   */
  getEventCalendar(options?: EventCalendarOptions): Promise<EventCalendar>;
  /** Authoritative job retry metrics derived by `/retries/stats`, optionally project-scoped (C105). */
  getRetryStats(options?: RetryStatsOptions): Promise<RetryStats>;
  /** Newest-first authoritative job retry feed derived by `/retries/feed`, optionally project-scoped (C193). */
  getRetryFeed(options?: RetryFeedOptions): Promise<RetryFeed>;
  /**
   * Authoritative retry calendar from `/retries/calendar`, a newest-first page of
   * active UTC days optionally scoped by project. An unknown project scope
   * surfaces a normalized 404 `ApiError` on both transports (C426).
   */
  getRetryCalendar(options?: RetryCalendarOptions): Promise<RetryCalendar>;
  /**
   * Authoritative retry-domain dashboard snapshot (whole-scope retry/job totals,
   * zero-filled by-status/per-project breakdowns, newest-retry recency and a
   * bounded newest-first recent-retry page) from `/retries/overview`, optionally
   * project-scoped (C552).
   */
  getRetryDomainOverview(
    options?: RetryDomainOverviewOptions,
  ): Promise<RetryDomainOverview>;
  /**
   * Authoritative single-retried-job snapshot (identity, joined project, whole-scope
   * retry counts and same-project siblings) from `/retries/{id}/overview`; unknown
   * jobs and jobs without accepted retries resolve to `undefined` (C286).
   */
  getRetryOverview(
    jobId: string,
    options?: RetryOverviewOptions,
  ): Promise<RetryOverview | undefined>;
  /** Authoritative asset version metrics derived by `/versions/stats`, optionally project-scoped (C109). */
  getVersionStats(options?: VersionStatsOptions): Promise<VersionStats>;
  /** Newest-first authoritative asset version feed derived by `/versions/feed`, optionally project-scoped (C153). */
  getVersionFeed(options?: VersionFeedOptions): Promise<VersionFeed>;
  /**
   * Authoritative version calendar from `/versions/calendar`, a newest-first page
   * of active UTC days optionally scoped by project. An unknown `projectId` scope
   * surfaces a normalized 404 `ApiError` on both transports (C394).
   */
  getVersionCalendar(options?: VersionCalendarOptions): Promise<VersionCalendar>;
  /**
   * Authoritative version-domain dashboard snapshot (whole-scope version/asset/
   * revision totals, by-version/per-project breakdowns, version recency and a
   * bounded newest-first recent-version page) from `/versions/overview`,
   * optionally project-scoped (C496).
   */
  getVersionDomainOverview(
    options?: VersionDomainOverviewOptions,
  ): Promise<VersionDomainOverview>;
  /** Authoritative publish-receipt metrics derived by `/publishes/stats`, optionally project-scoped (C113). */
  getPublishStats(options?: PublishStatsOptions): Promise<PublishStats>;
  /**
   * Authoritative publish-domain dashboard snapshot (whole-scope totals,
   * by-version/per-project breakdowns, publish recency and a bounded newest-first
   * recent-publication page) from `/publishes/overview`, optionally project-scoped
   * (C492).
   */
  getPublishDomainOverview(
    options?: PublishDomainOverviewOptions,
  ): Promise<PublishDomainOverview>;
  /** Newest-first authoritative publish feed derived by `/publishes`, optionally project-scoped (C125). */
  getPublishFeed(options?: PublishFeedOptions): Promise<PublishFeed>;
  /**
   * Authoritative publish calendar from `/publishes/calendar`, a newest-first page
   * of active UTC days optionally scoped by project. An unknown `projectId` scope
   * surfaces a normalized 404 `ApiError` on both transports (C398).
   */
  getPublishCalendar(options?: PublishCalendarOptions): Promise<PublishCalendar>;
  /**
   * Authoritative single-publication snapshot (receipt identity, joined project,
   * whole-scope publish counts and same-project siblings) from
   * `/publishes/{id}/overview`; unknown or unpublished assets resolve to
   * `undefined` (C278).
   */
  getPublishOverview(
    assetId: string,
    options?: PublishOverviewOptions,
  ): Promise<PublishOverview | undefined>;
  /** Most-used-first asset tag facets, optionally scoped/filtered (C33). */
  getTags(options?: TagOptions): Promise<TagIndex>;
  /**
   * Authoritative tag calendar from `/tags/calendar`, a newest-first page of
   * active UTC days optionally scoped by project. An unknown `projectId` scope
   * surfaces a normalized 404 `ApiError` on both transports (C573).
   */
  getTagCalendar(options?: TagCalendarOptions): Promise<TagCalendar>;
  /**
   * Authoritative tag-domain dashboard snapshot (whole-scope tag-index totals,
   * per-project breakdown, most-used tag/recency and a bounded newest-first
   * recent-tag page) from `/tags/overview`, optionally project-scoped (C509).
   */
  getTagDomainOverview(options?: TagDomainOverviewOptions): Promise<TagDomainOverview>;
  /** Newest-first authoritative tag feed derived by `/tags/feed`, optionally project-scoped (C325). */
  getTagFeed(options?: TagFeedOptions): Promise<TagFeed>;
  /**
   * Authoritative single-tag snapshot (identity, joined project scope,
   * whole-scope counts and a bounded newest-first tagged-asset page) from
   * `/tags/{tag}/overview`; unknown tags/projects resolve to `undefined` (C282).
   */
  getTagOverview(
    tag: string,
    options?: TagOverviewOptions,
  ): Promise<TagOverview | undefined>;
  /** Authoritative tag-index metrics derived by `/tags/stats`, optionally project-scoped. */
  getTagStats(options?: TagStatsOptions): Promise<TagStats>;
  /** Transitive downstream asset impact; unknown roots resolve to undefined (C34). */
  getAssetImpact(assetId: string, options?: ImpactOptions): Promise<AssetImpact | undefined>;
}

/** In-memory implementation of {@link ApiClient} backed by `lib/mock`. */
export const mockApiClient: ApiClient = {
  getHealth: mockApi.fetchHealth,
  getVersion: mockApi.fetchVersion,
  getHomeSummary: mockApi.fetchHomeSummary,
  getActivity: mockApi.fetchActivity,
  getActivityCalendar: mockApi.fetchActivityCalendar,
  getActivityDomainOverview: mockApi.fetchActivityDomainOverview,
  getTimeline: mockApi.fetchTimeline,
  getTimelineCalendar: mockApi.fetchTimelineCalendar,
  getTimelineStats: mockApi.fetchTimelineStats,
  getTimelineDomainOverview: mockApi.fetchTimelineDomainOverview,
  getTimelineOverview: mockApi.fetchTimelineOverview,
  getActivityStats: mockApi.fetchActivityStats,
  getActivityOverview: mockApi.fetchActivityOverview,
  getDashboard: mockApi.fetchDashboard,
  getWorkspaceHealth: mockApi.fetchWorkspaceHealth,
  getWorkspaceOverview: mockApi.fetchWorkspaceOverview,
  getWorkspaceProjectBoard: mockApi.fetchWorkspaceProjectBoard,
  getWorkspaceAssetBoard: mockApi.fetchWorkspaceAssetBoard,
  getWorkspaceJobBoard: mockApi.fetchWorkspaceJobBoard,
  getWorkspaceConversationBoard: mockApi.fetchWorkspaceConversationBoard,
  getWorkspaceCommentBoard: mockApi.fetchWorkspaceCommentBoard,
  getWorkspaceUploadBoard: mockApi.fetchWorkspaceUploadBoard,
  getWorkspacePublishBoard: mockApi.fetchWorkspacePublishBoard,
  getWorkspaceEvents: mockApi.fetchWorkspaceEvents,
  getWorkspaceVersions: mockApi.fetchWorkspaceVersions,
  getWorkspaceLineage: mockApi.fetchWorkspaceLineage,
  getWorkspaceActivity: mockApi.fetchWorkspaceActivity,
  getWorkspaceMessages: mockApi.fetchWorkspaceMessages,
  getWorkspaceRetries: mockApi.fetchWorkspaceRetries,
  getWorkspaceExtensions: mockApi.fetchWorkspaceExtensions,
  getWorkspaceProviders: mockApi.fetchWorkspaceProviders,
  getWorkspaceCapabilities: mockApi.fetchWorkspaceCapabilities,
  getWorkspaceTags: mockApi.fetchWorkspaceTags,
  getWorkspaceStats: mockApi.fetchWorkspaceStats,
  getWorkspaceDomains: mockApi.fetchWorkspaceDomains,
  getWorkspaceFeeds: mockApi.fetchWorkspaceFeeds,
  getWorkspacePeaks: mockApi.fetchWorkspacePeaks,
  getWorkspaceTrends: mockApi.fetchWorkspaceTrends,
  getWorkspaceStreaks: mockApi.fetchWorkspaceStreaks,
  getWorkspaceWeekdays: mockApi.fetchWorkspaceWeekdays,
  getWorkspaceUsers: mockApi.fetchWorkspaceUsers,
  getWorkspaceOrganizations: mockApi.fetchWorkspaceOrganizations,
  getWorkspaceOperations: mockApi.fetchWorkspaceOperations,
  getWorkspacePipelines: mockApi.fetchWorkspacePipelines,
  getWorkspaceMemberships: mockApi.fetchWorkspaceMemberships,
  getWorkspaceSearch: mockApi.fetchWorkspaceSearch,
  getWorkspaceCollaboration: mockApi.fetchWorkspaceCollaboration,
  getWorkspaceTimeline: mockApi.fetchWorkspaceTimeline,
  getWorkspaceOrchestration: mockApi.fetchWorkspaceOrchestration,
  getWorkspaceCalendar: mockApi.fetchWorkspaceCalendar,
  getJobStats: mockApi.fetchJobStats,
  getJobFeed: mockApi.fetchJobFeed,
  getJobDomainOverview: mockApi.fetchJobDomainOverview,
  getJobCalendar: mockApi.fetchJobCalendar,
  getAssetCalendar: mockApi.fetchAssetCalendar,
  getAssetStats: mockApi.fetchAssetStats,
  getAssetFeed: mockApi.fetchAssetFeed,
  getAssetDomainOverview: mockApi.fetchAssetDomainOverview,
  getConversationStats: mockApi.fetchConversationStats,
  getConversationDomainOverview: mockApi.fetchConversationDomainOverview,
  getConversationFeed: mockApi.fetchConversationFeed,
  getConversationCalendar: mockApi.fetchConversationCalendar,
  getCommentFeed: mockApi.fetchCommentFeed,
  getCommentCalendar: mockApi.fetchCommentCalendar,
  getCommentStats: mockApi.fetchCommentStats,
  getCommentDomainOverview: mockApi.fetchCommentDomainOverview,
  getCommentOverview: mockApi.fetchCommentOverview,
  getProjectStats: mockApi.fetchProjectStats,
  getProjectDomainOverview: mockApi.fetchProjectDomainOverview,
  getProjectCalendar: mockApi.fetchProjectCalendar,
  getProjectFeed: mockApi.fetchProjectFeed,
  getProviderStats: mockApi.fetchProviderStats,
  getProviderFeed: mockApi.fetchProviderFeed,
  getProviderDomainOverview: mockApi.fetchProviderDomainOverview,
  getExtensionStats: mockApi.fetchExtensionStats,
  getExtensionFeed: mockApi.fetchExtensionFeed,
  getExtensionDomainOverview: mockApi.fetchExtensionDomainOverview,
  getExtensionCalendar: mockApi.fetchExtensionCalendar,
  getExtensionOverview: mockApi.fetchExtensionOverview,
  getOrganizationFeed: mockApi.fetchOrganizationFeed,
  getOrganizationCalendar: mockApi.fetchOrganizationCalendar,
  getOrganizationStats: mockApi.fetchOrganizationStats,
  getOrganizationDomainOverview: mockApi.fetchOrganizationDomainOverview,
  getUserStats: mockApi.fetchUserStats,
  getUserFeed: mockApi.fetchUserFeed,
  getUserDomainOverview: mockApi.fetchUserDomainOverview,
  getUserCalendar: mockApi.fetchUserCalendar,
  getOrganizationOverview: mockApi.fetchOrganizationOverview,
  getUserOverview: mockApi.fetchUserOverview,
  getMembershipOverview: mockApi.fetchMembershipOverview,
  getMembershipFeed: mockApi.fetchMembershipFeed,
  getMembershipStats: mockApi.fetchMembershipStats,
  getMembershipDomainOverview: mockApi.fetchMembershipDomainOverview,
  getMembershipCalendar: mockApi.fetchMembershipCalendar,
  getPipelineStats: mockApi.fetchPipelineStats,
  getPipelineCalendar: mockApi.fetchPipelineCalendar,
  getPipelineFeed: mockApi.fetchPipelineFeed,
  getPipelineOverview: mockApi.fetchPipelineOverview,
  getChainOverview: mockApi.fetchChainOverview,
  getLineageStats: mockApi.fetchLineageStats,
  getLineageFeed: mockApi.fetchLineageFeed,
  getLineageDomainOverview: mockApi.fetchLineageDomainOverview,
  getLineageCalendar: mockApi.fetchLineageCalendar,
  getLineageOverview: mockApi.fetchLineageOverview,
  getCollaborationStats: mockApi.fetchCollaborationStats,
  getCollaborationFeed: mockApi.fetchCollaborationFeed,
  getCollaborationDomainOverview: mockApi.fetchCollaborationDomainOverview,
  getCollaborationCalendar: mockApi.fetchCollaborationCalendar,
  getCollaborationOverview: mockApi.fetchCollaborationOverview,
  getOrchestrationStats: mockApi.fetchOrchestrationStats,
  getOrchestrationFeed: mockApi.fetchOrchestrationFeed,
  getOrchestrationOverview: mockApi.fetchOrchestrationOverview,
  getOrchestrationCalendar: mockApi.fetchOrchestrationCalendar,
  getPlanOverview: mockApi.fetchPlanOverview,
  getRunOverview: mockApi.fetchRunOverview,
  listProjects: mockApi.fetchProjects,
  getProject: mockApi.fetchProject,
  listAssets: mockApi.fetchAssets,
  getAsset: mockApi.fetchAsset,
  updateAsset: mockApi.updateAsset,
  listRecentAssets: mockApi.fetchRecentAssets,
  listAssetsByProject: mockApi.fetchAssetsByProject,
  listJobs: mockApi.fetchJobs,
  listJobsByProject: mockApi.fetchJobsByProject,
  getJob: mockApi.fetchJob,
  getJobLogs: mockApi.fetchJobLogs,
  getJobEventFrame: mockApi.fetchJobEventFrame,
  getJobQueue: mockApi.fetchJobQueue,
  getProjectDetail: mockApi.fetchProjectDetail,
  getAssetOverview: mockApi.fetchAssetOverview,
  getProjectOverview: mockApi.fetchProjectOverview,
  getConversationOverview: mockApi.fetchConversationOverview,
  getMessageOverview: mockApi.fetchMessageOverview,
  getMessageFeed: mockApi.fetchMessageFeed,
  getMessageCalendar: mockApi.fetchMessageCalendar,
  getMessageStats: mockApi.fetchMessageStats,
  getMessageDomainOverview: mockApi.fetchMessageDomainOverview,
  getJobOverview: mockApi.fetchJobOverview,
  getEventOverview: mockApi.fetchEventOverview,
  getProjectAudit: mockApi.fetchProjectAudit,
  listProviders: mockApi.fetchProviders,
  getProvider: mockApi.fetchProvider,
  getProviderOverview: mockApi.fetchProviderOverview,
  listWorkflowTemplates: mockApi.fetchWorkflowTemplates,
  getProjectExports: mockApi.fetchProjectExports,
  getAssetExports: mockApi.fetchAssetExports,
  getOperations: mockApi.fetchOperations,
  getOperationFeed: mockApi.fetchOperationFeed,
  getOperationStats: mockApi.fetchOperationStats,
  getOperationDomainOverview: mockApi.fetchOperationDomainOverview,
  getOperationExecutionStats: mockApi.fetchOperationExecutionStats,
  getOperationJobFeed: mockApi.fetchOperationJobFeed,
  getOperationOverview: mockApi.fetchOperationOverview,
  getCapabilityOverview: mockApi.fetchCapabilityOverview,
  getCapabilityStats: mockApi.fetchCapabilityStats,
  getCapabilityFeed: mockApi.fetchCapabilityFeed,
  getCapabilityDomainOverview: mockApi.fetchCapabilityDomainOverview,
  listCapabilities: mockApi.fetchCapabilities,
  listConversations: mockApi.fetchConversations,
  getConversation: mockApi.fetchConversation,
  listMessages: mockApi.fetchMessages,
  sendMessage: mockApi.sendMessage,
  openConversationStream: mockApi.openConversationStream,
  login: mockApi.login,
  refreshSession: mockApi.refreshSession,
  getSession: mockApi.fetchSession,
  logout: mockApi.logout,
  getCurrentUser: mockApi.fetchCurrentUser,
  listOrganizations: mockApi.fetchOrganizations,
  getOrchestrationRun: mockApi.fetchOrchestrationRun,
  listPresence: mockApi.fetchPresence,
  listComments: mockApi.fetchComments,
  getStorageStats: mockApi.fetchStorageStats,
  listExtensions: mockApi.fetchExtensions,
  getExtension: mockApi.fetchExtension,
  search: mockApi.fetchSearch,
  searchSuggest: mockApi.fetchSearchSuggest,
  getSearchFeed: mockApi.fetchSearchFeed,
  getSearchCalendar: mockApi.fetchSearchCalendar,
  getSearchOverview: mockApi.fetchSearchOverview,
  getSearchStats: mockApi.fetchSearchStats,
  getSearchDomainOverview: mockApi.fetchSearchDomainOverview,
  getUploadStats: mockApi.fetchUploadStats,
  getUploadFeed: mockApi.fetchUploadFeed,
  getUploadCalendar: mockApi.fetchUploadCalendar,
  getUploadDomainOverview: mockApi.fetchUploadDomainOverview,
  getUploadOverview: mockApi.fetchUploadOverview,
  getEventDomainOverview: mockApi.fetchEventDomainOverview,
  getEventStats: mockApi.fetchEventStats,
  getEventFeed: mockApi.fetchEventFeed,
  getEventCalendar: mockApi.fetchEventCalendar,
  getRetryStats: mockApi.fetchRetryStats,
  getRetryFeed: mockApi.fetchRetryFeed,
  getRetryCalendar: mockApi.fetchRetryCalendar,
  getRetryDomainOverview: mockApi.fetchRetryDomainOverview,
  getRetryOverview: mockApi.fetchRetryOverview,
  getVersionStats: mockApi.fetchVersionStats,
  getVersionFeed: mockApi.fetchVersionFeed,
  getVersionCalendar: mockApi.fetchVersionCalendar,
  getVersionDomainOverview: mockApi.fetchVersionDomainOverview,
  getVersionOverview: mockApi.fetchVersionOverview,
  getPublishStats: mockApi.fetchPublishStats,
  getPublishDomainOverview: mockApi.fetchPublishDomainOverview,
  getPublishFeed: mockApi.fetchPublishFeed,
  getPublishCalendar: mockApi.fetchPublishCalendar,
  getPublishOverview: mockApi.fetchPublishOverview,
  getTags: mockApi.fetchTags,
  getTagCalendar: mockApi.fetchTagCalendar,
  getTagDomainOverview: mockApi.fetchTagDomainOverview,
  getTagFeed: mockApi.fetchTagFeed,
  getTagOverview: mockApi.fetchTagOverview,
  getTagStats: mockApi.fetchTagStats,
  getAssetImpact: mockApi.fetchAssetImpact,
};
