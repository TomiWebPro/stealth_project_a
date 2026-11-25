import type { ActivityOptions } from "./activity";
import type { ActivityCalendarOptions } from "./activityCalendar";
import type { ActivityDomainOverviewOptions } from "./activityDomainOverview";
import type { TimelineOptions } from "./timeline";
import type { TimelineCalendarOptions } from "./timelineCalendar";
import type { TimelineDomainOverviewOptions } from "./timelineDomainOverview";
import type { TimelineOverviewOptions } from "./timelineOverview";
import type { TimelineStatsOptions } from "./timelineStats";
import type { ActivityOverviewOptions } from "./activityOverview";
import type { CollaborationOverviewOptions } from "./collaborationOverview";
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
import type { ChainOverviewOptions } from "./chainOverview";
import type { CollaborationCalendarOptions } from "./collaborationCalendar";
import type { CollaborationDomainOverviewOptions } from "./collaborationDomainOverview";
import type { CollaborationFeedOptions } from "./collaborationFeed";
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
import type { LineageCalendarOptions } from "./lineageCalendar";
import type { LineageFeedOptions } from "./lineageFeed";
import type { LineageOverviewOptions } from "./lineageOverview";
import type { LineageStatsOptions } from "./lineageStats";
import type { OperationDomainOverviewOptions } from "./operationDomainOverview";
import type { OperationFeedOptions } from "./operationFeed";
import type { OperationJobFeedOptions } from "./operationJobFeed";
import type { OperationExecutionStatsOptions } from "./operationExecutionStats";
import type { OrganizationDomainOverviewOptions } from "./organizationDomainOverview";
import type { UserDomainOverviewOptions } from "./userDomainOverview";
import type { OrganizationCalendarOptions } from "./organizationCalendar";
import type { OrganizationFeedOptions } from "./organizationFeed";
import type { OrganizationOverviewOptions } from "./organizationOverview";
import type { MembershipOverviewOptions } from "./membershipOverview";
import type { MembershipFeedOptions } from "./membershipFeed";
import type { MembershipStatsOptions } from "./membershipStats";
import type { MembershipDomainOverviewOptions } from "./membershipDomainOverview";
import type { MembershipCalendarOptions } from "./membershipCalendar";
import type { MessageCalendarOptions } from "./messageCalendar";
import type { MessageFeedOptions } from "./messageFeed";
import type { MessageDomainOverviewOptions } from "./messageDomainOverview";
import type { MessageStatsOptions } from "./messageStats";
import type { MessageOverviewOptions } from "./messageOverview";
import type { UserOverviewOptions } from "./userOverview";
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
import type { TagOptions } from "./tags";
import type { TagCalendarOptions } from "./tagCalendar";
import type { TagDomainOverviewOptions } from "./tagDomainOverview";
import type { TagOverviewOptions } from "./tagOverview";
import type { TagStatsOptions } from "./tagStats";
import type { TagFeedOptions } from "./tagFeed";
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

/**
 * Centralised TanStack Query keys.
 *
 * Query keys are part of the module contract (used for caching and
 * invalidation), so they live in one place and are built by helpers rather
 * than inlined at call sites.
 */
export const queryKeys = {
  health: {
    probe: () => ["health", "probe"] as const,
  },
  version: {
    current: () => ["version", "current"] as const,
  },
  home: {
    summary: () => ["home", "summary"] as const,
  },
  activity: {
    feed: (options: ActivityOptions = {}) =>
      [
        "activity",
        "feed",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  activityCalendar: {
    calendar: (options: ActivityCalendarOptions = {}) =>
      [
        "activity-calendar",
        "calendar",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  activityDomainOverview: {
    overview: (options: ActivityDomainOverviewOptions = {}) =>
      [
        "activity-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  timeline: {
    feed: (options: TimelineOptions = {}) =>
      [
        "timeline",
        "feed",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  timelineCalendar: {
    calendar: (options: TimelineCalendarOptions = {}) =>
      [
        "timeline-calendar",
        "calendar",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  timelineStats: {
    summary: (options: TimelineStatsOptions = {}) =>
      ["timeline-stats", "summary", options.projectId ?? "all"] as const,
  },
  timelineDomainOverview: {
    overview: (options: TimelineDomainOverviewOptions = {}) =>
      [
        "timeline-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  timelineOverview: {
    detail: (entryKey: string, options: TimelineOverviewOptions = {}) =>
      ["timeline-overview", "detail", entryKey, options.recentLimit ?? "all"] as const,
  },
  activityStats: {
    summary: (options: ActivityStatsOptions = {}) =>
      ["activity-stats", "summary", options.projectId ?? "all"] as const,
  },
  activityOverview: {
    detail: (eventId: string, options: ActivityOverviewOptions = {}) =>
      ["activity-overview", "detail", eventId, options.recentLimit ?? "all"] as const,
  },
  dashboard: {
    summary: (options: DashboardOptions = {}) =>
      ["dashboard", "summary", options.recentLimit ?? "all"] as const,
  },
  workspaceHealth: {
    summary: (options: WorkspaceHealthOptions = {}) =>
      ["workspace-health", "summary", options.projectId ?? "all"] as const,
  },
  workspaceOverview: {
    summary: (options: WorkspaceOverviewOptions = {}) =>
      [
        "workspace-overview",
        "summary",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  workspaceProjects: {
    board: (options: WorkspaceProjectBoardOptions = {}) =>
      ["workspace-projects", "board", options.status ?? "all", options.limit ?? "all"] as const,
  },
  workspaceAssets: {
    board: (options: WorkspaceAssetBoardOptions = {}) =>
      [
        "workspace-assets",
        "board",
        options.type ?? "all",
        options.status ?? "all",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceJobs: {
    board: (options: WorkspaceJobBoardOptions = {}) =>
      [
        "workspace-jobs",
        "board",
        options.status ?? "all",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceConversations: {
    board: (options: WorkspaceConversationBoardOptions = {}) =>
      [
        "workspace-conversations",
        "board",
        options.role ?? "all",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceComments: {
    board: (options: WorkspaceCommentBoardOptions = {}) =>
      [
        "workspace-comments",
        "board",
        options.reference ?? "all",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceUploads: {
    board: (options: WorkspaceUploadBoardOptions = {}) =>
      [
        "workspace-uploads",
        "board",
        options.status ?? "all",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspacePublishes: {
    board: (options: WorkspacePublishBoardOptions = {}) =>
      [
        "workspace-publishes",
        "board",
        options.type ?? "all",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceEvents: {
    board: (options: WorkspaceEventBoardOptions = {}) =>
      [
        "workspace-events",
        "board",
        options.type ?? "all",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceVersions: {
    board: (options: WorkspaceVersionBoardOptions = {}) =>
      [
        "workspace-versions",
        "board",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceLineage: {
    board: (options: WorkspaceLineageBoardOptions = {}) =>
      [
        "workspace-lineage",
        "board",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceActivity: {
    board: (options: WorkspaceActivityBoardOptions = {}) =>
      [
        "workspace-activity",
        "board",
        options.kind ?? "all",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceMessages: {
    board: (options: WorkspaceMessagesBoardOptions = {}) =>
      [
        "workspace-messages",
        "board",
        options.role ?? "all",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceRetries: {
    board: (options: WorkspaceRetriesBoardOptions = {}) =>
      [
        "workspace-retries",
        "board",
        options.status ?? "all",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceExtensions: {
    board: (options: WorkspaceExtensionsBoardOptions = {}) =>
      [
        "workspace-extensions",
        "board",
        options.type ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceProviders: {
    board: (options: WorkspaceProvidersBoardOptions = {}) =>
      [
        "workspace-providers",
        "board",
        options.location ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceCapabilities: {
    board: (options: WorkspaceCapabilityBoardOptions = {}) =>
      [
        "workspace-capabilities",
        "board",
        options.location ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceTags: {
    board: (options: WorkspaceTagBoardOptions = {}) =>
      [
        "workspace-tags",
        "board",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceStats: {
    snapshot: (options: WorkspaceStatsOptions = {}) =>
      ["workspace-stats", "snapshot", options.domain ?? "all", options.projectId ?? "all"] as const,
  },
  workspaceDomains: {
    snapshot: (options: WorkspaceDomainsOptions = {}) =>
      ["workspace-domains", "snapshot", options.domain ?? "all", options.projectId ?? "all"] as const,
  },
  workspaceFeeds: {
    snapshot: (options: WorkspaceFeedsOptions = {}) =>
      ["workspace-feeds", "snapshot", options.domain ?? "all", options.projectId ?? "all"] as const,
  },
  workspacePeaks: {
    snapshot: (options: WorkspacePeaksOptions = {}) =>
      ["workspace-peaks", "snapshot", options.domain ?? "all", options.projectId ?? "all"] as const,
  },
  workspaceTrends: {
    snapshot: (options: WorkspaceTrendsOptions = {}) =>
      [
        "workspace-trends",
        "snapshot",
        options.domain ?? "all",
        options.projectId ?? "all",
        options.window ?? "all",
      ] as const,
  },
  workspaceStreaks: {
    snapshot: (options: WorkspaceStreaksOptions = {}) =>
      [
        "workspace-streaks",
        "snapshot",
        options.domain ?? "all",
        options.projectId ?? "all",
        options.window ?? "all",
      ] as const,
  },
  workspaceWeekdays: {
    snapshot: (options: WorkspaceWeekdaysOptions = {}) =>
      [
        "workspace-weekdays",
        "snapshot",
        options.domain ?? "all",
        options.projectId ?? "all",
        options.window ?? "all",
      ] as const,
  },
  workspaceUsers: {
    board: (options: WorkspaceUsersBoardOptions = {}) =>
      [
        "workspace-users",
        "board",
        options.orgId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceOrganizations: {
    board: (options: WorkspaceOrganizationsBoardOptions = {}) =>
      [
        "workspace-organizations",
        "board",
        options.orgId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceOperations: {
    board: (options: WorkspaceOperationsBoardOptions = {}) =>
      [
        "workspace-operations",
        "board",
        options.streaming ?? "all",
        options.providerId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspacePipelines: {
    board: (options: WorkspacePipelinesBoardOptions = {}) =>
      [
        "workspace-pipelines",
        "board",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceMemberships: {
    board: (options: WorkspaceMembershipsBoardOptions = {}) =>
      [
        "workspace-memberships",
        "board",
        options.orgId ?? "all",
        options.role ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceSearch: {
    board: (options: WorkspaceSearchBoardOptions = {}) =>
      [
        "workspace-search",
        "board",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceCollaboration: {
    board: (options: WorkspaceCollaborationBoardOptions = {}) =>
      [
        "workspace-collaboration",
        "board",
        options.projectId ?? "all",
        options.signal ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceTimeline: {
    board: (options: WorkspaceTimelineBoardOptions = {}) =>
      [
        "workspace-timeline",
        "board",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceOrchestration: {
    board: (options: WorkspaceOrchestrationBoardOptions = {}) =>
      [
        "workspace-orchestration",
        "board",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  workspaceCalendar: {
    calendar: (options: WorkspaceCalendarOptions = {}) =>
      [
        "workspace-calendar",
        "calendar",
        options.domain ?? "all",
        options.projectId ?? "all",
        options.days ?? "all",
      ] as const,
  },
  jobStats: {
    summary: (options: JobStatsOptions = {}) =>
      ["job-stats", "summary", options.projectId ?? "all"] as const,
  },
  jobFeed: {
    feed: (options: JobFeedOptions = {}) =>
      [
        "job-feed",
        "feed",
        options.projectId ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  jobDomainOverview: {
    overview: (options: JobDomainOverviewOptions = {}) =>
      [
        "job-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  jobCalendar: {
    calendar: (options: JobCalendarOptions = {}) =>
      [
        "job-calendar",
        "calendar",
        options.projectId ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  jobOverview: {
    detail: (jobId: string, options: JobOverviewOptions = {}) =>
      ["job-overview", "detail", jobId, options.recentLimit ?? "all"] as const,
  },
  assetOverview: {
    detail: (assetId: string, options: AssetOverviewOptions = {}) =>
      ["asset-overview", "detail", assetId, options.recentLimit ?? "all"] as const,
  },
  versionOverview: {
    detail: (assetId: string, version: number, options: VersionOverviewOptions = {}) =>
      ["version-overview", "detail", assetId, version, options.recentLimit ?? "all"] as const,
  },
  assetStats: {
    summary: (options: AssetStatsOptions = {}) =>
      ["asset-stats", "summary", options.projectId ?? "all"] as const,
  },
  assetFeed: {
    feed: (options: AssetFeedOptions = {}) =>
      ["asset-feed", "feed", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  assetDomainOverview: {
    overview: (options: AssetDomainOverviewOptions = {}) =>
      [
        "asset-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  assetCalendar: {
    calendar: (options: AssetCalendarOptions = {}) =>
      [
        "asset-calendar",
        "calendar",
        options.projectId ?? "all",
        options.type ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  conversationStats: {
    summary: (options: ConversationStatsOptions = {}) =>
      ["conversation-stats", "summary", options.projectId ?? "all"] as const,
  },
  conversationDomainOverview: {
    overview: (options: ConversationDomainOverviewOptions = {}) =>
      [
        "conversation-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  conversationFeed: {
    feed: (options: ConversationFeedOptions = {}) =>
      ["conversation-feed", "feed", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  conversationCalendar: {
    calendar: (options: ConversationCalendarOptions = {}) =>
      [
        "conversation-calendar",
        "calendar",
        options.projectId ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  messageCalendar: {
    calendar: (options: MessageCalendarOptions = {}) =>
      [
        "message-calendar",
        "calendar",
        options.conversationId ?? "all",
        options.projectId ?? "all",
        options.role ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  messageFeed: {
    feed: (options: MessageFeedOptions = {}) =>
      [
        "message-feed",
        "feed",
        options.conversationId ?? "all",
        options.projectId ?? "all",
        options.role ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  messageStats: {
    summary: (options: MessageStatsOptions = {}) =>
      [
        "message-stats",
        "summary",
        options.conversationId ?? "all",
        options.projectId ?? "all",
        options.role ?? "all",
        options.status ?? "all",
      ] as const,
  },
  messageDomainOverview: {
    overview: (options: MessageDomainOverviewOptions = {}) =>
      [
        "message-domain-overview",
        "overview",
        options.conversationId ?? "all",
        options.projectId ?? "all",
        options.role ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  conversationOverview: {
    detail: (conversationId: string, options: ConversationOverviewOptions = {}) =>
      ["conversation-overview", "detail", conversationId, options.recentLimit ?? "all"] as const,
  },
  messageOverview: {
    detail: (conversationId: string, messageId: string, options: MessageOverviewOptions = {}) =>
      [
        "message-overview",
        "detail",
        conversationId,
        messageId,
        options.recentLimit ?? "all",
      ] as const,
  },
  commentFeed: {
    feed: (options: CommentFeedOptions = {}) =>
      ["comment-feed", "feed", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  commentCalendar: {
    calendar: (options: CommentCalendarOptions = {}) =>
      ["comment-calendar", "calendar", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  commentStats: {
    summary: (options: CommentStatsOptions = {}) =>
      ["comment-stats", "summary", options.projectId ?? "all"] as const,
  },
  commentDomainOverview: {
    overview: (options: CommentDomainOverviewOptions = {}) =>
      [
        "comment-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  commentOverview: {
    detail: (commentId: string, options: CommentOverviewOptions = {}) =>
      ["comment-overview", "detail", commentId, options.recentLimit ?? "all"] as const,
  },
  projectStats: {
    summary: (options: ProjectStatsOptions = {}) =>
      ["project-stats", "summary", options.orgId ?? "all"] as const,
  },
  projectDomainOverview: {
    overview: (options: ProjectDomainOverviewOptions = {}) =>
      [
        "project-domain-overview",
        "overview",
        options.orgId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  projectCalendar: {
    calendar: (options: ProjectCalendarOptions = {}) =>
      [
        "project-calendar",
        "calendar",
        options.orgId ?? "all",
        options.lifecycle ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  projectFeed: {
    feed: (options: ProjectFeedOptions = {}) =>
      [
        "project-feed",
        "feed",
        options.orgId ?? "all",
        options.lifecycle ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  projectOverview: {
    detail: (projectId: string, options: ProjectOverviewOptions = {}) =>
      ["project-overview", "detail", projectId, options.recentLimit ?? "all"] as const,
  },
  providerOverview: {
    detail: (providerId: string) => ["provider-overview", "detail", providerId] as const,
  },
  capabilityOverview: {
    detail: (operationId: string) => ["capability-overview", "detail", operationId] as const,
  },
  capabilityStats: {
    summary: () => ["capability-stats", "summary"] as const,
  },
  capabilityFeed: {
    feed: (options: CapabilityFeedOptions = {}) =>
      [
        "capability-feed",
        "feed",
        options.location ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  capabilityDomainOverview: {
    overview: (options: CapabilityDomainOverviewOptions = {}) =>
      [
        "capability-domain-overview",
        "overview",
        options.location ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  providerStats: {
    summary: (options: ProviderStatsOptions = {}) =>
      [
        "provider-stats",
        "summary",
        options.location ?? "all",
        options.status ?? "all",
      ] as const,
  },
  providerFeed: {
    feed: (options: ProviderFeedOptions = {}) =>
      [
        "provider-feed",
        "feed",
        options.location ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  providerDomainOverview: {
    overview: (options: ProviderDomainOverviewOptions = {}) =>
      [
        "provider-domain-overview",
        "overview",
        options.location ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  extensionDomainOverview: {
    overview: (options: ExtensionDomainOverviewOptions = {}) =>
      [
        "extension-domain-overview",
        "overview",
        options.type ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  extensionStats: {
    summary: (options: ExtensionStatsOptions = {}) =>
      ["extension-stats", "summary", options.type ?? "all", options.status ?? "all"] as const,
  },
  extensionFeed: {
    feed: (options: ExtensionFeedOptions = {}) =>
      [
        "extension-feed",
        "feed",
        options.type ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  extensionCalendar: {
    calendar: (options: ExtensionCalendarOptions = {}) =>
      [
        "extension-calendar",
        "calendar",
        options.type ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  extensionOverview: {
    detail: (extensionId: string) => ["extension-overview", "detail", extensionId] as const,
  },
  organizationFeed: {
    feed: (options: OrganizationFeedOptions = {}) =>
      ["organization-feed", "feed", options.limit ?? "all"] as const,
  },
  organizationCalendar: {
    days: (options: OrganizationCalendarOptions = {}) =>
      ["organization-calendar", "days", options.limit ?? "all"] as const,
  },
  organizationStats: {
    summary: (options: OrganizationStatsOptions = {}) =>
      ["organization-stats", "summary", options.orgId ?? "all"] as const,
  },
  organizationDomainOverview: {
    overview: (options: OrganizationDomainOverviewOptions = {}) =>
      [
        "organization-domain-overview",
        "overview",
        options.orgId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  userStats: {
    summary: (options: UserStatsOptions = {}) =>
      ["user-stats", "summary", options.orgId ?? "all"] as const,
  },
  userFeed: {
    feed: (options: UserFeedOptions = {}) =>
      ["user-feed", "feed", options.orgId ?? "all", options.limit ?? "all"] as const,
  },
  userDomainOverview: {
    overview: (options: UserDomainOverviewOptions = {}) =>
      ["user-domain-overview", "overview", options.orgId ?? "all", options.recentLimit ?? "all"] as const,
  },
  userCalendar: {
    days: (options: UserCalendarOptions = {}) =>
      ["user-calendar", "days", options.orgId ?? "all", options.limit ?? "all"] as const,
  },
  organizationOverview: {
    detail: (orgId: string, options: OrganizationOverviewOptions = {}) =>
      ["organization-overview", "detail", orgId, options.recentLimit ?? "all"] as const,
  },
  userOverview: {
    detail: (userId: string, options: UserOverviewOptions = {}) =>
      ["user-overview", "detail", userId, options.recentLimit ?? "all"] as const,
  },
  membershipOverview: {
    detail: (orgId: string, userId: string, options: MembershipOverviewOptions = {}) =>
      ["membership-overview", "detail", orgId, userId, options.recentLimit ?? "all"] as const,
  },
  membershipFeed: {
    feed: (options: MembershipFeedOptions = {}) =>
      [
        "membership-feed",
        "feed",
        options.orgId ?? "all",
        options.role ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  membershipStats: {
    summary: (options: MembershipStatsOptions = {}) =>
      ["membership-stats", "summary", options.orgId ?? "all", options.role ?? "all"] as const,
  },
  membershipDomainOverview: {
    overview: (options: MembershipDomainOverviewOptions = {}) =>
      [
        "membership-domain-overview",
        "overview",
        options.orgId ?? "all",
        options.role ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  membershipCalendar: {
    calendar: (options: MembershipCalendarOptions = {}) =>
      [
        "membership-calendar",
        "calendar",
        options.orgId ?? "all",
        options.role ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  pipelineStats: {
    summary: (options: PipelineStatsOptions = {}) =>
      ["pipeline-stats", "summary", options.projectId ?? "all"] as const,
  },
  pipelineCalendar: {
    calendar: (options: PipelineCalendarOptions = {}) =>
      [
        "pipeline-calendar",
        "calendar",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  pipelineFeed: {
    feed: (options: PipelineFeedOptions = {}) =>
      [
        "pipeline-feed",
        "feed",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  pipelineOverview: {
    overview: (options: PipelineOverviewOptions = {}) =>
      [
        "pipeline-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  chainOverview: {
    detail: (chainId: string, options: ChainOverviewOptions = {}) =>
      ["chain-overview", "detail", chainId, options.recentLimit ?? "all"] as const,
  },
  lineageStats: {
    summary: (options: LineageStatsOptions = {}) =>
      ["lineage-stats", "summary", options.projectId ?? "all"] as const,
  },
  lineageFeed: {
    feed: (options: LineageFeedOptions = {}) =>
      ["lineage-feed", "feed", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  lineageDomainOverview: {
    overview: (options: LineageDomainOverviewOptions = {}) =>
      [
        "lineage-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  lineageCalendar: {
    calendar: (options: LineageCalendarOptions = {}) =>
      ["lineage-calendar", "calendar", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  lineageOverview: {
    detail: (relationshipId: string, options: LineageOverviewOptions = {}) =>
      ["lineage-overview", "detail", relationshipId, options.recentLimit ?? "all"] as const,
  },
  collaborationStats: {
    summary: (options: CollaborationStatsOptions = {}) =>
      ["collaboration-stats", "summary", options.projectId ?? "all"] as const,
  },
  collaborationDomainOverview: {
    overview: (options: CollaborationDomainOverviewOptions = {}) =>
      [
        "collaboration-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  collaborationFeed: {
    feed: (options: CollaborationFeedOptions = {}) =>
      [
        "collaboration-feed",
        "feed",
        options.projectId ?? "all",
        options.signal ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  collaborationCalendar: {
    days: (options: CollaborationCalendarOptions = {}) =>
      [
        "collaboration-calendar",
        "days",
        options.projectId ?? "all",
        options.signal ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  collaborationOverview: {
    detail: (signalKey: string, options: CollaborationOverviewOptions = {}) =>
      ["collaboration-overview", "detail", signalKey, options.recentLimit ?? "all"] as const,
  },
  orchestrationStats: {
    summary: (options: OrchestrationStatsOptions = {}) =>
      ["orchestration-stats", "summary", options.projectId ?? "all"] as const,
  },
  orchestrationFeed: {
    feed: (options: OrchestrationFeedOptions = {}) =>
      [
        "orchestration-feed",
        "feed",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  orchestrationOverview: {
    overview: (options: OrchestrationOverviewOptions = {}) =>
      [
        "orchestration-overview",
        "overview",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  orchestrationCalendar: {
    calendar: (options: OrchestrationCalendarOptions = {}) =>
      [
        "orchestration-calendar",
        "calendar",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  planOverview: {
    detail: (planId: string, options: PlanOverviewOptions = {}) =>
      ["plan-overview", "detail", planId, options.recentLimit ?? "all"] as const,
  },
  runOverview: {
    detail: (runId: string, options: RunOverviewOptions = {}) =>
      ["run-overview", "detail", runId, options.recentLimit ?? "all"] as const,
  },
  projects: {
    all: () => ["projects"] as const,
    byId: (id: string) => ["projects", "by-id", id] as const,
    detail: (id: string) => ["projects", "detail", id] as const,
  },
  assets: {
    all: () => ["assets"] as const,
    byId: (id: string) => ["assets", "by-id", id] as const,
    recent: (limit: number) => ["assets", "recent", limit] as const,
    byProject: (projectId: string) => ["assets", "by-project", projectId] as const,
    workflowTemplates: (projectId?: string) =>
      ["assets", "workflow-templates", projectId ?? "all"] as const,
  },
  /** Cache roots refreshed after an asset write; TanStack matches by prefix. */
  assetWriteRoots: () =>
    [["assets"], ["home"], ["projects"]] as const,
  jobs: {
    all: () => ["jobs"] as const,
    byId: (id: string) => ["jobs", "by-id", id] as const,
    byProject: (projectId: string) => ["jobs", "by-project", projectId] as const,
    list: (params: { projectId?: string; status?: string } = {}) =>
      ["jobs", "list", params] as const,
  },
  jobLogs: {
    frame: (jobId: string, options: JobLogsOptions = {}) =>
      [
        "job-logs",
        "frame",
        jobId,
        options.level ?? "all",
        options.sinceSeq ?? 0,
        options.limit ?? 50,
      ] as const,
  },
  jobEventFrame: {
    stream: (jobId: string, options: JobEventFrameOptions = {}) =>
      ["job-event-frame", "stream", jobId, options.since ?? 0] as const,
  },
  jobQueue: {
    view: (options: JobQueueOptions = {}) =>
      ["job-queue", "view", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  providers: {
    all: () => ["providers"] as const,
    byId: (id: string) => ["providers", "by-id", id] as const,
  },
  operations: {
    catalog: () => ["operations", "catalog"] as const,
  },
  operationFeed: {
    feed: (options: OperationFeedOptions = {}) =>
      [
        "operation-feed",
        "feed",
        options.streaming ?? "all",
        options.provider_id ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  operationStats: {
    summary: () => ["operation-stats", "summary"] as const,
  },
  operationDomainOverview: {
    overview: (options: OperationDomainOverviewOptions = {}) =>
      [
        "operation-domain-overview",
        "overview",
        options.streaming ?? "all",
        options.provider_id ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  operationExecutionStats: {
    detail: (operationId: string, options: OperationExecutionStatsOptions = {}) =>
      ["operation-execution-stats", "detail", operationId, options.projectId ?? "all"] as const,
  },
  operationJobFeed: {
    feed: (operationId: string, options: OperationJobFeedOptions = {}) =>
      [
        "operation-job-feed",
        "feed",
        operationId,
        options.projectId ?? "all",
        options.status ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  operationOverview: {
    detail: (operationId: string) => ["operation-overview", "detail", operationId] as const,
  },
  capabilities: {
    list: (operationId?: string) =>
      ["capabilities", "list", operationId ?? "all"] as const,
  },
  conversations: {
    byProject: (projectId: string) => ["conversations", "by-project", projectId] as const,
    byId: (id: string) => ["conversations", "by-id", id] as const,
  },
  messages: {
    all: () => ["messages"] as const,
    byConversation: (conversationId: string, limit?: number) =>
      ["messages", "by-conversation", conversationId, limit ?? "all"] as const,
  },
  auth: {
    all: () => ["auth"] as const,
    me: () => ["auth", "me"] as const,
    organizations: () => ["auth", "organizations"] as const,
    session: () => ["auth", "session"] as const,
  },
  orchestration: {
    run: (runId: string) => ["orchestration", "run", runId] as const,
  },
  collaboration: {
    presence: (projectId: string) => ["collaboration", "presence", projectId] as const,
    comments: (projectId: string, assetId?: string) =>
      ["collaboration", "comments", projectId, assetId ?? "all"] as const,
  },
  storage: {
    stats: (projectId: string) => ["storage", "stats", projectId] as const,
  },
  audit: {
    trail: (projectId: string, query: AuditQuery = {}) =>
      [
        "audit",
        "trail",
        projectId,
        query.kind ?? "all",
        query.since ?? "all",
        query.until ?? "all",
        query.limit ?? "all",
      ] as const,
  },
  extensions: {
    all: () => ["extensions"] as const,
    byId: (extensionId: string) => ["extensions", "by-id", extensionId] as const,
  },
  search: {
    results: (query: string, options: SearchOptions = {}) =>
      ["search", "results", query, options.kind ?? "all", options.limit ?? "all"] as const,
  },
  searchFeed: {
    feed: (options: SearchFeedOptions = {}) =>
      [
        "search-feed",
        "feed",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  searchCalendar: {
    days: (options: SearchCalendarOptions = {}) =>
      [
        "search-calendar",
        "days",
        options.projectId ?? "all",
        options.kind ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  searchDomainOverview: {
    overview: (options: SearchDomainOverviewOptions = {}) =>
      [
        "search-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  searchOverview: {
    detail: (kind: string, id: string, options: SearchOverviewOptions = {}) =>
      ["search-overview", kind, id, options.recentLimit ?? "all"] as const,
  },
  searchStats: {
    summary: (options: SearchStatsOptions = {}) =>
      ["search-stats", "summary", options.projectId ?? "all"] as const,
  },
  searchSuggest: {
    suggestions: (query: string, options: SearchSuggestOptions = {}) =>
      ["search-suggest", "suggestions", query, options.kind ?? "all", options.limit ?? "all"] as const,
  },
  uploadStats: {
    summary: (options: UploadStatsOptions = {}) =>
      ["upload-stats", "summary", options.projectId ?? "all"] as const,
  },
  uploadFeed: {
    feed: (options: UploadFeedOptions = {}) =>
      ["upload-feed", "feed", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  uploadCalendar: {
    calendar: (options: UploadCalendarOptions = {}) =>
      ["upload-calendar", "calendar", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  uploadDomainOverview: {
    overview: (options: UploadDomainOverviewOptions = {}) =>
      [
        "upload-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  uploadOverview: {
    detail: (uploadId: string) => ["upload-overview", "detail", uploadId] as const,
  },
  eventDomainOverview: {
    overview: (options: EventDomainOverviewOptions = {}) =>
      [
        "event-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  eventStats: {
    summary: (options: EventStatsOptions = {}) =>
      ["event-stats", "summary", options.projectId ?? "all"] as const,
  },
  eventFeed: {
    feed: (options: EventFeedOptions = {}) =>
      [
        "event-feed",
        "feed",
        options.projectId ?? "all",
        options.type ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  eventCalendar: {
    calendar: (options: EventCalendarOptions = {}) =>
      [
        "event-calendar",
        "calendar",
        options.projectId ?? "all",
        options.type ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  eventOverview: {
    detail: (jobId: string, seq: number, options: EventOverviewOptions = {}) =>
      ["event-overview", "detail", jobId, seq, options.recentLimit ?? "all"] as const,
  },
  retryCalendar: {
    calendar: (options: RetryCalendarOptions = {}) =>
      ["retry-calendar", "calendar", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  retryStats: {
    summary: (options: RetryStatsOptions = {}) =>
      ["retry-stats", "summary", options.projectId ?? "all"] as const,
  },
  retryFeed: {
    feed: (options: RetryFeedOptions = {}) =>
      ["retry-feed", "feed", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  retryDomainOverview: {
    overview: (options: RetryDomainOverviewOptions = {}) =>
      [
        "retry-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  retryOverview: {
    detail: (jobId: string, options: RetryOverviewOptions = {}) =>
      ["retry-overview", "detail", jobId, options.recentLimit ?? "all"] as const,
  },
  versionStats: {
    summary: (options: VersionStatsOptions = {}) =>
      ["version-stats", "summary", options.projectId ?? "all"] as const,
  },
  versionFeed: {
    feed: (options: VersionFeedOptions = {}) =>
      ["version-feed", "feed", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  versionCalendar: {
    calendar: (options: VersionCalendarOptions = {}) =>
      ["version-calendar", "calendar", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  versionDomainOverview: {
    overview: (options: VersionDomainOverviewOptions = {}) =>
      [
        "version-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  publishStats: {
    summary: (options: PublishStatsOptions = {}) =>
      ["publish-stats", "summary", options.projectId ?? "all"] as const,
  },
  publishDomainOverview: {
    overview: (options: PublishDomainOverviewOptions = {}) =>
      [
        "publish-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  publishFeed: {
    feed: (options: PublishFeedOptions = {}) =>
      ["publish-feed", "feed", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  publishCalendar: {
    calendar: (options: PublishCalendarOptions = {}) =>
      ["publish-calendar", "calendar", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  publishOverview: {
    detail: (assetId: string, options: PublishOverviewOptions = {}) =>
      ["publish-overview", "detail", assetId, options.recentLimit ?? "all"] as const,
  },
  tags: {
    index: (options: TagOptions = {}) =>
      [
        "tags",
        "index",
        options.projectId ?? "all",
        options.prefix ?? "all",
        options.limit ?? "all",
      ] as const,
  },
  tagDomainOverview: {
    overview: (options: TagDomainOverviewOptions = {}) =>
      [
        "tag-domain-overview",
        "overview",
        options.projectId ?? "all",
        options.recentLimit ?? "all",
      ] as const,
  },
  tagOverview: {
    detail: (tag: string, options: TagOverviewOptions = {}) =>
      ["tag-overview", "detail", tag, options.projectId ?? "all", options.recentLimit ?? "all"] as const,
  },
  tagCalendar: {
    calendar: (options: TagCalendarOptions = {}) =>
      ["tag-calendar", "calendar", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  tagFeed: {
    feed: (options: TagFeedOptions = {}) =>
      ["tag-feed", "feed", options.projectId ?? "all", options.limit ?? "all"] as const,
  },
  tagStats: {
    summary: (options: TagStatsOptions = {}) =>
      ["tag-stats", "summary", options.projectId ?? "all"] as const,
  },
  impact: {
    asset: (assetId: string, options: ImpactOptions = {}) =>
      ["impact", "asset", assetId, options.maxDepth ?? "all"] as const,
  },
  projectExports: {
    list: (projectId: string) => ["project-exports", "list", projectId] as const,
  },
  assetExports: {
    list: (assetId: string) => ["asset-exports", "list", assetId] as const,
  },
} as const;
