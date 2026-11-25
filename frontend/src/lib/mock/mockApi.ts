import { ApiError } from "../../api/client";
import { deriveActivityFeed, validateActivityArgs } from "../activity";
import type { ActivityOptions } from "../activity";
import { deriveAssetCalendar, validateAssetCalendarArgs } from "../assetCalendar";
import type { AssetCalendarOptions } from "../assetCalendar";
import { deriveActivityCalendar, validateActivityCalendarArgs } from "../activityCalendar";
import type { ActivityCalendarOptions } from "../activityCalendar";
import { deriveTimeline, validateTimelineArgs } from "../timeline";
import type { TimelineOptions } from "../timeline";
import {
  deriveTimelineDomainOverview,
  validateTimelineDomainOverviewArgs,
} from "../timelineDomainOverview";
import type { TimelineDomainOverviewOptions } from "../timelineDomainOverview";
import { deriveTimelineCalendar, validateTimelineCalendarArgs } from "../timelineCalendar";
import type { TimelineCalendarOptions } from "../timelineCalendar";
import { deriveTimelineStats, validateTimelineStatsArgs } from "../timelineStats";
import type { TimelineStatsOptions } from "../timelineStats";
import { deriveTimelineOverview, validateTimelineOverviewArgs } from "../timelineOverview";
import type { TimelineOverviewOptions } from "../timelineOverview";
import {
  deriveActivityOverview,
  validateActivityOverviewArgs,
} from "../activityOverview";
import type { ActivityOverviewOptions } from "../activityOverview";
import { deriveActivityStats, validateActivityStatsArgs } from "../activityStats";
import type { ActivityStatsOptions } from "../activityStats";
import {
  deriveActivityDomainOverview,
  validateActivityDomainOverviewArgs,
} from "../activityDomainOverview";
import type { ActivityDomainOverviewOptions } from "../activityDomainOverview";
import {
  deriveAssetDomainOverview,
  validateAssetDomainOverviewArgs,
} from "../assetDomainOverview";
import type { AssetDomainOverviewOptions } from "../assetDomainOverview";
import { deriveAssetFeed, validateAssetFeedArgs } from "../assetFeed";
import type { AssetFeedOptions } from "../assetFeed";
import {
  deriveAssetOverview,
  validateAssetOverviewArgs,
} from "../assetOverview";
import type { AssetOverviewOptions } from "../assetOverview";
import { deriveAssetStats, validateAssetStatsArgs } from "../assetStats";
import type { AssetStatsOptions } from "../assetStats";
import { filterAuditTrail } from "../audit";
import type { AuditQuery } from "../audit";
import type { CapabilityMatch } from "../catalog";
import {
  deriveChainOverview,
  validateChainOverviewArgs,
} from "../chainOverview";
import type { ChainOverviewOptions } from "../chainOverview";
import {
  deriveCollaborationCalendar,
  validateCollaborationCalendarArgs,
} from "../collaborationCalendar";
import type { CollaborationCalendarOptions } from "../collaborationCalendar";
import {
  deriveCollaborationDomainOverview,
  validateCollaborationDomainOverviewArgs,
} from "../collaborationDomainOverview";
import type { CollaborationDomainOverviewOptions } from "../collaborationDomainOverview";
import {
  deriveCollaborationFeed,
  validateCollaborationFeedArgs,
} from "../collaborationFeed";
import type { CollaborationFeedOptions } from "../collaborationFeed";
import {
  deriveCollaborationOverview,
  validateCollaborationOverviewArgs,
} from "../collaborationOverview";
import type { CollaborationOverviewOptions } from "../collaborationOverview";
import {
  deriveCollaborationStats,
  validateCollaborationStatsArgs,
} from "../collaborationStats";
import type { CollaborationStatsOptions } from "../collaborationStats";
import { deriveCommentCalendar, validateCommentCalendarArgs } from "../commentCalendar";
import type { CommentCalendarOptions } from "../commentCalendar";
import {
  deriveCommentDomainOverview,
  validateCommentDomainOverviewArgs,
} from "../commentDomainOverview";
import type { CommentDomainOverviewOptions } from "../commentDomainOverview";
import { deriveCommentFeed, validateCommentFeedArgs } from "../commentFeed";
import type { CommentFeedOptions } from "../commentFeed";
import { deriveCommentStats, validateCommentStatsArgs } from "../commentStats";
import type { CommentStatsOptions } from "../commentStats";
import { deriveCommentOverview, validateCommentOverviewArgs } from "../commentOverview";
import type { CommentOverviewOptions } from "../commentOverview";
import {
  deriveConversationCalendar,
  validateConversationCalendarArgs,
} from "../conversationCalendar";
import type { ConversationCalendarOptions } from "../conversationCalendar";
import {
  deriveConversationDomainOverview,
  validateConversationDomainOverviewArgs,
} from "../conversationDomainOverview";
import type { ConversationDomainOverviewOptions } from "../conversationDomainOverview";
import {
  deriveConversationFeed,
  validateConversationFeedArgs,
} from "../conversationFeed";
import type { ConversationFeedOptions } from "../conversationFeed";
import {
  deriveConversationOverview,
  validateConversationOverviewArgs,
} from "../conversationOverview";
import type { ConversationOverviewOptions } from "../conversationOverview";
import {
  deriveMessageOverview,
  validateMessageOverviewArgs,
} from "../messageOverview";
import type { MessageOverviewOptions } from "../messageOverview";
import { deriveMessageCalendar, validateMessageCalendarArgs } from "../messageCalendar";
import type { MessageCalendarOptions } from "../messageCalendar";
import { deriveMessageFeed, validateMessageFeedArgs } from "../messageFeed";
import type { MessageFeedOptions } from "../messageFeed";
import {
  deriveMessageDomainOverview,
  validateMessageDomainOverviewArgs,
} from "../messageDomainOverview";
import type { MessageDomainOverviewOptions } from "../messageDomainOverview";
import { deriveMessageStats, validateMessageStatsArgs } from "../messageStats";
import type { MessageStatsOptions } from "../messageStats";
import {
  deriveConversationStats,
  validateConversationStatsArgs,
} from "../conversationStats";
import type { ConversationStatsOptions } from "../conversationStats";
import type { ConversationStream } from "../conversationStream";
import { deriveDashboardSummary, validateDashboardArgs } from "../dashboard";
import type { DashboardOptions } from "../dashboard";
import { env } from "../env";
import { deriveEventCalendar, validateEventCalendarArgs } from "../eventCalendar";
import type { EventCalendarOptions } from "../eventCalendar";
import {
  deriveEventDomainOverview,
  validateEventDomainOverviewArgs,
} from "../eventDomainOverview";
import type { EventDomainOverviewOptions } from "../eventDomainOverview";
import { deriveEventFeed, validateEventFeedArgs } from "../eventFeed";
import type { EventFeedOptions } from "../eventFeed";
import { deriveEventOverview, validateEventOverviewArgs } from "../eventOverview";
import type { EventOverviewOptions } from "../eventOverview";
import { deriveEventStats, validateEventStatsArgs } from "../eventStats";
import type { EventStatsOptions } from "../eventStats";
import {
  deriveExtensionCalendar,
  validateExtensionCalendarArgs,
} from "../extensionCalendar";
import type { ExtensionCalendar, ExtensionCalendarOptions } from "../extensionCalendar";
import {
  deriveExtensionDomainOverview,
  validateExtensionDomainOverviewArgs,
} from "../extensionDomainOverview";
import type { ExtensionDomainOverviewOptions } from "../extensionDomainOverview";
import { deriveExtensionFeed, extensionId, validateExtensionFeedArgs } from "../extensionFeed";
import type { ExtensionFeedOptions } from "../extensionFeed";
import { deriveExtensionOverview } from "../extensionOverview";
import {
  deriveExtensionStats,
  validateExtensionStatsArgs,
} from "../extensionStats";
import type { ExtensionStatsOptions } from "../extensionStats";
import {
  deriveAssetExports,
  deriveProjectExports,
  validateExportAssetArgs,
  validateExportProjectArgs,
} from "../exports";
import type { ExportRow } from "../exports";
import type { HomeSummary } from "../homeSummary";
import { deriveLineageCalendar, validateLineageCalendarArgs } from "../lineageCalendar";
import type { LineageCalendarOptions } from "../lineageCalendar";
import {
  deriveLineageDomainOverview,
  validateLineageDomainOverviewArgs,
} from "../lineageDomainOverview";
import type { LineageDomainOverviewOptions } from "../lineageDomainOverview";
import { deriveLineageFeed, validateLineageFeedArgs } from "../lineageFeed";
import type { LineageFeedOptions } from "../lineageFeed";
import {
  deriveLineageOverview,
  validateLineageOverviewArgs,
} from "../lineageOverview";
import type { LineageOverviewOptions } from "../lineageOverview";
import { deriveLineageStats, validateLineageStatsArgs } from "../lineageStats";
import type { LineageStatsOptions } from "../lineageStats";
import type { ImpactOptions } from "../impact";
import { deriveAssetImpact, validateImpactArgs } from "../impact";
import {
  deriveJobDomainOverview,
  validateJobDomainOverviewArgs,
} from "../jobDomainOverview";
import type { JobDomainOverviewOptions } from "../jobDomainOverview";
import { deriveJobFeed, validateJobFeedArgs } from "../jobFeed";
import type { JobFeedOptions } from "../jobFeed";
import { deriveJobCalendar, validateJobCalendarArgs } from "../jobCalendar";
import type { JobCalendarOptions } from "../jobCalendar";
import { deriveJobEventFrame, validateJobEventFrameArgs } from "../jobEventFrame";
import type { JobEventFrameOptions } from "../jobEventFrame";
import { deriveJobLogs, validateJobLogsArgs } from "../jobLogs";
import type { JobLogsOptions } from "../jobLogs";
import {
  deriveJobOverview,
  validateJobOverviewArgs,
} from "../jobOverview";
import type { JobOverviewOptions } from "../jobOverview";
import { deriveJobQueue, validateJobQueueArgs } from "../jobQueue";
import type { JobQueueOptions } from "../jobQueue";
import { deriveJobStats, validateJobStatsArgs } from "../jobStats";
import type { JobStatsOptions } from "../jobStats";
import {
  deriveOperationDomainOverview,
  validateOperationDomainOverviewArgs,
} from "../operationDomainOverview";
import type { OperationDomainOverviewOptions } from "../operationDomainOverview";
import { deriveOperationFeed, validateOperationFeedArgs } from "../operationFeed";
import type { OperationFeedOptions } from "../operationFeed";
import { deriveOperationJobFeed, validateOperationJobFeedArgs } from "../operationJobFeed";
import type { OperationJobFeedOptions } from "../operationJobFeed";
import {
  deriveOperationExecutionStats,
  validateOperationExecutionStatsArgs,
} from "../operationExecutionStats";
import type { OperationExecutionStatsOptions } from "../operationExecutionStats";
import { deriveOperationOverview } from "../operationOverview";
import { deriveOperationStats } from "../operationStats";
import {
  deriveOrganizationDomainOverview,
  validateOrganizationDomainOverviewArgs,
} from "../organizationDomainOverview";
import type { OrganizationDomainOverviewOptions } from "../organizationDomainOverview";
import { deriveOrganizationCalendar, validateOrganizationCalendarArgs } from "../organizationCalendar";
import type { OrganizationCalendarOptions } from "../organizationCalendar";
import { deriveOrganizationFeed, validateOrganizationFeedArgs } from "../organizationFeed";
import type { OrganizationFeedOptions } from "../organizationFeed";
import {
  deriveOrganizationOverview,
  validateOrganizationOverviewArgs,
} from "../organizationOverview";
import type { OrganizationOverviewOptions } from "../organizationOverview";
import {
  deriveMembershipOverview,
  validateMembershipOverviewArgs,
} from "../membershipOverview";
import type { MembershipOverviewOptions } from "../membershipOverview";
import { deriveMembershipFeed, validateMembershipFeedArgs } from "../membershipFeed";
import type { MembershipFeed, MembershipFeedOptions } from "../membershipFeed";
import { deriveMembershipStats, validateMembershipStatsArgs } from "../membershipStats";
import type { MembershipStats, MembershipStatsOptions } from "../membershipStats";
import {
  deriveMembershipDomainOverview,
  validateMembershipDomainOverviewArgs,
} from "../membershipDomainOverview";
import type { MembershipDomainOverviewOptions } from "../membershipDomainOverview";
import {
  deriveMembershipCalendar,
  validateMembershipCalendarArgs,
} from "../membershipCalendar";
import type { MembershipCalendar, MembershipCalendarOptions } from "../membershipCalendar";
import { deriveUserOverview, validateUserOverviewArgs } from "../userOverview";
import type { UserOverviewOptions } from "../userOverview";
import {
  deriveOrganizationStats,
  validateOrganizationStatsArgs,
} from "../organizationStats";
import type { OrganizationStatsOptions } from "../organizationStats";
import { deriveUserCalendar, validateUserCalendarArgs } from "../userCalendar";
import type { UserCalendarOptions } from "../userCalendar";
import { deriveUserFeed, validateUserFeedArgs } from "../userFeed";
import type { UserFeedOptions } from "../userFeed";
import { deriveUserStats, validateUserStatsArgs } from "../userStats";
import type { UserStatsOptions } from "../userStats";
import {
  deriveUserDomainOverview,
  validateUserDomainOverviewArgs,
} from "../userDomainOverview";
import type { UserDomainOverviewOptions } from "../userDomainOverview";
import {
  deriveOrchestrationFeed,
  validateOrchestrationFeedArgs,
} from "../orchestrationFeed";
import type { OrchestrationFeedOptions } from "../orchestrationFeed";
import {
  deriveOrchestrationCalendar,
  validateOrchestrationCalendarArgs,
} from "../orchestrationCalendar";
import type { OrchestrationCalendarOptions } from "../orchestrationCalendar";
import {
  deriveOrchestrationStats,
  validateOrchestrationStatsArgs,
} from "../orchestrationStats";
import type { OrchestrationStatsOptions } from "../orchestrationStats";
import {
  deriveOrchestrationOverview,
  validateOrchestrationOverviewArgs,
} from "../orchestrationOverview";
import type { OrchestrationOverviewOptions } from "../orchestrationOverview";
import { derivePlanOverview, validatePlanOverviewArgs } from "../planOverview";
import type { PlanOverviewOptions } from "../planOverview";
import { deriveRunOverview, validateRunOverviewArgs } from "../runOverview";
import type { RunOverviewOptions } from "../runOverview";
import { derivePipelineCalendar, validatePipelineCalendarArgs } from "../pipelineCalendar";
import type { PipelineCalendarOptions } from "../pipelineCalendar";
import { derivePipelineFeed, validatePipelineFeedArgs } from "../pipelineFeed";
import type { PipelineFeedOptions } from "../pipelineFeed";
import { derivePipelineOverview, validatePipelineOverviewArgs } from "../pipelineOverview";
import type { PipelineOverviewOptions } from "../pipelineOverview";
import {
  derivePipelineStats,
  validatePipelineStatsArgs,
} from "../pipelineStats";
import type { PipelineStatsOptions } from "../pipelineStats";
import type { ProjectDetail } from "../projectDetail";
import { deriveProjectCalendar, validateProjectCalendarArgs } from "../projectCalendar";
import type { ProjectCalendarOptions } from "../projectCalendar";
import {
  deriveProjectDomainOverview,
  validateProjectDomainOverviewArgs,
} from "../projectDomainOverview";
import type { ProjectDomainOverviewOptions } from "../projectDomainOverview";
import { deriveProjectFeed, validateProjectFeedArgs } from "../projectFeed";
import type { ProjectFeedOptions } from "../projectFeed";
import {
  deriveProjectOverview,
  validateProjectOverviewArgs,
} from "../projectOverview";
import type { ProjectOverviewOptions } from "../projectOverview";
import { deriveProjectStats, validateProjectStatsArgs } from "../projectStats";
import type { ProjectStatsOptions } from "../projectStats";
import { deriveProviderFeed, validateProviderFeedArgs } from "../providerFeed";
import type { ProviderFeedOptions } from "../providerFeed";
import { deriveProviderStats, validateProviderStatsArgs } from "../providerStats";
import type { ProviderStatsOptions } from "../providerStats";
import {
  deriveProviderDomainOverview,
  validateProviderDomainOverviewArgs,
} from "../providerDomainOverview";
import type { ProviderDomainOverviewOptions } from "../providerDomainOverview";
import { deriveProviderOverview } from "../providerOverview";
import { deriveCapabilityOverview, isKnownCapability } from "../capabilityOverview";
import { deriveCapabilityFeed, validateCapabilityFeedArgs } from "../capabilityFeed";
import type { CapabilityFeedOptions } from "../capabilityFeed";
import {
  deriveCapabilityDomainOverview,
  validateCapabilityDomainOverviewArgs,
} from "../capabilityDomainOverview";
import type { CapabilityDomainOverviewOptions } from "../capabilityDomainOverview";
import { deriveCapabilityStats } from "../capabilityStats";
import { derivePublishCalendar, validatePublishCalendarArgs } from "../publishCalendar";
import type { PublishCalendarOptions } from "../publishCalendar";
import {
  derivePublishDomainOverview,
  validatePublishDomainOverviewArgs,
} from "../publishDomainOverview";
import type { PublishDomainOverviewOptions } from "../publishDomainOverview";
import { derivePublishFeed, validatePublishFeedArgs } from "../publishFeed";
import type { PublishFeedOptions } from "../publishFeed";
import {
  derivePublishOverview,
  validatePublishOverviewArgs,
} from "../publishOverview";
import type { PublishOverviewOptions } from "../publishOverview";
import { derivePublishStats, validatePublishStatsArgs } from "../publishStats";
import type { PublishStatsOptions } from "../publishStats";
import { deriveRetryCalendar, validateRetryCalendarArgs } from "../retryCalendar";
import type { RetryCalendarOptions } from "../retryCalendar";
import {
  deriveRetryDomainOverview,
  validateRetryDomainOverviewArgs,
} from "../retryDomainOverview";
import type { RetryDomainOverviewOptions } from "../retryDomainOverview";
import { deriveRetryFeed, validateRetryFeedArgs } from "../retryFeed";
import type { RetryFeedOptions } from "../retryFeed";
import {
  deriveRetryOverview,
  validateRetryOverviewArgs,
} from "../retryOverview";
import type { RetryOverviewOptions } from "../retryOverview";
import { deriveRetryStats, validateRetryStatsArgs } from "../retryStats";
import type { RetryStatsOptions } from "../retryStats";
import { deriveSearchResponse, validateSearchArgs } from "../search";
import type { SearchOptions } from "../search";
import {
  deriveSearchSuggest,
  validateSearchSuggestArgs,
} from "../searchSuggest";
import type { SearchSuggestOptions } from "../searchSuggest";
import { deriveSearchCalendar, validateSearchCalendarArgs } from "../searchCalendar";
import type { SearchCalendarOptions } from "../searchCalendar";
import {
  deriveSearchDomainOverview,
  validateSearchDomainOverviewArgs,
} from "../searchDomainOverview";
import type { SearchDomainOverviewOptions } from "../searchDomainOverview";
import { deriveSearchFeed, validateSearchFeedArgs } from "../searchFeed";
import type { SearchFeedOptions } from "../searchFeed";
import { deriveSearchOverview, validateSearchOverviewArgs } from "../searchOverview";
import type { SearchOverviewOptions } from "../searchOverview";
import { deriveSearchStats, validateSearchStatsArgs } from "../searchStats";
import type { SearchStatsOptions } from "../searchStats";
import { deriveTagCalendar, validateTagCalendarArgs } from "../tagCalendar";
import type { TagCalendarOptions } from "../tagCalendar";
import {
  deriveTagDomainOverview,
  validateTagDomainOverviewArgs,
} from "../tagDomainOverview";
import type { TagDomainOverviewOptions } from "../tagDomainOverview";
import { deriveTagFeed, validateTagFeedArgs } from "../tagFeed";
import type { TagFeedOptions } from "../tagFeed";
import { deriveTagIndex, validateTagArgs } from "../tags";
import type { TagOptions } from "../tags";
import { deriveTagOverview, validateTagOverviewArgs } from "../tagOverview";
import type { TagOverviewOptions } from "../tagOverview";
import { deriveTagStats, validateTagStatsArgs } from "../tagStats";
import type { TagStatsOptions } from "../tagStats";
import { deriveUploadCalendar, validateUploadCalendarArgs } from "../uploadCalendar";
import type { UploadCalendarOptions } from "../uploadCalendar";
import {
  deriveUploadDomainOverview,
  validateUploadDomainOverviewArgs,
} from "../uploadDomainOverview";
import type { UploadDomainOverviewOptions } from "../uploadDomainOverview";
import { deriveUploadFeed, validateUploadFeedArgs } from "../uploadFeed";
import type { UploadFeedOptions } from "../uploadFeed";
import { deriveUploadOverview, validateUploadOverviewArgs } from "../uploadOverview";
import { deriveUploadStats, validateUploadStatsArgs } from "../uploadStats";
import type { UploadStatsOptions } from "../uploadStats";
import { deriveVersionCalendar, validateVersionCalendarArgs } from "../versionCalendar";
import type { VersionCalendarOptions } from "../versionCalendar";
import {
  deriveVersionDomainOverview,
  validateVersionDomainOverviewArgs,
} from "../versionDomainOverview";
import type { VersionDomainOverviewOptions } from "../versionDomainOverview";
import { deriveVersionFeed, validateVersionFeedArgs } from "../versionFeed";
import { deriveVersionOverview, validateVersionOverviewArgs } from "../versionOverview";
import type { VersionOverviewOptions } from "../versionOverview";
import type { VersionFeedOptions } from "../versionFeed";
import { deriveVersionStats, validateVersionStatsArgs } from "../versionStats";
import type { VersionStatsOptions } from "../versionStats";
import { deriveWorkspaceHealth, validateWorkspaceHealthArgs } from "../workspaceHealth";
import type { WorkspaceHealthOptions } from "../workspaceHealth";
import { deriveWorkspaceOverview, validateWorkspaceOverviewArgs } from "../workspaceOverview";
import type { WorkspaceOverviewOptions } from "../workspaceOverview";
import {
  deriveWorkspaceProjectBoard,
  validateWorkspaceProjectBoardArgs,
} from "../workspaceProjects";
import type { WorkspaceProjectBoardOptions } from "../workspaceProjects";
import { deriveWorkspaceAssetBoard, validateWorkspaceAssetBoardArgs } from "../workspaceAssets";
import type { WorkspaceAssetBoardOptions } from "../workspaceAssets";
import { deriveWorkspaceJobBoard, validateWorkspaceJobBoardArgs } from "../workspaceJobs";
import type { WorkspaceJobBoardOptions } from "../workspaceJobs";
import {
  deriveWorkspaceConversationBoard,
  validateWorkspaceConversationBoardArgs,
} from "../workspaceConversations";
import type { WorkspaceConversationBoardOptions } from "../workspaceConversations";
import {
  deriveWorkspaceCommentBoard,
  validateWorkspaceCommentBoardArgs,
} from "../workspaceComments";
import type { WorkspaceCommentBoardOptions } from "../workspaceComments";
import {
  deriveWorkspaceUploadBoard,
  validateWorkspaceUploadBoardArgs,
} from "../workspaceUploads";
import type { WorkspaceUploadBoardOptions } from "../workspaceUploads";
import {
  deriveWorkspacePublishBoard,
  validateWorkspacePublishBoardArgs,
} from "../workspacePublishes";
import type { WorkspacePublishBoardOptions } from "../workspacePublishes";
import { deriveWorkspaceEvents, validateWorkspaceEventBoardArgs } from "../workspaceEvents";
import type { WorkspaceEventBoardOptions } from "../workspaceEvents";
import {
  deriveWorkspaceVersions,
  validateWorkspaceVersionBoardArgs,
} from "../workspaceVersions";
import type { WorkspaceVersionBoardOptions } from "../workspaceVersions";
import {
  deriveWorkspaceLineageBoard,
  validateWorkspaceLineageBoardArgs,
} from "../workspaceLineage";
import type { WorkspaceLineageBoardOptions } from "../workspaceLineage";
import {
  deriveWorkspaceActivity,
  validateWorkspaceActivityBoardArgs,
} from "../workspaceActivity";
import type { WorkspaceActivityBoardOptions } from "../workspaceActivity";
import {
  deriveWorkspaceMessages,
  validateWorkspaceMessagesBoardArgs,
} from "../workspaceMessages";
import type { WorkspaceMessagesBoardOptions } from "../workspaceMessages";
import {
  deriveWorkspaceRetries,
  validateWorkspaceRetriesBoardArgs,
} from "../workspaceRetries";
import type { WorkspaceRetriesBoardOptions } from "../workspaceRetries";
import {
  deriveWorkspaceExtensions,
  validateWorkspaceExtensionsBoardArgs,
} from "../workspaceExtensions";
import type { WorkspaceExtensionsBoardOptions } from "../workspaceExtensions";
import {
  deriveWorkspaceProviders,
  validateWorkspaceProvidersBoardArgs,
} from "../workspaceProviders";
import type { WorkspaceProvidersBoardOptions } from "../workspaceProviders";
import {
  deriveWorkspaceCapabilities,
  validateWorkspaceCapabilityBoardArgs,
} from "../workspaceCapabilities";
import type {
  WorkspaceCapabilityBoard,
  WorkspaceCapabilityBoardOptions,
} from "../workspaceCapabilities";
import { deriveWorkspaceTags, validateWorkspaceTagBoardArgs } from "../workspaceTags";
import type { WorkspaceTagBoard, WorkspaceTagBoardOptions } from "../workspaceTags";
import {
  deriveWorkspaceUsers,
  validateWorkspaceUsersBoardArgs,
} from "../workspaceUsers";
import type { WorkspaceUsersBoardOptions } from "../workspaceUsers";
import {
  deriveWorkspaceOrganizations,
  validateWorkspaceOrganizationsBoardArgs,
} from "../workspaceOrganizations";
import type { WorkspaceOrganizationsBoardOptions } from "../workspaceOrganizations";
import {
  deriveWorkspaceOperations,
  validateWorkspaceOperationsBoardArgs,
} from "../workspaceOperations";
import type { WorkspaceOperationsBoardOptions } from "../workspaceOperations";
import {
  deriveWorkspacePipelines,
  validateWorkspacePipelinesBoardArgs,
} from "../workspacePipelines";
import type { WorkspacePipelinesBoardOptions } from "../workspacePipelines";
import {
  deriveWorkspaceMemberships,
  validateWorkspaceMembershipsBoardArgs,
} from "../workspaceMemberships";
import type { WorkspaceMembershipsBoardOptions } from "../workspaceMemberships";
import { deriveWorkspaceSearch, validateWorkspaceSearchBoardArgs } from "../workspaceSearch";
import type { WorkspaceSearchBoardOptions } from "../workspaceSearch";
import {
  deriveWorkspaceCollaboration,
  validateWorkspaceCollaborationBoardArgs,
} from "../workspaceCollaboration";
import type { WorkspaceCollaborationBoardOptions } from "../workspaceCollaboration";
import {
  deriveWorkspaceTimeline,
  validateWorkspaceTimelineBoardArgs,
} from "../workspaceTimeline";
import type { WorkspaceTimelineBoardOptions } from "../workspaceTimeline";
import {
  deriveWorkspaceOrchestration,
  validateWorkspaceOrchestrationBoardArgs,
} from "../workspaceOrchestration";
import type { WorkspaceOrchestrationBoardOptions } from "../workspaceOrchestration";
import {
  deriveWorkspaceCalendar,
  validateWorkspaceCalendarArgs,
} from "../workspaceCalendar";
import type {
  WorkspaceCalendarOptions,
  WorkspaceCalendarSeeds,
} from "../workspaceCalendar";
import { deriveWorkspaceStats, validateWorkspaceStatsArgs } from "../workspaceStats";
import type {
  WorkspaceStats,
  WorkspaceStatsOptions,
  WorkspaceStatsSeeds,
} from "../workspaceStats";
import { deriveWorkspaceDomains, validateWorkspaceDomainsArgs } from "../workspaceDomains";
import type {
  WorkspaceDomains,
  WorkspaceDomainsOptions,
  WorkspaceDomainsSeeds,
} from "../workspaceDomains";
import { deriveWorkspaceFeeds, validateWorkspaceFeedsArgs } from "../workspaceFeeds";
import type {
  WorkspaceFeeds,
  WorkspaceFeedsOptions,
  WorkspaceFeedsSeeds,
} from "../workspaceFeeds";
import { deriveWorkspacePeaks, validateWorkspacePeaksArgs } from "../workspacePeaks";
import type {
  WorkspacePeaks,
  WorkspacePeaksOptions,
  WorkspacePeaksSeeds,
} from "../workspacePeaks";
import { deriveWorkspaceTrends, validateWorkspaceTrendsArgs } from "../workspaceTrends";
import type {
  WorkspaceTrends,
  WorkspaceTrendsOptions,
  WorkspaceTrendsSeeds,
} from "../workspaceTrends";
import { deriveWorkspaceStreaks, validateWorkspaceStreaksArgs } from "../workspaceStreaks";
import type {
  WorkspaceStreaks,
  WorkspaceStreaksOptions,
  WorkspaceStreaksSeeds,
} from "../workspaceStreaks";
import { deriveWorkspaceWeekdays, validateWorkspaceWeekdaysArgs } from "../workspaceWeekdays";
import type {
  WorkspaceWeekdaysOptions,
  WorkspaceWeekdaysSeeds,
} from "../workspaceWeekdays";
import type {
  Asset,
  AssetCalendar,
  AssetDomainOverview,
  AssetFeed,
  AssetImpact,
  AssetOverview,
  AssetStats,
  AssetUpdate,
  ActivityCalendar,
  ActivityDomainOverview,
  ActivityOverview,
  ActivityStats,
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
  EventCalendar,
  EventDomainOverview,
  EventFeed,
  EventOverview,
  EventStats,
  Extension,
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
  MembershipDomainOverview,
  MembershipOverview,
  Message,
  MessageCalendar,
  MessageCreate,
  MessageDomainOverview,
  MessageFeed,
  MessageOverview,
  MessageStats,
  OperationCatalog,
  OperationDomainOverview,
  OrganizationDomainOverview,
  UserDomainOverview,
  OperationExecutionStats,
  OperationFeed,
  OperationJobFeed,
  OperationOverview,
  OperationStats,
  Organization,
  OrganizationCalendar,
  OrganizationFeed,
  OrganizationOverview,
  OrganizationStats,
  UserCalendar,
  UserFeed,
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
  UserOverview,
  VersionCalendar,
  VersionDomainOverview,
  VersionFeed,
  VersionOverview,
  VersionStats,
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
  WorkspaceWeekdays,
  HealthResponse,
  VersionResponse,
} from "../types";
import { deriveHealth, deriveVersion } from "../health";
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
} from "./data";

/**
 * Mock API transport.
 *
 * Simulates the stable application API so the frontend can be built before the
 * backend exists. Every function mirrors a future real endpoint on `src/api`
 * and returns the same typed payloads from `src/types`. Assembled view models
 * (`HomeSummary`, `ProjectDetail`) are built here so screens never map
 * backend payloads.
 */

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), env.mockLatencyMs);
  });
}

/**
 * Error-state fakes. Tests and screens can switch a domain into a failing
 * state so mock mode exercises the same error paths as live mode; `"*"` fails
 * every guarded query. Guarded domains: `health`, `version`, `home`, `dashboard`, `activity`,
 * `activityCalendar`, `activityStats`, `activityDomainOverview`, `activityOverview`, `jobStats`, `jobDomainOverview`,
 * `assetStats`, `assetFeed`, `assetDomainOverview`, `assetCalendar`, `conversationStats`, `conversationDomainOverview`, `projectStats`, `projectDomainOverview`, `projectCalendar`, `projectFeed`, `providerStats`, `providerFeed`, `providerDomainOverview`, `extensionStats`, `extensionDomainOverview`, `projects` (incl. detail/recent/by-project), `jobs`, `assets` (incl. detail,
 * templates and writes), `providers`, `audit`, `operations`, `capabilities`,
 * `conversations`, `conversationFeed`, `conversationCalendar`, `commentFeed`, `commentCalendar`, `commentStats`, `commentDomainOverview`, `commentOverview`, `messages` (incl. sends), `stream`, `auth` (session/login/refresh/logout + user + orgs),
 * `orchestration`, `presence`, `comments`, `storage`, `extensions`, `search`, `searchSuggest`, `searchFeed`,
 * `searchOverview`, `searchDomainOverview`, `messageDomainOverview`,
 * `searchStats`, `uploadStats`, `uploadFeed`, `uploadCalendar`, `uploadDomainOverview`, `uploadOverview`, `eventStats`, `eventFeed`, `eventCalendar`, `eventDomainOverview`, `retryStats`, `retryFeed`, `retryCalendar`, `retryDomainOverview`, `retryOverview`, `versionStats`, `versionFeed`, `versionCalendar`, `versionDomainOverview`, `versionOverview`, `publishStats`, `publishDomainOverview`, `publishFeed`, `publishCalendar`, `publishOverview`, `tags`, `tagCalendar`, `tagDomainOverview`, `tagFeed`, `tagOverview`, `tagStats`, `messageFeed`, `messageCalendar`, `impact`, `operationStats`, `operationExecutionStats`, `operationJobFeed`, `operationFeed`, `operationDomainOverview`, `operationOverview`, `capabilityStats`, `capabilityFeed`, `capabilityDomainOverview`, `organizationStats`, `organizationDomainOverview`, `userStats`, `userDomainOverview`, `userCalendar`, `organizationFeed`, `organizationCalendar`, `extensionStats`, `extensionFeed`, `extensionDomainOverview`, `extensionCalendar`, `pipelineStats`, `pipelineFeed`, `pipelineCalendar`, `pipelineOverview`, `chainOverview`,
 * `lineageStats`, `lineageFeed`, `lineageDomainOverview`, `lineageCalendar`, `collaborationStats`, `collaborationFeed`, `collaborationDomainOverview`, `collaborationOverview`, `orchestrationStats`, `orchestrationFeed`, `orchestrationOverview`, `orchestrationCalendar`, `planOverview`, `runOverview`,
 * `projectOverview`, `assetOverview`, `conversationOverview`, `messageOverview`, `jobOverview`,
 * `eventOverview`, `workspaceHealth`, `workspaceOverview`, `workspaceProjects`,
 * `workspaceAssets`, `workspaceVersions`, `workspaceLineage`, `workspaceActivity`, `workspaceMessages`,
 * `workspaceRetries`, `workspaceExtensions`, `workspaceProviders`, `workspaceCapabilities`, `workspaceTags`, `workspaceUsers`, `workspaceOrganizations`, `workspaceOperations`, `workspacePipelines`, `workspaceMemberships`, `workspaceSearch`, `workspaceCollaboration`, `workspaceTimeline`, `workspaceOrchestration`, `workspaceCalendar`, `workspaceStats`, `workspaceDomains`, `workspaceFeeds`, `workspacePeaks`, `workspaceTrends`, `workspaceStreaks`, `workspaceWeekdays`,
 * `providerOverview`, `capabilityOverview`, `extensionOverview`, `organizationOverview`, `userOverview`,
 * `membershipOverview`, `membershipFeed`, `membershipStats`, `membershipDomainOverview`, `membershipCalendar`, `jobLogs`, `jobEventFrame`, `jobFeed`, `jobCalendar`, `jobQueue`, `projectExports` and
 * `assetExports`, `timeline`, `timelineCalendar`, `timelineStats`, `timelineDomainOverview` and `timelineOverview`.
 * Always reset with {@link clearMockFailures} afterwards.
 */
const activeFailures = new Set<string>();

export function setMockFailure(domain: string, enabled = true): void {
  if (enabled) activeFailures.add(domain);
  else activeFailures.delete(domain);
}

export function clearMockFailures(): void {
  activeFailures.clear();
}

function failIfEnabled(domain: string): void {
  if (!activeFailures.has(domain) && !activeFailures.has("*")) return;
  throw new ApiError({
    status: 503,
    code: "mock_failure",
    message: `Mock ${domain} query is configured to fail.`,
  });
}

/**
 * Messages written through the mock transport. Kept separate from the seed
 * arrays so the deterministic fixtures used by other queries and parity tests
 * are never mutated by a send.
 */
const sentMessages: Message[] = [];
let nextMessageSeq = 1;

/**
 * Asset patches are kept in an overlay instead of mutating the exported seeds
 * so every read (and the live-vs-mock parity guard) sees a pristine baseline.
 * Reads consult the overlay first; write tests reset it with `resetMockAssets`.
 */
const assetOverrides = new Map<string, Asset>();

function withAssetOverrides(asset: Asset): Asset {
  return assetOverrides.get(asset.id) ?? asset;
}

/** Clear mock asset writes, restoring the deterministic seed fixtures. */
export function resetMockAssets(): void {
  assetOverrides.clear();
}

function toSummary(): HomeSummary {
  const assets = ASSETS.map(withAssetOverrides);
  return {
    projects: PROJECTS.filter((project) => !project.archived).map((project) => ({
      id: project.id,
      name: project.name,
      description: project.description ?? "",
      assetCount: assets.filter((asset) => asset.project_id === project.id).length,
      updatedAt: project.updated_at,
    })),
    recentAssets: [...assets]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 6),
    activeJobs: JOBS.filter(
      (candidate) => candidate.status === "queued" || candidate.status === "running",
    ).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    providers: PROVIDERS.map((provider) => ({
      id: provider.id,
      name: provider.name,
      status: provider.status,
      operations: (provider.capabilities ?? []).map((capability) => capability.operation_id),
    })),
  };
}

/** Authoritative liveness probe from `GET /health`; the `health` domain is injectable. */
export async function fetchHealth(): Promise<HealthResponse> {
  failIfEnabled("health");
  return delay(deriveHealth());
}

/** Authoritative API contract/build identifiers from `GET /version`. */
export async function fetchVersion(): Promise<VersionResponse> {
  failIfEnabled("version");
  return delay(deriveVersion());
}

export async function fetchHomeSummary(): Promise<HomeSummary> {
  failIfEnabled("home");
  return delay(toSummary());
}

/**
 * Authoritative dashboard snapshot (C25) derived from the same authoritative
 * seeds as the live `/dashboard` endpoint. Router-style 422 validation and the
 * `"dashboard"` failure domain keep error and empty states at parity with live.
 */
export async function fetchDashboard(options?: DashboardOptions) {
  failIfEnabled("dashboard");
  validateDashboardArgs(options?.recentLimit);
  return delay(
    deriveDashboardSummary(
      {
        projects: PROJECTS,
        assets: ASSETS.map(withAssetOverrides),
        conversations: CONVERSATIONS,
        jobs: JOBS,
        providers: PROVIDERS,
        extensions: EXTENSIONS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace operational-health snapshot (C577) derived from the
 * same provider/job/asset/extension seeds as the live `/workspace/health`
 * endpoint. Router-style 422 validation, a normalized 404 for an unknown
 * project scope and the injectable `"workspaceHealth"` failure domain keep
 * error and empty states at parity with live mode.
 */
export async function fetchWorkspaceHealth(
  options?: WorkspaceHealthOptions,
): Promise<WorkspaceHealth> {
  failIfEnabled("workspaceHealth");
  validateWorkspaceHealthArgs(options);
  return delay(
    deriveWorkspaceHealth(
      {
        providers: PROVIDERS,
        jobs: JOBS,
        assets: ASSETS.map(withAssetOverrides),
        extensions: EXTENSIONS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace command-center snapshot (C581) derived from the same
 * stores as the live `/workspace/overview` endpoint: counts from the canonical
 * collections, the health block shared with `/workspace/health` and a bounded
 * activity page shared with `/activity`. Router-style 422 validation, a 404 for
 * an unknown project scope and the injectable `"workspaceOverview"` failure
 * domain keep error and empty states at parity with live mode.
 */
export async function fetchWorkspaceOverview(
  options?: WorkspaceOverviewOptions,
): Promise<WorkspaceOverview> {
  failIfEnabled("workspaceOverview");
  validateWorkspaceOverviewArgs(options);
  return delay(
    deriveWorkspaceOverview(
      {
        projects: PROJECTS,
        assets: ASSETS.map(withAssetOverrides),
        conversations: CONVERSATIONS,
        jobs: JOBS,
        comments: COMMENTS,
        providers: PROVIDERS,
        extensions: EXTENSIONS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace project board (C585) derived from the same stores as
 * the live `/workspace/projects` endpoint: each row reuses the canonical
 * project-overview and workspace-health projections so the board cannot drift
 * from the single-project views. Router-style 422 validation for an invalid
 * lifecycle status or out-of-range limit and the injectable `"workspaceProjects"`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchWorkspaceProjectBoard(
  options?: WorkspaceProjectBoardOptions,
): Promise<WorkspaceProjectBoard> {
  failIfEnabled("workspaceProjects");
  validateWorkspaceProjectBoardArgs(options);
  return delay(
    deriveWorkspaceProjectBoard(
      {
        projects: PROJECTS,
        assets: ASSETS.map(withAssetOverrides),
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
    ),
  );
}

/**
 * Authoritative workspace asset board (C588) derived from the same stores as
 * the live `/workspace/assets` endpoint: each row reuses the canonical
 * single-asset overview projection so the board cannot drift from
 * `/assets/{id}/overview`, and the zero-filled type/status breakdowns agree with
 * `/assets/stats`. Router-style 422 validation for an invalid type/status,
 * malformed project id or out-of-range limit, a normalized 404 for an unknown
 * project and the injectable `"workspaceAssets"` failure domain keep error and
 * empty states at parity with live mode.
 */
export async function fetchWorkspaceAssetBoard(
  options?: WorkspaceAssetBoardOptions,
): Promise<WorkspaceAssetBoard> {
  failIfEnabled("workspaceAssets");
  validateWorkspaceAssetBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceAssetBoard(
      {
        projects: PROJECTS,
        assets: ASSETS,
        assetVersions: ASSET_VERSIONS,
        relationships: ASSET_RELATIONSHIPS,
        comments: COMMENTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace job board (C588 follow-up) derived from the same job,
 * event, retry and project stores as the live `/workspace/jobs` endpoint. Each
 * row reuses the canonical single-job overview derivation so it cannot drift
 * from `/jobs/{id}/overview`. Router-style 422 validation for an invalid
 * status, malformed project id or out-of-range limit, a normalized 404 for an
 * unknown project and the injectable `"workspaceJobs"` failure domain keep
 * error and empty states at parity with live mode.
 */
export async function fetchWorkspaceJobBoard(
  options?: WorkspaceJobBoardOptions,
): Promise<WorkspaceJobBoard> {
  failIfEnabled("workspaceJobs");
  validateWorkspaceJobBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceJobBoard(
      {
        jobs: JOBS,
        events: JOB_EVENTS,
        retries: JOB_RETRIES,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace conversation board derived from the same conversation,
 * message and project stores as the live `/workspace/conversations` endpoint.
 * Each row reuses the canonical single-conversation overview derivation so it
 * cannot drift from `/conversations/{id}/overview`. Router-style 422 validation
 * for an invalid role, malformed project id or out-of-range limit, a normalized
 * 404 for an unknown project and the injectable `"workspaceConversations"`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchWorkspaceConversationBoard(
  options?: WorkspaceConversationBoardOptions,
): Promise<WorkspaceConversationBoard> {
  failIfEnabled("workspaceConversations");
  validateWorkspaceConversationBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceConversationBoard(
      {
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace comment board derived from the same comment and project
 * stores as the live `/workspace/comments` endpoint. Each row reuses the canonical
 * single-comment overview derivation so it cannot drift from
 * `/comments/{id}/overview`. Router-style 422 validation for an invalid reference,
 * malformed project id or out-of-range limit, a normalized 404 for an unknown
 * project and the injectable `"workspaceComments"` failure domain keep error and
 * empty states at parity with live mode.
 */
export async function fetchWorkspaceCommentBoard(
  options?: WorkspaceCommentBoardOptions,
): Promise<WorkspaceCommentBoard> {
  failIfEnabled("workspaceComments");
  validateWorkspaceCommentBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceCommentBoard(
      {
        comments: COMMENTS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace upload board derived from the same upload and project
 * stores as the live `/workspace/uploads` endpoint. Each row reuses the canonical
 * single-upload overview derivation so it cannot drift from
 * `/uploads/{id}/overview`. Router-style 422 validation for an invalid status,
 * malformed project id or out-of-range limit, a normalized 404 for an unknown
 * project and the injectable `"workspaceUploads"` failure domain keep error and
 * empty states at parity with live mode.
 */
export async function fetchWorkspaceUploadBoard(
  options?: WorkspaceUploadBoardOptions,
): Promise<WorkspaceUploadBoard> {
  failIfEnabled("workspaceUploads");
  validateWorkspaceUploadBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveWorkspaceUploadBoard(UPLOADS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative workspace publish board derived from the same asset and project
 * stores as the live `/workspace/publishes` endpoint. Each row reuses the canonical
 * single-publication overview derivation so it cannot drift from
 * `/publishes/{id}/overview`; the whole-scope total and zero-filled type buckets
 * agree with `/publishes` and `/publishes/stats`. Router-style 422 validation for
 * an invalid type, malformed project id or out-of-range limit, a normalized 404
 * for an unknown project and the injectable `"workspacePublishes"` failure domain
 * keep error and empty states at parity with live mode.
 */
export async function fetchWorkspacePublishBoard(
  options?: WorkspacePublishBoardOptions,
): Promise<WorkspacePublishBoard> {
  failIfEnabled("workspacePublishes");
  validateWorkspacePublishBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveWorkspacePublishBoard(ASSETS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative workspace event board derived from the same event, job and project
 * stores as the live `/workspace/events` endpoint. Each row reuses the canonical
 * single-event overview derivation so it cannot drift from
 * `/jobs/{id}/events/{seq}/overview`; the whole-scope total and zero-filled type
 * buckets agree with `/events/feed` and `/events/stats`. Router-style 422
 * validation for an invalid type, malformed project id or out-of-range limit, a
 * normalized 404 for an unknown project and the injectable `"workspaceEvents"`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchWorkspaceEvents(
  options?: WorkspaceEventBoardOptions,
): Promise<WorkspaceEventBoard> {
  failIfEnabled("workspaceEvents");
  validateWorkspaceEventBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveWorkspaceEvents(JOB_EVENTS, JOBS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative workspace version board derived from the same version, asset and
 * project stores as the live `/workspace/versions` endpoint. Each row reuses the
 * canonical single-version overview derivation so it cannot drift from
 * `/assets/{id}/versions/{version}/overview`; the whole-scope total and ascending
 * `by_version` buckets agree with `/versions/stats`. Router-style 422 validation
 * for a malformed project id or out-of-range limit, a normalized 404 for an
 * unknown project and the injectable `"workspaceVersions"` failure domain keep
 * error and empty states at parity with live mode.
 */
export async function fetchWorkspaceVersions(
  options?: WorkspaceVersionBoardOptions,
): Promise<WorkspaceVersionBoard> {
  failIfEnabled("workspaceVersions");
  validateWorkspaceVersionBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceVersions(ASSET_VERSIONS, ASSETS, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative workspace lineage board derived from the same relationship, asset
 * and project stores as the live `/workspace/lineage` endpoint. Each row reuses
 * the canonical single-relationship overview derivation so it cannot drift from
 * `/lineage/{relationship_id}/overview`; the whole-scope total and zero-filled
 * `by_type` buckets agree with `/lineage/feed` and `/lineage/stats`. Router-style
 * 422 validation for a malformed project id or out-of-range limit, a normalized
 * 404 for an unknown project and the injectable `"workspaceLineage"` failure
 * domain keep error and empty states at parity with live mode.
 */
export async function fetchWorkspaceLineage(
  options?: WorkspaceLineageBoardOptions,
): Promise<WorkspaceLineageBoard> {
  failIfEnabled("workspaceLineage");
  validateWorkspaceLineageBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceLineageBoard(
      {
        relationships: ASSET_RELATIONSHIPS,
        assets: ASSETS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace activity board derived from the same activity, asset,
 * job, comment and project stores as the live `/workspace/activity` endpoint. Each
 * row reuses the canonical single-event overview derivation so it cannot drift
 * from `/activity/{event_id}/overview`; the whole-scope total and zero-filled
 * `by_kind` buckets agree with `/activity` and `/activity/stats`. Router-style 422
 * validation for an invalid kind, malformed project id or out-of-range limit, a
 * normalized 404 for an unknown project and the injectable `"workspaceActivity"`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchWorkspaceActivity(
  options?: WorkspaceActivityBoardOptions,
): Promise<WorkspaceActivityBoard> {
  failIfEnabled("workspaceActivity");
  validateWorkspaceActivityBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceActivity(
      {
        assets: ASSETS.map(withAssetOverrides),
        jobs: JOBS,
        comments: COMMENTS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace message board derived from the same message,
 * conversation and project stores as the live `/workspace/messages` endpoint. Each
 * row reuses the canonical single-message overview derivation so it cannot drift
 * from `/conversations/{conversation_id}/messages/{message_id}/overview`; the
 * whole-scope total and zero-filled `by_role` buckets agree with `/messages/feed`
 * and `/messages/stats`. Router-style 422 validation for an invalid role,
 * malformed project id or out-of-range limit, a normalized 404 for an unknown
 * project and the injectable `"workspaceMessages"` failure domain keep error and
 * empty states at parity with live mode.
 */
export async function fetchWorkspaceMessages(
  options?: WorkspaceMessagesBoardOptions,
): Promise<WorkspaceMessageBoard> {
  failIfEnabled("workspaceMessages");
  validateWorkspaceMessagesBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceMessages(
      {
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace retry board derived from the same retry-ledger, job
 * and project stores as the live `/workspace/retries` endpoint. Every row reuses
 * the canonical single-retry overview derivation so it cannot drift from
 * `/retries/{job_id}/overview`; the whole-scope total and zero-filled `by_status`
 * buckets agree with `/retries/feed` and `/retries/stats`. Router-style 422
 * validation for an invalid status, malformed project id or out-of-range limit,
 * a normalized 404 for an unknown project and the injectable `workspaceRetries`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchWorkspaceRetries(
  options?: WorkspaceRetriesBoardOptions,
): Promise<WorkspaceRetryBoard> {
  failIfEnabled("workspaceRetries");
  validateWorkspaceRetriesBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceRetries(
      {
        retries: JOB_RETRIES,
        jobs: JOBS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace extension board derived from the same installed-
 * extension store as the live `/workspace/extensions` endpoint. Every row reuses
 * the canonical single-extension overview derivation so it cannot drift from
 * `/extensions/{extension_id}/overview`; the whole-scope total and zero-filled
 * `by_status`/`by_type` buckets agree with `/extensions/feed` and
 * `/extensions/stats`. Router-style 422 validation for an invalid type/status or
 * out-of-range limit and the injectable `workspaceExtensions` failure domain keep
 * error and empty states at parity with live mode.
 */
export async function fetchWorkspaceExtensions(
  options?: WorkspaceExtensionsBoardOptions,
): Promise<WorkspaceExtensionBoard> {
  failIfEnabled("workspaceExtensions");
  validateWorkspaceExtensionsBoardArgs(options);
  return delay(
    deriveWorkspaceExtensions(
      {
        extensions: EXTENSIONS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace provider board derived from the same static provider
 * registry and operation catalog as the live `/workspace/providers` endpoint.
 * Every row reuses the canonical single-provider overview derivation so it cannot
 * drift from `/providers/{provider_id}/overview`; the whole-scope total and
 * zero-filled `by_status`/`by_location` buckets agree with `/providers/feed` and
 * `/providers/stats`. Router-style 422 validation for an invalid location/status
 * or out-of-range limit and the injectable `workspaceProviders` failure domain
 * keep error and empty states at parity with live mode (C643).
 */
export async function fetchWorkspaceProviders(
  options?: WorkspaceProvidersBoardOptions,
): Promise<WorkspaceProviderBoard> {
  failIfEnabled("workspaceProviders");
  validateWorkspaceProvidersBoardArgs(options);
  return delay(
    deriveWorkspaceProviders(
      {
        providers: PROVIDERS,
        catalog: OPERATION_CATALOG,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace capability board derived from the same static provider
 * registry and operation catalog as the live `/workspace/capabilities` endpoint.
 * Every row reuses the canonical single-capability overview derivation so it
 * cannot drift from `/capabilities/{operation_id}/overview`; the whole-scope
 * total and zero-filled `by_status`/`by_location` buckets agree with
 * `/capabilities/feed` and `/capabilities/stats`. Router-style 422 validation for
 * an invalid location/status or out-of-range limit and the injectable
 * `workspaceCapabilities` failure domain keep error and empty states at parity
 * with live mode (C652).
 */
export async function fetchWorkspaceCapabilities(
  options?: WorkspaceCapabilityBoardOptions,
): Promise<WorkspaceCapabilityBoard> {
  failIfEnabled("workspaceCapabilities");
  validateWorkspaceCapabilityBoardArgs(options);
  return delay(
    deriveWorkspaceCapabilities(
      {
        providers: PROVIDERS,
        catalog: OPERATION_CATALOG,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace tag board derived from the same asset/project seeds as
 * the live `/workspace/tags` endpoint. Every row reuses the canonical single-tag
 * overview derivation so it cannot drift from `/tags/{tag}/overview`; the
 * whole-scope total and zero-filled `by_project` buckets agree with `/tags/feed`
 * and `/tags/stats`. The `project_id` scope narrows only the breakdown, a
 * malformed id or out-of-range limit surfaces a router-style 422, an unknown
 * project a normalized 404, and the injectable `workspaceTags` failure domain
 * keeps error and empty states at parity with live mode (C696).
 */
export async function fetchWorkspaceTags(
  options?: WorkspaceTagBoardOptions,
): Promise<WorkspaceTagBoard> {
  failIfEnabled("workspaceTags");
  validateWorkspaceTagBoardArgs(options);
  return delay(
    deriveWorkspaceTags(
      {
        assets: ASSETS.map(withAssetOverrides),
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace user board derived from the same user/organization/
 * member/project/conversation/comment/presence seeds as the live
 * `/workspace/users` endpoint. Every row reuses the canonical single-user
 * overview derivation so it cannot drift from `/users/{user_id}/overview`; the
 * whole-scope total and zero-filled `by_role` buckets agree with `/users/feed`
 * and `/users/stats`. The `org_id` scope narrows only `by_role` (and the feed's
 * joined membership counts), a malformed id or out-of-range limit surfaces a
 * router-style 422, and the injectable `workspaceUsers` failure domain keeps
 * error and empty states at parity with live mode (C647).
 */
export async function fetchWorkspaceUsers(
  options?: WorkspaceUsersBoardOptions,
): Promise<WorkspaceUserBoard> {
  failIfEnabled("workspaceUsers");
  validateWorkspaceUsersBoardArgs(options);
  return delay(
    deriveWorkspaceUsers(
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
    ),
  );
}

/**
 * Authoritative workspace organization board derived from the same organization/
 * member/user/project seeds as the live `/workspace/organizations` endpoint.
 * Every row reuses the canonical single-organization overview derivation so it
 * cannot drift from `/orgs/{org_id}/overview`; the whole-scope total and
 * zero-filled `by_role` buckets agree with `/orgs/feed` and `/orgs/stats`. The
 * `org_id` scope narrows only the top-level `by_role`, a malformed id or
 * out-of-range limit surfaces a router-style 422, and the injectable
 * `workspaceOrganizations` failure domain keeps error and empty states at parity
 * with live mode (C659).
 */
export async function fetchWorkspaceOrganizations(
  options?: WorkspaceOrganizationsBoardOptions,
): Promise<WorkspaceOrganizationBoard> {
  failIfEnabled("workspaceOrganizations");
  validateWorkspaceOrganizationsBoardArgs(options);
  return delay(
    deriveWorkspaceOrganizations(
      {
        organizations: ORGANIZATIONS,
        members: ORGANIZATION_MEMBERS,
        users: USERS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace operation board derived from the same catalog/provider
 * seeds as the live `/workspace/operations` endpoint. Every row reuses the
 * canonical single-operation overview derivation so it cannot drift from
 * `/operations/{operation_id}/overview`; the whole-scope total and zero-filled
 * `by_output_type`/`by_input_type` buckets agree with `/operations/feed` and
 * `/operations/stats`. Optional `streaming`/`provider_id` narrow rows, total and
 * breakdowns together, a malformed filter or out-of-range limit surfaces a
 * router-style 422, and the injectable `workspaceOperations` failure domain
 * keeps error and empty states at parity with live mode (C663).
 */
export async function fetchWorkspaceOperations(
  options?: WorkspaceOperationsBoardOptions,
): Promise<WorkspaceOperationBoard> {
  failIfEnabled("workspaceOperations");
  validateWorkspaceOperationsBoardArgs(options);
  return delay(
    deriveWorkspaceOperations(
      { catalog: OPERATION_CATALOG, providers: PROVIDERS, now: REFERENCE_NOW },
      options,
    ),
  );
}

/**
 * Authoritative workspace pipeline board derived from the same chain/job/asset/
 * project seeds as the live `/workspace/pipelines` endpoint. Every row reuses the
 * canonical single-chain overview derivation so it cannot drift from
 * `/pipelines/{chain_id}/overview`; the whole-scope total and zero-filled
 * `by_kind`/`by_project` buckets agree with `/pipelines/feed` and
 * `/pipelines/stats`. An optional `project_id` narrows rows, total and
 * breakdowns together; a malformed project id or out-of-range limit surfaces a
 * router-style 422, an unknown project a normalized 404, and the injectable
 * `workspacePipelines` failure domain keeps error and empty states at parity
 * with live mode (C667).
 */
export async function fetchWorkspacePipelines(
  options?: WorkspacePipelinesBoardOptions,
): Promise<WorkspacePipelineBoard> {
  failIfEnabled("workspacePipelines");
  validateWorkspacePipelinesBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspacePipelines(
      {
        chains: PIPELINE_CHAINS,
        jobs: JOBS,
        assets: ASSETS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace membership board derived from the same auth/project/
 * conversation/comment/presence seeds as the live `/workspace/memberships`
 * endpoint. Every row reuses the canonical single-membership overview derivation
 * so it cannot drift from `/orgs/{org_id}/members/{user_id}/overview`; the
 * whole-scope total and zero-filled `by_role`/`by_organization` buckets agree
 * with `/memberships/feed` and `/memberships/stats`. An optional `org_id`/`role`
 * narrows rows, total and breakdowns together; a malformed id/role or
 * out-of-range limit surfaces a router-style 422, an unknown org yields a
 * zero-filled board, and the injectable `workspaceMemberships` failure domain
 * keeps error and empty states at parity with live mode (C671).
 */
export async function fetchWorkspaceMemberships(
  options?: WorkspaceMembershipsBoardOptions,
): Promise<WorkspaceMembershipBoard> {
  failIfEnabled("workspaceMemberships");
  validateWorkspaceMembershipsBoardArgs(options);
  return delay(
    deriveWorkspaceMemberships(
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
    ),
  );
}

/**
 * Authoritative workspace search board derived from the same project/asset/
 * conversation seeds as the live `/workspace/search` endpoint. Every row reuses
 * the canonical single-document overview derivation so it cannot drift from
 * `/search/{kind}/{id}/overview`; the whole-scope total and zero-filled `by_kind`
 * buckets agree with `/search/feed` and `/search/stats`. An optional
 * `project_id`/`kind` narrows rows and total together (the breakdown keeps
 * describing the whole project scope); a malformed id/kind or out-of-range limit
 * surfaces a router-style 422, an unknown project a normalized 404, and the
 * injectable `workspaceSearch` failure domain keeps error and empty states at
 * parity with live mode (C675).
 */
export async function fetchWorkspaceSearch(
  options?: WorkspaceSearchBoardOptions,
): Promise<WorkspaceSearchBoard> {
  failIfEnabled("workspaceSearch");
  validateWorkspaceSearchBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceSearch(
      {
        projects: PROJECTS,
        assets: ASSETS.map(withAssetOverrides),
        conversations: CONVERSATIONS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace collaboration board derived from the same presence/
 * comment/project seeds as the live `/workspace/collaboration` endpoint. Every
 * row reuses the canonical single-signal overview derivation so it cannot drift
 * from `/collaboration/{signal_key}/overview`; the whole-scope total and
 * zero-filled `by_state` buckets agree with `/collaboration/feed` and
 * `/collaboration/stats`. An optional `project_id` narrows rows, total and the
 * breakdown together, while an optional `signal` narrows rows and total only;
 * a malformed id/signal or out-of-range limit surfaces a router-style 422, an
 * unknown project a normalized 404, and the injectable `workspaceCollaboration`
 * failure domain keeps error and empty states at parity with live mode (C680).
 */
export async function fetchWorkspaceCollaboration(
  options?: WorkspaceCollaborationBoardOptions,
): Promise<WorkspaceCollaborationBoard> {
  failIfEnabled("workspaceCollaboration");
  validateWorkspaceCollaborationBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceCollaboration(
      {
        presences: PRESENCE,
        comments: COMMENTS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace timeline board derived from the same cross-domain
 * stores as the live `/workspace/timeline` endpoint. Every row reuses the
 * canonical single-entry overview's joined project context and count block so
 * it cannot drift from `/timeline/{entry_key}/overview`; the whole-scope total
 * and zero-filled `by_kind` buckets agree with `/timeline` and `/timeline/stats`.
 * An optional `project_id` narrows rows, total and the breakdown together, while
 * an optional `kind` narrows rows and total only; a malformed id/kind or
 * out-of-range limit surfaces a router-style 422, an unknown project a
 * normalized 404, and the injectable `workspaceTimeline` failure domain keeps
 * error and empty states at parity with live mode (C683).
 */
export async function fetchWorkspaceTimeline(
  options?: WorkspaceTimelineBoardOptions,
): Promise<WorkspaceTimelineBoard> {
  failIfEnabled("workspaceTimeline");
  validateWorkspaceTimelineBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceTimeline(
      {
        projects: PROJECTS,
        assets: ASSETS.map(withAssetOverrides),
        jobs: JOBS,
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        comments: COMMENTS,
        uploads: UPLOADS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative workspace orchestration board derived from the same plan/run/
 * project/job stores as the live `/workspace/orchestration` endpoint. Every row
 * reuses the canonical single-entry plan/run overview's whole-entry count block
 * so it cannot drift from `/orchestration/{plans,runs}/{id}/overview`; the
 * whole-scope total and zero-filled `by_stage` buckets agree with
 * `/orchestration/feed` and `/orchestration/stats`. An optional `project_id`
 * narrows rows, total and the breakdown together, while an optional `kind`
 * narrows rows and total only; a malformed id/kind or out-of-range limit
 * surfaces a router-style 422, an unknown project a normalized 404, and the
 * injectable `workspaceOrchestration` failure domain keeps error and empty
 * states at parity with live mode (C686).
 */
export async function fetchWorkspaceOrchestration(
  options?: WorkspaceOrchestrationBoardOptions,
): Promise<WorkspaceOrchestrationBoard> {
  failIfEnabled("workspaceOrchestration");
  validateWorkspaceOrchestrationBoardArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveWorkspaceOrchestration(
      {
        plans: ORCHESTRATION_PLANS,
        runs: ORCHESTRATION_RUNS,
        projects: PROJECTS,
        jobs: JOBS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative cross-domain workspace calendar (C690) aggregated from the same
 * 23 canonical per-domain calendar derivations the live `/workspace/calendar`
 * repository reads, over the shared mock stores. A `domain` narrows to one
 * calendar, a `project_id` scopes only the project-aware calendars (and a 404s
 * an unknown project), and `days` bounds the page while totals/breakdowns stay
 * whole-scope. Router-style 422 validation and the injectable `workspaceCalendar`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchWorkspaceCalendar(
  options?: WorkspaceCalendarOptions,
): Promise<WorkspaceCalendar> {
  failIfEnabled("workspaceCalendar");
  validateWorkspaceCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  const seeds: WorkspaceCalendarSeeds = {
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
  return delay(deriveWorkspaceCalendar(seeds, options));
}

/**
 * Authoritative workspace statistics rollup derived from the same 23 canonical
 * per-domain stats derivations as the live `/workspace/stats` endpoint. Every
 * headline is read from its own domain's stats derivation, so the snapshot
 * cannot drift from `/{domain}/stats`. A `domain` filter narrows to one headline
 * and a `project_id` scopes only the project-aware domains (unknown → 404);
 * router-style 422 validation and the injectable `workspaceStats` failure domain
 * keep error and empty states at parity with live mode (C698).
 */
export async function fetchWorkspaceStats(
  options?: WorkspaceStatsOptions,
): Promise<WorkspaceStats> {
  failIfEnabled("workspaceStats");
  validateWorkspaceStatsArgs(options);
  const seeds: WorkspaceStatsSeeds = {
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
  return delay(deriveWorkspaceStats(seeds, options));
}

/**
 * Authoritative workspace domain directory derived from the same 23 canonical
 * per-domain stats/calendar derivations as the live `/workspace/domains`
 * endpoint. Each record count and active-day count is read from its own domain's
 * derivations, so the directory cannot drift from `/{domain}/stats` or
 * `/{domain}/calendar`. A `domain` filter narrows to one domain and a
 * `project_id` scopes only the project-aware domains (unknown → 404);
 * router-style 422 validation and the injectable `workspaceDomains` failure
 * domain keep error and empty states at parity with live mode.
 */
export async function fetchWorkspaceDomains(
  options?: WorkspaceDomainsOptions,
): Promise<WorkspaceDomains> {
  failIfEnabled("workspaceDomains");
  validateWorkspaceDomainsArgs(options);
  const seeds: WorkspaceDomainsSeeds = {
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
  return delay(deriveWorkspaceDomains(seeds, options));
}

/**
 * Authoritative workspace feed directory from `/workspace/feeds`: a zero-filled
 * per-domain feed-size and newest-active-day snapshot. Each value comes from that
 * domain's own canonical feed/calendar derivation on the same seeds, exactly as
 * the live endpoint reads it. A `domain` filter narrows to one domain and a
 * `project_id` scopes only the project-aware domains (unknown → 404);
 * router-style 422 validation and the injectable `workspaceFeeds` failure
 * domain keep error and empty states at parity with live mode.
 */
export async function fetchWorkspaceFeeds(
  options?: WorkspaceFeedsOptions,
): Promise<WorkspaceFeeds> {
  failIfEnabled("workspaceFeeds");
  validateWorkspaceFeedsArgs(options);
  const seeds: WorkspaceFeedsSeeds = {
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
  return delay(deriveWorkspaceFeeds(seeds, options));
}

/**
 * Authoritative workspace peak-activity directory from `/workspace/peaks`: a
 * zero-filled per-domain busiest-day snapshot. Each `peak_day`/`peak_count` comes
 * from that domain's own canonical calendar derivation on the same seeds,
 * exactly as the live endpoint reads it. A `domain` filter narrows to one domain
 * and a `project_id` scopes only the project-aware domains (unknown → 404);
 * router-style 422 validation and the injectable `workspacePeaks` failure
 * domain keep error and empty states at parity with live mode.
 */
export async function fetchWorkspacePeaks(
  options?: WorkspacePeaksOptions,
): Promise<WorkspacePeaks> {
  failIfEnabled("workspacePeaks");
  validateWorkspacePeaksArgs(options);
  const seeds: WorkspacePeaksSeeds = {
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
  return delay(deriveWorkspacePeaks(seeds, options));
}

/**
 * Authoritative workspace activity-trend directory from `/workspace/trends`: a
 * zero-filled per-domain recent-vs-prior snapshot. Each count comes from that
 * domain's own canonical calendar derivation on the same seeds, exactly as the
 * live endpoint reads it. A `domain` filter narrows to one domain, a `project_id`
 * scopes only the project-aware domains (unknown → 404) and `window` bounds both
 * compared ranges (1..90); router-style 422 validation and the injectable
 * `workspaceTrends` failure domain keep error and empty states at parity with
 * live mode.
 */
export async function fetchWorkspaceTrends(
  options?: WorkspaceTrendsOptions,
): Promise<WorkspaceTrends> {
  failIfEnabled("workspaceTrends");
  validateWorkspaceTrendsArgs(options);
  const seeds: WorkspaceTrendsSeeds = {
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
  return delay(deriveWorkspaceTrends(seeds, options));
}

/**
 * Authoritative workspace activity-streak directory from `/workspace/streaks`: a
 * zero-filled per-domain current/longest active-day snapshot. Each active-day set
 * comes from that domain's own canonical calendar derivation on the same seeds,
 * exactly as the live endpoint reads it. A `domain` filter narrows to one domain,
 * a `project_id` scopes only the project-aware domains (unknown → 404) and
 * `window` bounds the trailing history (1..365); router-style 422 validation and
 * the injectable `workspaceStreaks` failure domain keep error and empty states at
 * parity with live mode.
 */
export async function fetchWorkspaceStreaks(
  options?: WorkspaceStreaksOptions,
): Promise<WorkspaceStreaks> {
  failIfEnabled("workspaceStreaks");
  validateWorkspaceStreaksArgs(options);
  const seeds: WorkspaceStreaksSeeds = {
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
  return delay(deriveWorkspaceStreaks(seeds, options));
}

/**
 * Authoritative workspace activity weekday-profile directory from
 * `/workspace/weekdays`: a zero-filled per-domain Monday-first record-count
 * distribution. Each profile comes from that domain's own canonical calendar
 * derivation on the same seeds, exactly as the live endpoint reads it. A `domain`
 * filter narrows to one domain, a `project_id` scopes only project-aware domains
 * (unknown -> 404) and `window` bounds the trailing history (1..365); router-style
 * 422 validation and the injectable `workspaceWeekdays` failure domain keep error
 * and empty states at parity with live mode.
 */
export async function fetchWorkspaceWeekdays(
  options?: WorkspaceWeekdaysOptions,
): Promise<WorkspaceWeekdays> {
  failIfEnabled("workspaceWeekdays");
  validateWorkspaceWeekdaysArgs(options);
  const seeds: WorkspaceWeekdaysSeeds = {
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
  return delay(deriveWorkspaceWeekdays(seeds, options));
}

/**
 * Authoritative job execution metrics (C40) derived from the same job seeds as
 * the live `/jobs/stats` endpoint. Router-style 422 validation, a 404 for an
 * unknown project scope and the `"jobStats"` failure domain keep error and empty
 * states at parity with live mode.
 */
export async function fetchJobStats(
  options?: JobStatsOptions,
): Promise<JobStats> {
  failIfEnabled("jobStats");
  validateJobStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveJobStats(JOBS, REFERENCE_NOW, options));
}

/**
 * Authoritative asset inventory metrics (C49) derived from the same asset store
 * as the live `/assets/stats` endpoint. Router-style 422 validation, a 404 for an
 * unknown project scope and the `"assetStats"` failure domain keep error and empty
 * states at parity with live mode.
 */
export async function fetchAssetStats(
  options?: AssetStatsOptions,
): Promise<AssetStats> {
  failIfEnabled("assetStats");
  validateAssetStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveAssetStats(ASSETS.map(withAssetOverrides), REFERENCE_NOW, options));
}

/**
 * Authoritative asset feed (C137) derived from the same asset store as the live
 * `/assets/feed` endpoint. Router-style 422 validation, a normalized 404 for an
 * unknown project scope and the `"assetFeed"` failure domain keep error and
 * empty states at parity.
 */
export async function fetchAssetFeed(options?: AssetFeedOptions): Promise<AssetFeed> {
  failIfEnabled("assetFeed");
  validateAssetFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveAssetFeed(ASSETS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative asset-domain overview (C474 follow-up) derived from the same
 * asset/project seeds as the live `/assets/overview` endpoint. Whole-scope counts
 * and zero-filled breakdowns agree with `/assets/stats` while only
 * `recent_assets` is bounded by `recent_limit` (matching `/assets/feed`).
 * Router-style 422 validation, a normalized 404 for an unknown project scope
 * and the injectable `"assetDomainOverview"` failure domain keep error and empty
 * states at parity with live mode.
 */
export async function fetchAssetDomainOverview(
  options?: AssetDomainOverviewOptions,
): Promise<AssetDomainOverview> {
  failIfEnabled("assetDomainOverview");
  validateAssetDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveAssetDomainOverview(ASSETS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative asset calendar (C390 follow-up) derived by reusing the same
 * asset-feed derivation as the live `/assets/calendar` endpoint. Each live asset
 * is bucketed by its own UTC calendar day. Router-style 422 validation, a
 * normalized 404 for an unknown project scope and the injectable `"assetCalendar"`
 * failure domain keep error and empty states at parity.
 */
export async function fetchAssetCalendar(
  options?: AssetCalendarOptions,
): Promise<AssetCalendar> {
  failIfEnabled("assetCalendar");
  validateAssetCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveAssetCalendar(ASSETS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative conversation/message metrics (C45) derived from the same
 * conversation/message seeds as the live `/conversations/stats` endpoint.
 * Router-style 422 validation, a 404 for an unknown project scope and the
 * `"conversationStats"` failure domain keep error and empty states at parity
 * with live mode.
 */
export async function fetchConversationStats(
  options?: ConversationStatsOptions,
): Promise<ConversationStats> {
  failIfEnabled("conversationStats");
  validateConversationStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveConversationStats(CONVERSATIONS, MESSAGES, REFERENCE_NOW, options));
}

/**
 * Authoritative conversation-domain overview (C488 follow-up) derived from the
 * same conversation/message/project seeds as the live `/conversations/overview`
 * endpoint. Whole-scope totals, the zero-filled role/status breakdowns and the
 * activity recency agree with `/conversations/stats` while only
 * `recent_conversations` is bounded by `recent_limit` (matching
 * `/conversations/feed`). Router-style 422 validation, a normalized 404 for an
 * unknown project scope and the injectable `"conversationDomainOverview"`
 * failure keep error and empty states at parity with live mode.
 */
export async function fetchConversationDomainOverview(
  options?: ConversationDomainOverviewOptions,
): Promise<ConversationDomainOverview> {
  failIfEnabled("conversationDomainOverview");
  validateConversationDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveConversationDomainOverview(CONVERSATIONS, MESSAGES, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative conversation feed (C133) derived from the same conversation and
 * message stores as the live `/conversations/feed` endpoint. Router-style 422
 * validation, a normalized 404 for an unknown project scope and the
 * `"conversationFeed"` failure domain keep error and empty states at parity.
 */
export async function fetchConversationFeed(
  options?: ConversationFeedOptions,
): Promise<ConversationFeed> {
  failIfEnabled("conversationFeed");
  validateConversationFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveConversationFeed(CONVERSATIONS, MESSAGES, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative conversation calendar (C410 follow-up) derived by reusing the
 * same conversation-feed derivation as the live `/conversations/calendar`
 * endpoint. Each conversation is bucketed by its own UTC creation day and its
 * last-message role (from the authoritative message store). Router-style 422
 * validation, a normalized 404 for an unknown project scope and the injectable
 * `"conversationCalendar"` failure domain keep error and empty states at parity.
 */
export async function fetchConversationCalendar(
  options?: ConversationCalendarOptions,
): Promise<ConversationCalendar> {
  failIfEnabled("conversationCalendar");
  validateConversationCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveConversationCalendar(CONVERSATIONS, MESSAGES, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative message feed (C329) derived from the same message/conversation/
 * project stores as the live `/messages/feed` endpoint. Router-style 422
 * validation, normalized 404s for unknown conversation/project scopes and the
 * `"messageFeed"` failure domain keep error and empty states at parity.
 */
export async function fetchMessageFeed(options?: MessageFeedOptions): Promise<MessageFeed> {
  failIfEnabled("messageFeed");
  validateMessageFeedArgs(options);
  const feed = deriveMessageFeed(
    { conversations: CONVERSATIONS, messages: MESSAGES, projects: PROJECTS, now: REFERENCE_NOW },
    options,
  );
  return delay(feed);
}

/**
 * Authoritative message calendar (C414 follow-up) derived by reusing the same
 * message-feed derivation as the live `/messages/calendar` endpoint. Messages are
 * bucketed by their own UTC creation day with a zero-filled role breakdown.
 * Router-style 422 validation, normalized 404s for unknown conversation/project
 * scopes and the injectable `"messageCalendar"` failure domain keep error and
 * empty states at parity.
 */
export async function fetchMessageCalendar(
  options?: MessageCalendarOptions,
): Promise<MessageCalendar> {
  failIfEnabled("messageCalendar");
  validateMessageCalendarArgs(options);
  return delay(
    deriveMessageCalendar(
      { conversations: CONVERSATIONS, messages: MESSAGES, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    ),
  );
}

/**
 * Authoritative message statistics (C333) derived from the same message/
 * conversation/project stores as the live `/messages/stats` endpoint. Router-
 * style 422 validation, normalized 404s for unknown conversation/project scopes
 * and the `"messageStats"` failure domain keep error/empty states at parity.
 */
export async function fetchMessageStats(options?: MessageStatsOptions): Promise<MessageStats> {
  failIfEnabled("messageStats");
  validateMessageStatsArgs(options);
  const stats = deriveMessageStats(
    { conversations: CONVERSATIONS, messages: MESSAGES, projects: PROJECTS, now: REFERENCE_NOW },
    options,
  );
  return delay(stats);
}

/**
 * Authoritative message-domain overview (C560 follow-up) derived from the same
 * message/conversation/project seeds as the live `/messages/overview` endpoint.
 * The whole-scope totals, zero-filled breakdowns, average and recency agree with
 * `/messages/stats`, while only `recent_messages` is bounded by `recent_limit`
 * (matching `/messages/feed`). Router-style 422 validation, normalized 404s for
 * unknown conversation/project scopes and the injectable `"messageDomainOverview"`
 * failure keep error and empty states at parity.
 */
export async function fetchMessageDomainOverview(
  options?: MessageDomainOverviewOptions,
): Promise<MessageDomainOverview> {
  failIfEnabled("messageDomainOverview");
  validateMessageDomainOverviewArgs(options);
  return delay(
    deriveMessageDomainOverview(
      { conversations: CONVERSATIONS, messages: MESSAGES, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    ),
  );
}

/**
 * Authoritative comment feed (C149) derived from the same comment/project seeds
 * as the live `/comments/feed` endpoint. Router-style 422 validation, a
 * normalized 404 for an unknown project scope and the `"commentFeed"` failure
 * domain keep error and empty states at parity.
 */
export async function fetchCommentFeed(options?: CommentFeedOptions): Promise<CommentFeed> {
  failIfEnabled("commentFeed");
  validateCommentFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveCommentFeed(COMMENTS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative comment calendar (C402 follow-up) derived by reusing the same
 * comment-feed derivation as the live `/comments/calendar` endpoint. Each live
 * comment is bucketed by its own UTC calendar day and its asset/project reference
 * category. Router-style 422 validation, a normalized 404 for an unknown project
 * scope and the injectable `"commentCalendar"` failure domain keep error and
 * empty states at parity.
 */
export async function fetchCommentCalendar(
  options?: CommentCalendarOptions,
): Promise<CommentCalendar> {
  failIfEnabled("commentCalendar");
  validateCommentCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveCommentCalendar(COMMENTS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative comment statistics (C165) derived from the same comment seeds
 * as the live `/comments/stats` endpoint. Router-style 422 validation for a
 * malformed project id, a normalized 404 for an unknown project scope and the
 * `"commentStats"` failure domain keep error and empty states at parity.
 */
export async function fetchCommentStats(
  options?: CommentStatsOptions,
): Promise<CommentStats> {
  failIfEnabled("commentStats");
  validateCommentStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveCommentStats(COMMENTS, REFERENCE_NOW, options));
}

/**
 * Authoritative comment-domain overview (C500 follow-up) derived from the same
 * comment/project seeds as the live `/comments/overview` endpoint. Whole-scope
 * totals, the zero-filled reference/per-project/per-author breakdowns and comment
 * recency agree with `/comments/stats`, while only `recent_comments` is bounded
 * by `recent_limit` (matching `/comments/feed`). Router-style 422 validation, a
 * normalized 404 for an unknown project scope and the injectable
 * `"commentDomainOverview"` failure keep error and empty states at parity.
 */
export async function fetchCommentDomainOverview(
  options?: CommentDomainOverviewOptions,
): Promise<CommentDomainOverview> {
  failIfEnabled("commentDomainOverview");
  validateCommentDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveCommentDomainOverview(COMMENTS, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative single-comment overview (C254 follow-up) derived from the same
 * comment/project seeds as the live `/comments/{id}/overview` endpoint.
 * Router-style 422 validation (comment id + recent limit), an unknown comment
 * resolving to `undefined` (matching the live 404-to-undefined detail mapping)
 * and the injectable `"commentOverview"` failure domain keep error and empty
 * states at parity with live mode.
 */
export async function fetchCommentOverview(
  commentId: string,
  options?: CommentOverviewOptions,
): Promise<CommentOverview | undefined> {
  failIfEnabled("commentOverview");
  validateCommentOverviewArgs(commentId, options);
  if (!COMMENTS.some((comment) => comment.id === commentId)) return delay(undefined);
  return delay(
    deriveCommentOverview(commentId, { comments: COMMENTS, projects: PROJECTS, now: REFERENCE_NOW }, options),
  );
}

/**
 * Authoritative project portfolio metrics (C53) derived from the same
 * project/asset/conversation/job seeds as the live `/projects/stats` endpoint.
 * Router-style 422 validation for a malformed org id, a zero-filled snapshot
 * for an unknown (well-formed) org and the `"projectStats"` failure domain
 * keep error and empty states at parity with live mode.
 */
export async function fetchProjectStats(
  options?: ProjectStatsOptions,
): Promise<ProjectStats> {
  failIfEnabled("projectStats");
  validateProjectStatsArgs(options);
  return delay(
    deriveProjectStats(
      PROJECTS,
      ASSETS.map(withAssetOverrides),
      CONVERSATIONS,
      JOBS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative project-domain overview (C483 follow-up) derived from the same
 * project/asset/conversation/job/organization seeds as the live
 * `/projects/overview` endpoint. Whole-scope counts and the zero-filled lifecycle
 * breakdown agree with `/projects/stats` while only `recent_projects` is bounded
 * by `recent_limit` (matching `/projects/feed`). Router-style 422 validation, a
 * zero-filled snapshot for an unknown-but-valid org and the injectable
 * `"projectDomainOverview"` failure domain keep error and empty states at parity
 * with live mode.
 */
export async function fetchProjectDomainOverview(
  options?: ProjectDomainOverviewOptions,
): Promise<ProjectDomainOverview> {
  failIfEnabled("projectDomainOverview");
  validateProjectDomainOverviewArgs(options);
  return delay(
    deriveProjectDomainOverview(
      PROJECTS,
      ASSETS.map(withAssetOverrides),
      CONVERSATIONS,
      JOBS,
      ORGANIZATIONS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative project feed (C145) derived from the same project/organization
 * stores as the live `/projects/feed` endpoint. Router-style 422 validation for
 * a malformed org id / invalid lifecycle / out-of-range limit, a zero-filled
 * feed for an unknown-but-valid org scope (matching `/projects?org_id=`) and the
 * `"projectFeed"` failure domain keep error and empty states at parity with live.
 */
export async function fetchProjectFeed(options?: ProjectFeedOptions): Promise<ProjectFeed> {
  failIfEnabled("projectFeed");
  validateProjectFeedArgs(options);
  return delay(deriveProjectFeed(PROJECTS, ORGANIZATIONS, REFERENCE_NOW, options));
}

/**
 * Authoritative project calendar (C423) derived from the same project/organization
 * stores as the live `/projects/calendar` endpoint. Router-style 422 validation for
 * a malformed org id / invalid lifecycle / out-of-range limit, a zero-filled
 * calendar for an unknown-but-valid org scope (matching the project feed) and the
 * `"projectCalendar"` failure domain keep error and empty states at parity with live.
 */
export async function fetchProjectCalendar(
  options?: ProjectCalendarOptions,
): Promise<ProjectCalendar> {
  failIfEnabled("projectCalendar");
  validateProjectCalendarArgs(options);
  return delay(deriveProjectCalendar(PROJECTS, ORGANIZATIONS, REFERENCE_NOW, options));
}

/**
 * Authoritative provider fleet metrics (C57) derived from the same provider
 * seeds as the live `/providers/stats` endpoint. Router-style 422 validation for
 * an invalid location/status filter and the `"providerStats"` failure domain
 * keep error and empty states at parity with live mode.
 */
export async function fetchProviderStats(
  options?: ProviderStatsOptions,
): Promise<ProviderStats> {
  failIfEnabled("providerStats");
  validateProviderStatsArgs(options);
  return delay(deriveProviderStats(PROVIDERS, REFERENCE_NOW, options));
}

/**
 * Deterministic authoritative provider feed (C185) derived from the same
 * provider seeds as the live `/providers/feed` endpoint. Router-style 422
 * validation (location / status / limit) and the `"providerFeed"` failure domain
 * keep error and empty states at parity with live mode.
 */
export async function fetchProviderFeed(options?: ProviderFeedOptions): Promise<ProviderFeed> {
  failIfEnabled("providerFeed");
  validateProviderFeedArgs(options);
  return delay(deriveProviderFeed(PROVIDERS, REFERENCE_NOW, options));
}

/**
 * Authoritative provider-fleet dashboard snapshot (C517 follow-up) derived from
 * the same provider seeds as the live `/providers/overview` endpoint. The whole-
 * scope counts/breakdowns come from `/providers/stats` and only the deterministic
 * `providers` page from `/providers/feed`, so the three views cannot drift.
 * Router-style 422 validation (location / status / limit) and the injectable
 * `"providerDomainOverview"` failure domain keep error/empty states at parity.
 */
export async function fetchProviderDomainOverview(
  options?: ProviderDomainOverviewOptions,
): Promise<ProviderDomainOverview> {
  failIfEnabled("providerDomainOverview");
  validateProviderDomainOverviewArgs(options);
  return delay(deriveProviderDomainOverview(PROVIDERS, REFERENCE_NOW, options));
}

/**
 * Authoritative extension registry/installation metrics (C61) derived from the
 * same extension seeds as the live `/extensions/stats` endpoint. Router-style
 * 422 validation for an invalid type/status filter and the `"extensionStats"`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchExtensionStats(
  options?: ExtensionStatsOptions,
): Promise<ExtensionStats> {
  failIfEnabled("extensionStats");
  validateExtensionStatsArgs(options);
  return delay(deriveExtensionStats(EXTENSIONS, REFERENCE_NOW, options));
}

/**
 * Authoritative extension installation feed (C173) derived from the same
 * `EXTENSIONS` store as the live `/extensions/feed` endpoint. Router-style 422
 * validation (type / status / limit) and the `"extensionFeed"` failure domain
 * keep error and empty states at parity with live mode.
 */
export async function fetchExtensionFeed(
  options?: ExtensionFeedOptions,
): Promise<ExtensionFeed> {
  failIfEnabled("extensionFeed");
  validateExtensionFeedArgs(options);
  return delay(deriveExtensionFeed(EXTENSIONS, REFERENCE_NOW, options));
}

/**
 * Authoritative extension-fleet dashboard snapshot (C521 follow-up) derived from
 * the same extension seeds as the live `/extensions/overview` endpoint. The whole-
 * scope counts/breakdowns come from `/extensions/stats` and only the deterministic
 * `extensions` page from `/extensions/feed`, so the three views cannot drift.
 * Router-style 422 validation (type / status / limit) and the injectable
 * `"extensionDomainOverview"` failure domain keep error/empty states at parity.
 */
export async function fetchExtensionDomainOverview(
  options?: ExtensionDomainOverviewOptions,
): Promise<ExtensionDomainOverview> {
  failIfEnabled("extensionDomainOverview");
  validateExtensionDomainOverviewArgs(options);
  return delay(deriveExtensionDomainOverview(EXTENSIONS, REFERENCE_NOW, options));
}

/**
 * Authoritative extension-installation calendar (C442) derived from the same
 * `EXTENSIONS` store as the live `/extensions/calendar` endpoint. The feed
 * derivation is shared with `/extensions/feed`, so the two views cannot drift.
 * Router-style 422 validation (type / status / limit) and the injectable
 * `"extensionCalendar"` failure domain keep error and empty states at parity
 * with live mode.
 */
export async function fetchExtensionCalendar(
  options?: ExtensionCalendarOptions,
): Promise<ExtensionCalendar> {
  failIfEnabled("extensionCalendar");
  validateExtensionCalendarArgs(options);
  return delay(deriveExtensionCalendar({ extensions: EXTENSIONS, now: REFERENCE_NOW }, options));
}

/**
 * Authoritative single-extension overview (C222) derived from the same
 * `EXTENSIONS` store as the live `/extensions/{id}/overview` endpoint. The id is
 * the deterministic uuid5 of the manifest; a normalized 404-to-`undefined` for
 * an unknown extension and the injectable `extensionOverview` failure domain
 * keep error and empty states at parity with live mode.
 */
export async function fetchExtensionOverview(
  extensionIdValue: string,
): Promise<ExtensionOverview | undefined> {
  failIfEnabled("extensionOverview");
  if (!EXTENSIONS.some((extension) => extensionId(extension.manifest.id) === extensionIdValue)) {
    return delay(undefined);
  }
  return delay(deriveExtensionOverview(extensionIdValue, EXTENSIONS, REFERENCE_NOW));
}

/**
 * Authoritative organization/membership metrics (C69) derived from the same
 * user/organization/member seeds as the live `/orgs/stats` endpoint. Router-style
 * 422 validation for a malformed org id, a zero-filled snapshot for an unknown
 * (well-formed) org and the `"organizationStats"` failure domain keep error and
 * empty states at parity with live mode.
 */
export async function fetchOrganizationStats(
  options?: OrganizationStatsOptions,
): Promise<OrganizationStats> {
  failIfEnabled("organizationStats");
  validateOrganizationStatsArgs(options);
  return delay(
    deriveOrganizationStats(ORGANIZATIONS, ORGANIZATION_MEMBERS, USERS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative organization-domain dashboard snapshot (C541 follow-up) derived
 * from the same auth/project seeds as the live `/orgs/overview` endpoint.
 * Whole-scope totals and zero-filled breakdowns agree with `/orgs/stats`, while
 * only `recent_organizations` is bounded by `recent_limit` (matching `/orgs/feed`).
 * An `org_id` narrows both source views, an unknown-but-valid org zero-fills, and
 * router-style 422 validation plus the injectable `"organizationDomainOverview"`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchOrganizationDomainOverview(
  options?: OrganizationDomainOverviewOptions,
): Promise<OrganizationDomainOverview> {
  failIfEnabled("organizationDomainOverview");
  validateOrganizationDomainOverviewArgs(options);
  return delay(
    deriveOrganizationDomainOverview(
      ORGANIZATIONS,
      ORGANIZATION_MEMBERS,
      USERS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative user/community metrics (C337) derived from the same user/
 * organization/member seeds as the live `/users/stats` endpoint. Router-style
 * 422 validation for a malformed org id, a zero-filled membership breakdown for
 * an unknown (well-formed) org while user totals stay global, and the
 * `"userStats"` failure domain keep error/empty states at parity with live mode.
 */
export async function fetchUserStats(options?: UserStatsOptions): Promise<UserStats> {
  failIfEnabled("userStats");
  validateUserStatsArgs(options);
  return delay(
    deriveUserStats(
      { users: USERS, organizations: ORGANIZATIONS, members: ORGANIZATION_MEMBERS, now: REFERENCE_NOW },
      options,
    ),
  );
}

/**
 * Authoritative account feed (C341) derived from the same user/organization/
 * member seeds as the live `/users/feed` endpoint. Router-style 422 validation
 * for a malformed org id / out-of-range limit, an org scope that narrows only
 * membership counts while the account list stays global, and the `"userFeed"`
 * failure domain keep error/empty states at parity with live mode.
 */
export async function fetchUserFeed(options?: UserFeedOptions): Promise<UserFeed> {
  failIfEnabled("userFeed");
  validateUserFeedArgs(options);
  return delay(
    deriveUserFeed(USERS, ORGANIZATIONS, ORGANIZATION_MEMBERS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative user-domain dashboard snapshot (C550 follow-up) derived from the
 * same user/organization/member seeds as the live `/users/overview` endpoint.
 * Whole-scope totals, zero-filled role/per-organization breakdowns and recency
 * agree with `/users/stats`, while only `recent_users` is bounded by
 * `recent_limit` (matching `/users/feed`). An `org_id` narrows both source views,
 * an unknown-but-valid org zero-fills memberships, and router-style 422
 * validation plus the injectable `"userDomainOverview"` failure domain keep
 * error and empty states at parity with live mode.
 */
export async function fetchUserDomainOverview(
  options?: UserDomainOverviewOptions,
): Promise<UserDomainOverview> {
  failIfEnabled("userDomainOverview");
  validateUserDomainOverviewArgs(options);
  return delay(
    deriveUserDomainOverview(
      USERS,
      ORGANIZATIONS,
      ORGANIZATION_MEMBERS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative user/account calendar (C462 follow-up) derived from the same
 * user/organization/member seeds as the live `/users/calendar` endpoint, reusing
 * the account-feed and community-stats projections so the three views cannot
 * drift. Every active UTC day carries a zero-filled avatar-coverage breakdown,
 * the whole-scope `total`/`total_users`/`total_memberships` and `by_avatar` are
 * counted before the bounded `limit` page, and an `org_id` narrows only the
 * membership total. Router-style 422 validation for a malformed org id or
 * out-of-range limit and the injectable `"userCalendar"` failure domain keep
 * error/empty states at parity with live mode.
 */
export async function fetchUserCalendar(options?: UserCalendarOptions): Promise<UserCalendar> {
  failIfEnabled("userCalendar");
  validateUserCalendarArgs(options);
  return delay(
    deriveUserCalendar(
      USERS,
      ORGANIZATIONS,
      ORGANIZATION_MEMBERS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative single-organization overview (C226) derived from the same
 * auth/project seeds as the live `/orgs/{id}/overview` endpoint. Router-style
 * 422 validation for a malformed id / out-of-range recent limit, a normalized
 * 404-to-`undefined` for an unknown organization and the
 * `"organizationOverview"` failure domain keep error and empty states at parity
 * with live mode.
 */
export async function fetchOrganizationOverview(
  orgId: string,
  options?: OrganizationOverviewOptions,
): Promise<OrganizationOverview | undefined> {
  failIfEnabled("organizationOverview");
  validateOrganizationOverviewArgs(orgId, options);
  if (!ORGANIZATIONS.some((org) => org.id === orgId)) {
    return delay(undefined);
  }
  return delay(
    deriveOrganizationOverview(
      orgId,
      { organizations: ORGANIZATIONS, members: ORGANIZATION_MEMBERS, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    ),
  );
}

/**
 * Authoritative single-user overview (C262 follow-up) derived from the same
 * auth/project/conversation/comment/presence seeds as the live
 * `/users/{id}/overview` endpoint. Router-style 422 validation for a malformed
 * id / out-of-range recent limit, a normalized 404-to-`undefined` for an unknown
 * user and the injectable `"userOverview"` failure domain keep error and empty
 * states at parity with live mode.
 */
export async function fetchUserOverview(
  userId: string,
  options?: UserOverviewOptions,
): Promise<UserOverview | undefined> {
  failIfEnabled("userOverview");
  validateUserOverviewArgs(userId, options);
  if (!USERS.some((user) => user.id === userId)) {
    return delay(undefined);
  }
  return delay(
    deriveUserOverview(
      userId,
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
    ),
  );
}

/**
 * Authoritative single-membership overview (C266 follow-up) derived from the same
 * auth/project/conversation/comment/presence seeds as the live
 * `/orgs/{org}/members/{user}/overview` endpoint. Router-style 422 validation for
 * a malformed org/user id / out-of-range recent limit, a normalized 404-to-
 * `undefined` for an unknown org/user/membership and the injectable
 * `"membershipOverview"` failure domain keep error and empty states at parity
 * with live mode.
 */
export async function fetchMembershipOverview(
  orgId: string,
  userId: string,
  options?: MembershipOverviewOptions,
): Promise<MembershipOverview | undefined> {
  failIfEnabled("membershipOverview");
  validateMembershipOverviewArgs(orgId, userId, options);
  if (!ORGANIZATIONS.some((org) => org.id === orgId)) return delay(undefined);
  if (!USERS.some((user) => user.id === userId)) return delay(undefined);
  if (!ORGANIZATION_MEMBERS.some((member) => member.org_id === orgId && member.user_id === userId)) {
    return delay(undefined);
  }
  return delay(
    deriveMembershipOverview(
      orgId,
      userId,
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
    ),
  );
}

/**
 * Authoritative membership feed derived from the same organization/user/
 * membership seeds as the live `/memberships/feed` endpoint. Router-style 422
 * validation for a malformed org id / invalid role / out-of-range limit, an
 * empty page for an unknown-but-valid org and the `"membershipFeed"` failure
 * domain keep error and empty states at parity with live mode.
 */
export async function fetchMembershipFeed(
  options?: MembershipFeedOptions,
): Promise<MembershipFeed> {
  failIfEnabled("membershipFeed");
  validateMembershipFeedArgs(options);
  return delay(
    deriveMembershipFeed(
      {
        organizations: ORGANIZATIONS,
        users: USERS,
        members: ORGANIZATION_MEMBERS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative membership statistics (C361) derived from the same organization/
 * membership seeds as the live `/memberships/stats` endpoint. Router-style 422
 * validation for a malformed org id / invalid role, a zero-filled snapshot for
 * an unknown-but-valid org and the `"membershipStats"` failure domain keep
 * error/empty states at parity with live mode.
 */
export async function fetchMembershipStats(
  options?: MembershipStatsOptions,
): Promise<MembershipStats> {
  failIfEnabled("membershipStats");
  validateMembershipStatsArgs(options);
  return delay(
    deriveMembershipStats(
      { organizations: ORGANIZATIONS, members: ORGANIZATION_MEMBERS, now: REFERENCE_NOW },
      options,
    ),
  );
}

/**
 * Authoritative membership-domain overview (C564 follow-up) derived from the same
 * organization/user/member seeds as the live `/memberships/overview` endpoint.
 * The whole-scope totals, zero-filled breakdowns and recency agree with
 * `/memberships/stats`, while only `recent_memberships` is bounded by
 * `recent_limit` (matching `/memberships/feed`). Router-style 422 validation, an
 * unknown-but-valid org zero-filling the snapshot (matching both source views)
 * and the injectable `"membershipDomainOverview"` failure keep error and empty
 * states at parity.
 */
export async function fetchMembershipDomainOverview(
  options?: MembershipDomainOverviewOptions,
): Promise<MembershipDomainOverview> {
  failIfEnabled("membershipDomainOverview");
  validateMembershipDomainOverviewArgs(options);
  return delay(
    deriveMembershipDomainOverview(
      {
        organizations: ORGANIZATIONS,
        users: USERS,
        members: ORGANIZATION_MEMBERS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative membership calendar (C439) derived from the same organization/
 * user/membership stores as the live `/memberships/calendar` endpoint. The feed
 * derivation is shared with `/memberships/feed`, so the two views cannot drift.
 * Router-style 422 validation for a malformed org id / invalid role / out-of-range
 * limit, a zero-filled calendar for an unknown-but-valid org scope (matching the
 * feed) and the `"membershipCalendar"` failure domain keep error and empty states
 * at parity with live.
 */
export async function fetchMembershipCalendar(
  options?: MembershipCalendarOptions,
): Promise<MembershipCalendar> {
  failIfEnabled("membershipCalendar");
  validateMembershipCalendarArgs(options);
  return delay(
    deriveMembershipCalendar(
      {
        organizations: ORGANIZATIONS,
        users: USERS,
        members: ORGANIZATION_MEMBERS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative organization feed (C161) derived from the same organization/
 * membership/project seeds as the live `/orgs/feed` endpoint. Router-style 422
 * validation for an out-of-range limit and the `"organizationFeed"` failure
 * domain keep error and empty states at parity with live mode.
 */
export async function fetchOrganizationFeed(
  options?: OrganizationFeedOptions,
): Promise<OrganizationFeed> {
  failIfEnabled("organizationFeed");
  validateOrganizationFeedArgs(options);
  return delay(
    deriveOrganizationFeed(ORGANIZATIONS, ORGANIZATION_MEMBERS, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative organization calendar (C458 follow-up) derived from the same
 * organization/membership/project seeds as the live `/orgs/calendar` endpoint.
 * Every active UTC day carries a zero-filled active/empty adoption breakdown
 * and the whole-scope `total`/`total_organizations` are counted before the
 * bounded `limit` page. Router-style 422 validation for an out-of-range limit
 * and the injectable `"organizationCalendar"` failure domain keep error and
 * empty states at parity with live mode.
 */
export async function fetchOrganizationCalendar(
  options?: OrganizationCalendarOptions,
): Promise<OrganizationCalendar> {
  failIfEnabled("organizationCalendar");
  validateOrganizationCalendarArgs(options);
  return delay(
    deriveOrganizationCalendar(
      ORGANIZATIONS,
      ORGANIZATION_MEMBERS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative production-pipeline metrics (C73) derived from the same three
 * chain seeds as the live `/pipelines/stats` endpoint. Router-style 422 for a
 * malformed project id, a normalized 404 for an unknown project scope and the
 * `"pipelineStats"` failure domain keep error and empty states at parity with
 * live mode.
 */
export async function fetchPipelineStats(
  options?: PipelineStatsOptions,
): Promise<PipelineStats> {
  failIfEnabled("pipelineStats");
  validatePipelineStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(derivePipelineStats(PIPELINE_CHAINS, REFERENCE_NOW, options));
}

/**
 * Authoritative production-pipeline feed (C177) derived from the same three
 * chain/project seeds as the live `/pipelines/feed` endpoint. Router-style 422
 * validation (project id / kind / limit), a normalized 404 for an unknown
 * project scope and the `"pipelineFeed"` failure domain keep error and empty
 * states at parity with live mode.
 */
export async function fetchPipelineFeed(
  options?: PipelineFeedOptions,
): Promise<PipelineFeed> {
  failIfEnabled("pipelineFeed");
  validatePipelineFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(derivePipelineFeed(PIPELINE_CHAINS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative production-pipeline calendar (C446 follow-up) derived from the
 * same chain/project seeds as the live `/pipelines/calendar` endpoint. Every
 * active UTC day carries a zero-filled training/shot/splat breakdown and the
 * whole-scope `total`/`total_chains` are counted before the bounded `limit`
 * page. Router-style 422 validation (project id / kind / limit), a normalized
 * 404 for an unknown project scope and the injectable `"pipelineCalendar"`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchPipelineCalendar(
  options?: PipelineCalendarOptions,
): Promise<PipelineCalendar> {
  failIfEnabled("pipelineCalendar");
  validatePipelineCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(derivePipelineCalendar(PIPELINE_CHAINS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative pipeline-domain overview (C466 follow-up) derived from the same
 * chain/project seeds as the live `/pipelines/overview` endpoint. Whole-scope
 * counts and zero-filled breakdowns agree with `/pipelines/stats` while only
 * `recent_chains` is bounded by `recent_limit` (matching `/pipelines/feed`).
 * Router-style 422 validation, a normalized 404 for an unknown project scope
 * and the injectable `"pipelineOverview"` failure domain keep error and empty
 * states at parity with live mode.
 */
export async function fetchPipelineOverview(
  options?: PipelineOverviewOptions,
): Promise<PipelineOverview> {
  failIfEnabled("pipelineOverview");
  validatePipelineOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(derivePipelineOverview(PIPELINE_CHAINS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative single-chain overview (C234 follow-up) derived from the same
 * chain/job/asset/project stores as the live `/pipelines/{id}/overview`
 * endpoint. Router-style 422 validation (chain id / recent limit), an unknown
 * chain resolving to `undefined` (matching the live 404-to-undefined detail
 * mapping) and the injectable `"chainOverview"` failure domain keep error and
 * empty states at parity with live mode.
 */
export async function fetchChainOverview(
  chainId: string,
  options?: ChainOverviewOptions,
): Promise<ChainOverview | undefined> {
  failIfEnabled("chainOverview");
  validateChainOverviewArgs(chainId, options);
  if (!PIPELINE_CHAINS.some((chain) => chain.id === chainId)) return delay(undefined);
  return delay(
    deriveChainOverview(
      chainId,
      {
        chains: PIPELINE_CHAINS,
        jobs: JOBS,
        assets: ASSETS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative asset-lineage metrics (C77) derived from the same relationship
 * and asset seeds as the live `/lineage/stats` endpoint. Router-style 422 for a
 * malformed project id, a normalized 404 for an unknown project scope and the
 * `"lineageStats"` failure domain keep error and empty states at parity with
 * live mode.
 */
export async function fetchLineageStats(
  options?: LineageStatsOptions,
): Promise<LineageStats> {
  failIfEnabled("lineageStats");
  validateLineageStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveLineageStats(ASSET_RELATIONSHIPS, ASSETS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative asset lineage feed (C157) derived from the same relationship/
 * asset/project seeds as the live `/lineage/feed` endpoint. Router-style 422
 * validation, a normalized 404 for an unknown project scope and the
 * `"lineageFeed"` failure domain keep error and empty states at parity.
 */
export async function fetchLineageFeed(
  options?: LineageFeedOptions,
): Promise<LineageFeed> {
  failIfEnabled("lineageFeed");
  validateLineageFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveLineageFeed(ASSET_RELATIONSHIPS, ASSETS, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative lineage-domain overview (C525) derived from the same
 * relationship/asset/project seeds as the live `/lineage/overview` endpoint.
 * Whole-scope totals, zero-filled breakdowns and recency agree with
 * `/lineage/stats`, while only `recent_relationships` is bounded by
 * `recent_limit` (matching `/lineage/feed`). Router-style 422 validation, a
 * normalized 404 for an unknown project scope and the injectable
 * `"lineageDomainOverview"` failure domain keep error and empty states at parity.
 */
export async function fetchLineageDomainOverview(
  options?: LineageDomainOverviewOptions,
): Promise<LineageDomainOverview> {
  failIfEnabled("lineageDomainOverview");
  validateLineageDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveLineageDomainOverview(
      ASSET_RELATIONSHIPS,
      ASSETS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative asset lineage calendar (C430) derived from the same relationship/
 * asset/project seeds as the live `/lineage/calendar` endpoint. Router-style 422
 * validation (project id / limit), a normalized 404 for an unknown project scope
 * and the `"lineageCalendar"` failure domain keep error and empty states at parity.
 */
export async function fetchLineageCalendar(
  options?: LineageCalendarOptions,
): Promise<LineageCalendar> {
  failIfEnabled("lineageCalendar");
  validateLineageCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveLineageCalendar(ASSET_RELATIONSHIPS, ASSETS, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative single-relationship overview (C258 follow-up) derived from the
 * same relationship/asset/project seeds as the live `/lineage/{id}/overview`
 * endpoint. Router-style 422 validation (relationship id + recent limit), an
 * unknown relationship resolving to `undefined` (matching the live 404-to-
 * undefined detail mapping) and the injectable `"lineageOverview"` failure
 * domain keep error and empty states at parity with live mode.
 */
export async function fetchLineageOverview(
  relationshipId: string,
  options?: LineageOverviewOptions,
): Promise<LineageOverview | undefined> {
  failIfEnabled("lineageOverview");
  validateLineageOverviewArgs(relationshipId, options);
  const canonical = ASSET_RELATIONSHIPS.filter((rel) =>
    ASSETS.some((asset) => asset.id === rel.from_asset_id && asset.status !== "deleted"),
  );
  if (!canonical.some((rel) => rel.id === relationshipId)) return delay(undefined);
  return delay(
    deriveLineageOverview(
      relationshipId,
      { relationships: ASSET_RELATIONSHIPS, assets: ASSETS, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    ),
  );
}

/**
 * Authoritative collaboration metrics (C81) derived from the same presence and
 * comment seeds as the live `/collaboration/stats` endpoint. Router-style 422
 * validation, a normalized 404 for an unknown project scope and the
 * `"collaborationStats"` failure domain keep error and empty states at parity
 * with live mode.
 */
export async function fetchCollaborationStats(
  options?: CollaborationStatsOptions,
): Promise<CollaborationStats> {
  failIfEnabled("collaborationStats");
  validateCollaborationStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveCollaborationStats(PRESENCE, COMMENTS, REFERENCE_NOW, options));
}

/**
 * Authoritative collaboration feed (C197) derived from the same presence and
 * comment seeds as the live `/collaboration/feed` endpoint. Router-style 422
 * validation (project id / signal / limit), a normalized 404 for an unknown
 * project scope and the `"collaborationFeed"` failure domain keep error and
 * empty states at parity with live mode.
 */
export async function fetchCollaborationFeed(
  options?: CollaborationFeedOptions,
): Promise<CollaborationFeed> {
  failIfEnabled("collaborationFeed");
  validateCollaborationFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveCollaborationFeed(PRESENCE, COMMENTS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative collaboration-domain overview (C529) derived from the same
 * presence/comment/project seeds as the live `/collaboration/overview` endpoint.
 * Whole-scope totals, zero-filled breakdowns and recency agree with
 * `/collaboration/stats`, while only `recent_signals` is bounded by
 * `recent_limit` (matching `/collaboration/feed`). Router-style 422 validation, a
 * normalized 404 for an unknown project scope and the injectable
 * `"collaborationDomainOverview"` failure domain keep error and empty states at
 * parity.
 */
export async function fetchCollaborationDomainOverview(
  options?: CollaborationDomainOverviewOptions,
): Promise<CollaborationDomainOverview> {
  failIfEnabled("collaborationDomainOverview");
  validateCollaborationDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveCollaborationDomainOverview(
      PRESENCE,
      COMMENTS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative collaboration calendar (C454 follow-up) derived from the same
 * presence/comment/project seeds as the live `/collaboration/calendar` endpoint.
 * Every active UTC day carries a zero-filled presence/comment breakdown and the
 * whole-scope `total`/`total_signals` are counted before the bounded `limit`
 * page. Router-style 422 validation (project id / signal / limit), a normalized
 * 404 for an unknown project scope and the injectable `"collaborationCalendar"`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchCollaborationCalendar(
  options?: CollaborationCalendarOptions,
): Promise<CollaborationCalendar> {
  failIfEnabled("collaborationCalendar");
  validateCollaborationCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveCollaborationCalendar(PRESENCE, COMMENTS, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative single collaboration-signal overview (C294 follow-up) derived
 * from the same presence/comment/project seeds as the live
 * `/collaboration/{signal_key}/overview` endpoint. Router-style 422 validation
 * (composite signal key + recent limit) and a normalized 404 for a well-formed
 * key with no live signal (resolved to `undefined`, matching the live detail
 * mapping) plus the injectable `"collaborationOverview"` failure domain keep
 * error and empty states at parity.
 */
export async function fetchCollaborationOverview(
  signalKey: string,
  options?: CollaborationOverviewOptions,
): Promise<CollaborationOverview | undefined> {
  failIfEnabled("collaborationOverview");
  validateCollaborationOverviewArgs(signalKey, options);
  try {
    const overview = deriveCollaborationOverview(
      signalKey,
      {
        presences: PRESENCE,
        comments: COMMENTS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    );
    return delay(overview);
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) return delay(undefined);
    throw cause;
  }
}

/**
 * Authoritative orchestration metrics (C85) derived from the same plan/run
 * seeds as the live `/orchestration/stats` endpoint. Router-style 422
 * validation, a normalized 404 for an unknown project scope and the
 * `"orchestrationStats"` failure domain keep error and empty states at parity
 * with live mode.
 */
export async function fetchOrchestrationStats(
  options?: OrchestrationStatsOptions,
): Promise<OrchestrationStats> {
  failIfEnabled("orchestrationStats");
  validateOrchestrationStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveOrchestrationStats(ORCHESTRATION_PLANS, ORCHESTRATION_RUNS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative orchestration feed (C181) derived from the same plan/run/project
 * seeds as the live `/orchestration/feed` endpoint. Router-style 422 validation
 * (project id / kind / limit), a normalized 404 for an unknown project scope and
 * the `"orchestrationFeed"` failure domain keep error and empty states at parity
 * with live mode.
 */
export async function fetchOrchestrationFeed(
  options?: OrchestrationFeedOptions,
): Promise<OrchestrationFeed> {
  failIfEnabled("orchestrationFeed");
  validateOrchestrationFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveOrchestrationFeed(ORCHESTRATION_PLANS, ORCHESTRATION_RUNS, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative orchestration-domain overview (C470 follow-up) derived from the
 * same plan/run/project seeds as the live `/orchestration/overview` endpoint.
 * Whole-scope counts, zero-filled breakdowns and recency signals agree with
 * `/orchestration/stats`, while only `recent_items` is bounded by `recent_limit`
 * and narrowed by `kind` (matching `/orchestration/feed`). Router-style 422
 * validation, a normalized 404 for an unknown project scope and the injectable
 * `"orchestrationOverview"` failure domain keep error and empty states at parity
 * with live mode.
 */
export async function fetchOrchestrationOverview(
  options?: OrchestrationOverviewOptions,
): Promise<OrchestrationOverview> {
  failIfEnabled("orchestrationOverview");
  validateOrchestrationOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveOrchestrationOverview(
      ORCHESTRATION_PLANS,
      ORCHESTRATION_RUNS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative orchestration calendar (C434) derived from the same plan/run/
 * project seeds as the live `/orchestration/calendar` endpoint. Router-style 422
 * validation (project id / kind / limit), a normalized 404 for an unknown project
 * scope and the `"orchestrationCalendar"` failure domain keep error and empty
 * states at parity with live mode.
 */
export async function fetchOrchestrationCalendar(
  options?: OrchestrationCalendarOptions,
): Promise<OrchestrationCalendar> {
  failIfEnabled("orchestrationCalendar");
  validateOrchestrationCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveOrchestrationCalendar(ORCHESTRATION_PLANS, ORCHESTRATION_RUNS, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative single-plan overview (C238 follow-up) derived from the same
 * plan/run/project seeds as the live `/orchestration/plans/{id}/overview`
 * endpoint. Router-style 422 validation (plan id / recent limit), an unknown
 * plan resolving to `undefined` (matching the live 404-to-undefined detail
 * mapping) and the injectable `"planOverview"` failure domain keep error and
 * empty states at parity with live mode.
 */
export async function fetchPlanOverview(
  planId: string,
  options?: PlanOverviewOptions,
): Promise<PlanOverview | undefined> {
  failIfEnabled("planOverview");
  validatePlanOverviewArgs(planId, options);
  if (!ORCHESTRATION_PLANS.some((plan) => plan.plan_id === planId)) return delay(undefined);
  return delay(
    derivePlanOverview(
      planId,
      ORCHESTRATION_PLANS,
      ORCHESTRATION_RUNS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative single-run overview (C242 follow-up) derived from the same
 * run/plan/job/project seeds as the live `/orchestration/runs/{id}/overview`
 * endpoint. Router-style 422 validation (run id / recent limit), an unknown
 * run resolving to `undefined` (matching the live 404-to-undefined detail
 * mapping) and the injectable `"runOverview"` failure domain keep error and
 * empty states at parity with live mode.
 */
export async function fetchRunOverview(
  runId: string,
  options?: RunOverviewOptions,
): Promise<RunOverview | undefined> {
  failIfEnabled("runOverview");
  validateRunOverviewArgs(runId, options);
  if (!ORCHESTRATION_RUNS.some((run) => run.run_id === runId)) return delay(undefined);
  return delay(
    deriveRunOverview(
      runId,
      ORCHESTRATION_RUNS,
      ORCHESTRATION_PLANS,
      JOBS,
      PROJECTS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative workspace activity feed (C29) derived from the same asset/job/
 * comment seeds as the live endpoint. Router-style 422 validation, a 404 for an
 * unknown project scope and the `"activity"` failure domain keep error and empty
 * states at parity with live mode.
 */
export async function fetchActivity(options?: ActivityOptions) {
  failIfEnabled("activity");
  validateActivityArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveActivityFeed(ASSETS.map(withAssetOverrides), JOBS, COMMENTS, options));
}

/**
 * Authoritative activity calendar (C382 follow-up) derived by reusing the same
 * activity-feed derivation as the live `/activity/calendar` endpoint. Each event
 * is bucketed by its own UTC calendar day. Router-style 422 validation, a
 * normalized 404 for an unknown project scope and the injectable
 * `"activityCalendar"` failure domain keep error and empty states at parity.
 */
export async function fetchActivityCalendar(
  options?: ActivityCalendarOptions,
): Promise<ActivityCalendar> {
  failIfEnabled("activityCalendar");
  validateActivityCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveActivityCalendar(
      ASSETS.map(withAssetOverrides),
      JOBS,
      COMMENTS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative unified workspace timeline (C365) derived from the same
 * project/asset/job/conversation/message/comment/upload seeds as the live
 * endpoint. Router-style 422 validation, a 404 for an unknown project scope and
 * the `"timeline"` failure domain keep error and empty states at parity.
 */
export async function fetchTimeline(options?: TimelineOptions) {
  failIfEnabled("timeline");
  validateTimelineArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveTimeline(
      {
        projects: PROJECTS,
        assets: ASSETS.map(withAssetOverrides),
        jobs: JOBS,
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        comments: COMMENTS,
        uploads: UPLOADS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative timeline activity calendar (C378 follow-up) derived by reusing
 * the same timeline feed derivation as the live `/timeline/calendar` endpoint.
 * Router-style 422 validation, a normalized 404 for an unknown project scope and
 * the injectable `"timelineCalendar"` failure domain keep error and empty states
 * at parity.
 */
export async function fetchTimelineCalendar(
  options?: TimelineCalendarOptions,
): Promise<TimelineCalendar> {
  failIfEnabled("timelineCalendar");
  validateTimelineCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveTimelineCalendar(
      {
        projects: PROJECTS,
        assets: ASSETS.map(withAssetOverrides),
        jobs: JOBS,
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        comments: COMMENTS,
        uploads: UPLOADS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative timeline metrics (C369) derived by reusing the same timeline
 * feed derivation as the live `/timeline/stats` endpoint. Router-style 422
 * validation, a normalized 404 for an unknown project scope and the
 * `"timelineStats"` failure domain keep error and empty states at parity.
 */
export async function fetchTimelineStats(
  options?: TimelineStatsOptions,
): Promise<TimelineStats> {
  failIfEnabled("timelineStats");
  validateTimelineStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveTimelineStats(
      {
        projects: PROJECTS,
        assets: ASSETS.map(withAssetOverrides),
        jobs: JOBS,
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        comments: COMMENTS,
        uploads: UPLOADS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Compact authoritative timeline-domain overview (C570 follow-up) derived from
 * the same cross-domain stores as the live `/timeline/overview` endpoint, reusing
 * the `/timeline/stats` and `/timeline` projections so the three views cannot
 * drift. Whole-scope totals, zero-filled kind/project breakdowns and recency are
 * never bounded by `recent_limit` and ignore `kind`; only `recent_entries` is a
 * bounded newest-first page narrowed by `kind`. Router-style 422 validation, a
 * normalized 404 for an unknown project scope and the injectable
 * `"timelineDomainOverview"` failure domain keep error and empty states at
 * parity.
 */
export async function fetchTimelineDomainOverview(
  options?: TimelineDomainOverviewOptions,
): Promise<TimelineDomainOverview> {
  failIfEnabled("timelineDomainOverview");
  validateTimelineDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveTimelineDomainOverview(
      {
        projects: PROJECTS,
        assets: ASSETS.map(withAssetOverrides),
        jobs: JOBS,
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        comments: COMMENTS,
        uploads: UPLOADS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative single timeline-entry overview (C374 follow-up) derived by
 * reusing the same timeline feed derivation as the live
 * `/timeline/{entry_key}/overview` endpoint. Router-style 422 key/limit
 * validation, a normalized 404 for a well-formed key with no live entry
 * (resolved to `undefined`, matching the live detail mapping) and the
 * injectable `"timelineOverview"` failure domain keep error and empty states
 * at parity.
 */
export async function fetchTimelineOverview(
  entryKey: string,
  options?: TimelineOverviewOptions,
): Promise<TimelineOverview | undefined> {
  failIfEnabled("timelineOverview");
  validateTimelineOverviewArgs(entryKey, options);
  try {
    return delay(
      deriveTimelineOverview(
        entryKey,
        {
          projects: PROJECTS,
          assets: ASSETS.map(withAssetOverrides),
          jobs: JOBS,
          conversations: CONVERSATIONS,
          messages: MESSAGES,
          comments: COMMENTS,
          uploads: UPLOADS,
          now: REFERENCE_NOW,
        },
        options,
      ),
    );
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) return delay(undefined);
    throw cause;
  }
}

/**
 * Authoritative activity metrics (C89) derived by reusing the same activity-feed
 * derivation as the live `/activity/stats` endpoint. Router-style 422 validation,
 * a normalized 404 for an unknown project scope and the `"activityStats"` failure
 * domain keep error and empty states at parity with live mode.
 */
export async function fetchActivityStats(
  options?: ActivityStatsOptions,
): Promise<ActivityStats> {
  failIfEnabled("activityStats");
  validateActivityStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveActivityStats(
      ASSETS.map(withAssetOverrides),
      JOBS,
      COMMENTS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative activity-domain overview (C513 follow-up) derived from the same
 * asset/job/comment seeds as the live `/activity/overview` endpoint. Whole-scope
 * totals, the zero-filled per-kind/per-project breakdowns and recency agree with
 * `/activity/stats`, while only `recent_events` is bounded by `recent_limit`
 * (matching `/activity`). Router-style 422 validation, a normalized 404 for an
 * unknown project scope and the injectable `"activityDomainOverview"` failure
 * keep error and empty states at parity. Asset patches are consulted so the
 * snapshot agrees with `/activity` after an edit.
 */
export async function fetchActivityDomainOverview(
  options?: ActivityDomainOverviewOptions,
): Promise<ActivityDomainOverview> {
  failIfEnabled("activityDomainOverview");
  validateActivityDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveActivityDomainOverview(
      ASSETS.map(withAssetOverrides),
      JOBS,
      COMMENTS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative single activity-event overview (C290 follow-up) derived from
 * the same asset/job/comment/project seeds as the live `/activity/{id}/overview`
 * endpoint. Router-style 422 validation (event id + recent limit) and a
 * normalized 404 for a well-formed id with no live event (resolved to
 * `undefined`, matching the live detail mapping) plus the injectable
 * `"activityOverview"` failure domain keep error and empty states at parity.
 */
export async function fetchActivityOverview(
  eventId: string,
  options?: ActivityOverviewOptions,
): Promise<ActivityOverview | undefined> {
  failIfEnabled("activityOverview");
  validateActivityOverviewArgs(eventId, options);
  try {
    const overview = deriveActivityOverview(
      eventId,
      {
        assets: ASSETS.map(withAssetOverrides),
        jobs: JOBS,
        comments: COMMENTS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    );
    return delay(overview);
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) return delay(undefined);
    throw cause;
  }
}

export async function fetchProjects(): Promise<readonly Project[]> {
  failIfEnabled("projects");
  return delay(PROJECTS);
}

export async function fetchProject(projectId: string): Promise<Project | undefined> {
  failIfEnabled("projects");
  return delay(PROJECTS.find((project) => project.id === projectId));
}

export async function fetchRecentAssets(
  limit = 6,
): Promise<readonly Asset[]> {
  failIfEnabled("assets");
  const assets = ASSETS.map(withAssetOverrides)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
  return delay(assets);
}

export async function fetchAssetsByProject(projectId: string): Promise<readonly Asset[]> {
  failIfEnabled("assets");
  const assets = ASSETS.map(withAssetOverrides)
    .filter((asset) => asset.project_id === projectId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  return delay(assets);
}

export async function fetchJobs(
  projectId?: string,
  status?: Job["status"],
): Promise<readonly Job[]> {
  failIfEnabled("jobs");
  const jobs = JOBS.filter((job) => {
    if (projectId && job.project_id !== projectId) return false;
    if (status && job.status !== status) return false;
    return true;
  }).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return delay(jobs);
}

export async function fetchJobsByProject(projectId: string): Promise<readonly Job[]> {
  return fetchJobs(projectId);
}

export async function fetchProjectDetail(projectId: string): Promise<ProjectDetail | undefined> {
  failIfEnabled("projects");
  const project = PROJECTS.find((candidate) => candidate.id === projectId);
  if (!project) {
    return delay(undefined);
  }
  return delay({
    project,
    assets: ASSETS.map(withAssetOverrides)
      .filter((asset) => asset.project_id === projectId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    jobs: JOBS.filter((job) => job.project_id === projectId).sort((a, b) =>
      b.created_at.localeCompare(a.created_at),
    ),
  });
}

/**
 * Authoritative single-asset overview (C205) derived from the same stores as
 * the live `/assets/{id}/overview` endpoint. Router-style 422 validation
 * (asset id / recent_limit), a normalized 404-to-`undefined` for an unknown
 * asset and the `"assetOverview"` failure domain keep error and empty states
 * at parity with live mode.
 */
export async function fetchAssetOverview(
  assetId: string,
  options?: AssetOverviewOptions,
): Promise<AssetOverview | undefined> {
  failIfEnabled("assetOverview");
  validateAssetOverviewArgs(assetId, options);
  if (!ASSETS.some((asset) => asset.id === assetId)) {
    return delay(undefined);
  }
  return delay(
    deriveAssetOverview(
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
    ),
  );
}

/**
 * Authoritative single asset-version overview (C250) derived from the same
 * stores as the live `/assets/{id}/versions/{version}/overview` endpoint.
 * Router-style 422 validation (asset id / version / recent_limit), a normalized
 * 404-to-`undefined` for an unknown asset or version and the `"versionOverview"`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchVersionOverview(
  assetId: string,
  version: number,
  options?: VersionOverviewOptions,
): Promise<VersionOverview | undefined> {
  failIfEnabled("versionOverview");
  validateVersionOverviewArgs(assetId, version, options);
  try {
    const overview = deriveVersionOverview(
      assetId,
      version,
      {
        projects: PROJECTS,
        assets: ASSETS,
        assetVersions: ASSET_VERSIONS,
        now: REFERENCE_NOW,
      },
      options,
    );
    return delay(overview);
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) return delay(undefined);
    throw cause;
  }
}

/**
 * Authoritative single-project overview (C201) derived from the same stores as
 * the live `/projects/{id}/overview` endpoint. Router-style 422 validation
 * (project id / recent_limit), a normalized 404-to-`undefined` for an unknown
 * project and the `"projectOverview"` failure domain keep error and empty
 * states at parity with live mode.
 */
export async function fetchProjectOverview(
  projectId: string,
  options?: ProjectOverviewOptions,
): Promise<ProjectOverview | undefined> {
  failIfEnabled("projectOverview");
  validateProjectOverviewArgs(projectId, options);
  if (!PROJECTS.some((project) => project.id === projectId)) {
    return delay(undefined);
  }
  return delay(
    deriveProjectOverview(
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
    ),
  );
}

/**
 * Authoritative single-conversation overview (C209) derived from the same stores
 * as the live `/conversations/{id}/overview` endpoint. Router-style 422
 * validation (conversation id / recent_limit), a normalized 404-to-`undefined`
 * for an unknown conversation and the `"conversationOverview"` failure domain
 * keep error and empty states at parity with live mode.
 */
export async function fetchConversationOverview(
  conversationId: string,
  options?: ConversationOverviewOptions,
): Promise<ConversationOverview | undefined> {
  failIfEnabled("conversationOverview");
  validateConversationOverviewArgs(conversationId, options);
  if (!CONVERSATIONS.some((conversation) => conversation.id === conversationId)) {
    return delay(undefined);
  }
  return delay(
    deriveConversationOverview(
      conversationId,
      {
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative single-message overview (C270) derived from the same stores as
 * the live `/conversations/{id}/messages/{id}/overview` endpoint. Router-style
 * 422 validation (both ids / recent_limit), normalized 404-to-`undefined` for
 * an unknown conversation or a message absent from it, and the
 * `"messageOverview"` failure domain keep error and empty states at parity with
 * live mode.
 */
export async function fetchMessageOverview(
  conversationId: string,
  messageId: string,
  options?: MessageOverviewOptions,
): Promise<MessageOverview | undefined> {
  failIfEnabled("messageOverview");
  validateMessageOverviewArgs(conversationId, messageId, options);
  const conversation = CONVERSATIONS.find((candidate) => candidate.id === conversationId);
  if (!conversation) return delay(undefined);
  if (!MESSAGES.some((message) => message.conversation_id === conversationId && message.id === messageId)) {
    return delay(undefined);
  }
  return delay(
    deriveMessageOverview(
      conversationId,
      messageId,
      {
        conversations: CONVERSATIONS,
        messages: MESSAGES,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative single-job overview (C213) derived from the same stores as the
 * live `/jobs/{id}/overview` endpoint. Router-style 422 validation (job id /
 * recent_limit), a normalized 404-to-`undefined` for an unknown job and the
 * `"jobOverview"` failure domain keep error and empty states at parity with
 * live mode.
 */
export async function fetchJobOverview(
  jobId: string,
  options?: JobOverviewOptions,
): Promise<JobOverview | undefined> {
  failIfEnabled("jobOverview");
  validateJobOverviewArgs(jobId, options);
  if (!JOBS.some((job) => job.id === jobId)) {
    return delay(undefined);
  }
  return delay(
    deriveJobOverview(
      jobId,
      {
        jobs: JOBS,
        events: JOB_EVENTS,
        retries: JOB_RETRIES,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Authoritative single-event overview (C274) derived from the same stores as the
 * live `/jobs/{id}/events/{seq}/overview` endpoint. Router-style 422 validation
 * (job id / sequence / recent_limit), normalized 404-to-`undefined` for an
 * unknown job or a sequence absent from it, and the `"eventOverview"` failure
 * domain keep error and empty states at parity with live mode.
 */
export async function fetchEventOverview(
  jobId: string,
  seq: number,
  options?: EventOverviewOptions,
): Promise<EventOverview | undefined> {
  failIfEnabled("eventOverview");
  validateEventOverviewArgs(jobId, seq, options);
  if (!JOBS.some((job) => job.id === jobId)) return delay(undefined);
  if (!JOB_EVENTS.some((event) => event.job_id === jobId && event.seq === seq)) {
    return delay(undefined);
  }
  return delay(
    deriveEventOverview(
      jobId,
      seq,
      {
        jobs: JOBS,
        events: JOB_EVENTS,
        projects: PROJECTS,
        now: REFERENCE_NOW,
      },
      options,
    ),
  );
}

/**
 * Newest-first authoritative audit feed (C18/C20). Unknown projects resolve to
 * `undefined` (mirroring the live endpoint's 404-to-undefined mapping); the
 * `"audit"` failure domain surfaces the same normalized `ApiError` as live.
 */
export async function fetchProjectAudit(
  projectId: string,
  query?: AuditQuery,
): Promise<AuditTrail | undefined> {
  failIfEnabled("audit");
  const trail = AUDIT_TRAILS.find((entry) => entry.project_id === projectId);
  return delay(filterAuditTrail(trail, query));
}

export async function fetchProviders(): Promise<readonly Provider[]> {
  failIfEnabled("providers");
  return delay(PROVIDERS);
}

export async function fetchAssets(): Promise<readonly Asset[]> {
  failIfEnabled("assets");
  const assets = ASSETS.map(withAssetOverrides).sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  );
  return delay(assets);
}

export async function fetchAsset(assetId: string): Promise<Asset | undefined> {
  failIfEnabled("assets");
  const asset = ASSETS.find((candidate) => candidate.id === assetId);
  return delay(asset ? withAssetOverrides(asset) : undefined);
}

/**
 * Persist an asset metadata patch, mirroring `PATCH /assets/{id}` on the live
 * router. `null` tags/metadata mean "leave unchanged" and a null name is
 * rejected exactly as the backend repository does; unknown ids yield a 404 and
 * deleted assets a 400, so screens can exercise both error paths in mock mode.
 */
export async function updateAsset(assetId: string, body: AssetUpdate): Promise<Asset> {
  failIfEnabled("assets");
  const current = assetOverrides.get(assetId) ?? ASSETS.find((asset) => asset.id === assetId);
  if (!current) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Asset '${assetId}' not found.`,
    });
  }
  if (current.status === "deleted") {
    throw new ApiError({
      status: 400,
      code: "asset_deleted",
      message: `Asset '${assetId}' is deleted and cannot be updated.`,
    });
  }
  if (body.name === null) {
    throw new ApiError({
      status: 400,
      code: "invalid_request",
      message: "Asset name cannot be null.",
      details: [{ field: "name", message: "name is required and cannot be null" }],
    });
  }
  const updated: Asset = {
    ...current,
    ...(body.name !== undefined ? { name: body.name } : {}),
    ...(body.tags != null ? { tags: body.tags } : {}),
    ...(body.metadata != null ? { metadata: body.metadata } : {}),
    updated_at: new Date().toISOString(),
  };
  assetOverrides.set(assetId, updated);
  return delay(updated);
}

export async function fetchJob(jobId: string): Promise<Job | undefined> {
  failIfEnabled("jobs");
  return delay(JOBS.find((job) => job.id === jobId));
}

/**
 * Authoritative per-job execution log (C117) derived from the same `JOB_EVENTS`
 * stream as the live `/jobs/{job_id}/logs` endpoint. Router-style 422 validation,
 * a normalized detail 404 for an unknown job and the `"jobLogs"` failure domain
 * keep error and empty states at parity.
 */
export async function fetchJobLogs(
  jobId: string,
  options?: JobLogsOptions,
): Promise<JobLogFrame | undefined> {
  failIfEnabled("jobLogs");
  validateJobLogsArgs(jobId, options);
  if (!JOBS.some((job) => job.id === jobId)) return delay(undefined);
  return delay(deriveJobLogs(jobId, JOB_EVENTS.filter((event) => event.job_id === jobId), options));
}

/**
 * Authoritative recoverable job-event frame (live `GET /jobs/{job_id}/events`)
 * derived from the same `JOB_EVENTS` seeds as the log/board views. Router-style
 * 422 validation, a normalized detail 404 for an unknown job and the injectable
 * `"jobEventFrame"` failure domain keep error and empty states at parity.
 */
export async function fetchJobEventFrame(
  jobId: string,
  options?: JobEventFrameOptions,
): Promise<JobEventFrame | undefined> {
  failIfEnabled("jobEventFrame");
  validateJobEventFrameArgs(jobId, options);
  if (!JOBS.some((job) => job.id === jobId)) return delay(undefined);
  return delay(
    deriveJobEventFrame(
      jobId,
      JOB_EVENTS.filter((event) => event.job_id === jobId),
      options,
    ),
  );
}

/**
 * Authoritative dispatch queue (C121) derived from the same job seeds as the
 * live `/jobs/queue` endpoint. Router-style 422 validation, a 404 for an unknown
 * project scope and the `"jobQueue"` failure domain keep error and empty states
 * at parity with live mode.
 */
export async function fetchJobQueue(options?: JobQueueOptions): Promise<JobQueueView> {
  failIfEnabled("jobQueue");
  validateJobQueueArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveJobQueue(JOBS, REFERENCE_NOW, options));
}

/**
 * Authoritative job feed (C141) derived from the same job/project stores as the
 * live `/jobs/feed` endpoint. Router-style 422 validation, a normalized 404 for
 * an unknown project scope and the `"jobFeed"` failure domain keep error and
 * empty states at parity with live mode.
 */
export async function fetchJobFeed(options?: JobFeedOptions): Promise<JobFeed> {
  failIfEnabled("jobFeed");
  validateJobFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveJobFeed(JOBS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative job-domain overview (C479 follow-up) derived from the same
 * job/project seeds as the live `/jobs/overview` endpoint. Whole-scope counts
 * and zero-filled breakdowns agree with `/jobs/stats` while only
 * `recent_jobs` is bounded by `recent_limit` (matching `/jobs/feed`).
 * Router-style 422 validation, a normalized 404 for an unknown project scope
 * and the injectable `"jobDomainOverview"` failure domain keep error and empty
 * states at parity with live mode.
 */
export async function fetchJobDomainOverview(
  options?: JobDomainOverviewOptions,
): Promise<JobDomainOverview> {
  failIfEnabled("jobDomainOverview");
  validateJobDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveJobDomainOverview(JOBS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative job calendar (C386 follow-up) derived by reusing the same
 * job-feed derivation as the live `/jobs/calendar` endpoint. Each job is bucketed
 * by its own UTC calendar day. Router-style 422 validation, a normalized 404 for
 * an unknown project scope and the injectable `"jobCalendar"` failure domain
 * keep error and empty states at parity.
 */
export async function fetchJobCalendar(
  options?: JobCalendarOptions,
): Promise<JobCalendar> {
  failIfEnabled("jobCalendar");
  validateJobCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveJobCalendar(JOBS, PROJECTS, REFERENCE_NOW, options));
}

export async function fetchProvider(providerId: string): Promise<Provider | undefined> {
  failIfEnabled("providers");
  return delay(PROVIDERS.find((provider) => provider.id === providerId));
}

/**
 * Authoritative single-provider overview (C217) derived from the same provider
 * and operation-catalog stores as the live `/providers/{id}/overview` endpoint.
 * A normalized 404-to-`undefined` for an unknown provider and the injectable
 * `"providerOverview"` failure domain keep error and empty states at parity
 * with live mode.
 */
export async function fetchProviderOverview(
  providerId: string,
): Promise<ProviderOverview | undefined> {
  failIfEnabled("providerOverview");
  if (!PROVIDERS.some((provider) => provider.id === providerId)) {
    return delay(undefined);
  }
  return delay(
    deriveProviderOverview(providerId, PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW),
  );
}


export async function fetchWorkflowTemplates(projectId?: string): Promise<readonly Asset[]> {
  failIfEnabled("assets");
  const templates = ASSETS.map(withAssetOverrides).filter((asset) => {
    if (asset.type !== "resource") return false;
    const meta = asset.metadata ?? {};
    if (meta["template"] !== true) return false;
    if (projectId && asset.project_id !== projectId) return false;
    return true;
  }).sort((a, b) => a.name.localeCompare(b.name));
  return delay(templates);
}

/**
 * Authoritative engine export paths for a project (C14 follow-up), derived
 * from the same asset/project seeds as the live `/projects/{id}/exports`
 * endpoint. Asset patches are consulted so edits stay in sync. Router-style
 * UUID validation, a normalized 404 for an unknown project and the injectable
 * `"projectExports"` failure domain keep error states at parity with live mode.
 */
export async function fetchProjectExports(projectId: string): Promise<readonly ExportRow[]> {
  failIfEnabled("projectExports");
  validateExportProjectArgs(projectId);
  return delay(
    deriveProjectExports(projectId, {
      assets: ASSETS.map(withAssetOverrides),
      projects: PROJECTS,
    }),
  );
}

/**
 * Authoritative engine export paths for one asset (C14 follow-up), derived
 * from the same seeds as the live `/assets/{id}/exports` endpoint. An unknown
 * asset resolves to `undefined` (mirroring the live 404-to-undefined mapping);
 * router-style UUID validation and the injectable `"assetExports"` failure
 * domain keep error states at parity with live mode.
 */
export async function fetchAssetExports(
  assetId: string,
): Promise<readonly ExportRow[] | undefined> {
  failIfEnabled("assetExports");
  validateExportAssetArgs(assetId);
  return delay(
    deriveAssetExports(assetId, {
      assets: ASSETS.map(withAssetOverrides),
      projects: PROJECTS,
    }),
  );
}

/** Static operation catalog (pipeline stages 1-9). */
export async function fetchOperations(): Promise<OperationCatalog> {
  failIfEnabled("operations");
  return delay(OPERATION_CATALOG);
}

/**
 * Deterministic authoritative operation feed (C189) derived from the same
 * catalog seeds as the live `/operations/feed` endpoint. Router-style 422
 * validation (streaming / provider_id / limit) and the `"operationFeed"`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchOperationFeed(options?: OperationFeedOptions): Promise<OperationFeed> {
  failIfEnabled("operationFeed");
  validateOperationFeedArgs(options);
  return delay(deriveOperationFeed(OPERATION_CATALOG.operations ?? [], REFERENCE_NOW, options));
}

/**
 * Authoritative catalog metrics (C65) derived from the same operation catalog
 * as the live `/operations/stats` endpoint. There are no query parameters, so
 * only the `"operationStats"` failure domain can make this query fail.
 */
export async function fetchOperationStats(): Promise<OperationStats> {
  failIfEnabled("operationStats");
  return delay(deriveOperationStats(OPERATION_CATALOG.operations ?? [], REFERENCE_NOW));
}

/**
 * Authoritative operation-catalog dashboard snapshot (C537 follow-up) derived
 * from the same catalog seeds as the live `/operations/overview` endpoint.
 * Whole-scope totals and deterministic asset-type breakdowns agree with
 * `/operations/stats`, while only `operations` is bounded by `limit` (matching
 * `/operations/feed`). Router-style 422 validation (streaming / provider_id /
 * limit) and the injectable `"operationDomainOverview"` failure domain keep
 * error and empty states at parity with live mode.
 */
export async function fetchOperationDomainOverview(
  options?: OperationDomainOverviewOptions,
): Promise<OperationDomainOverview> {
  failIfEnabled("operationDomainOverview");
  validateOperationDomainOverviewArgs(options);
  return delay(
    deriveOperationDomainOverview(OPERATION_CATALOG.operations ?? [], REFERENCE_NOW, options),
  );
}

/**
 * Authoritative per-operation execution metrics (C345) derived from the same
 * job seeds as the live `/operations/{id}/stats` endpoint. The operation id is
 * validated against the catalog (404 for an unknown operation), an optional
 * project scope uses router-style 422 validation and an unknown-project 404,
 * and the `"operationExecutionStats"` failure domain keeps error and empty states
 * at parity with live mode.
 */
export async function fetchOperationExecutionStats(
  operationId: string,
  options?: OperationExecutionStatsOptions,
): Promise<OperationExecutionStats> {
  failIfEnabled("operationExecutionStats");
  if (!(OPERATION_CATALOG.operations ?? []).some((operation) => operation.id === operationId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Operation '${operationId}' not found.`,
    });
  }
  validateOperationExecutionStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveOperationExecutionStats(operationId, JOBS, REFERENCE_NOW, options));
}

/**
 * Authoritative per-operation job feed (C349) derived from the same job/project
 * stores as the live `/operations/{id}/jobs` endpoint. The operation id is
 * validated against the catalog (404 for an unknown operation), an optional
 * project scope uses router-style 422 validation and an unknown-project 404, and
 * the injectable `"operationJobFeed"` failure domain keeps error and empty states
 * at parity with live mode.
 */
export async function fetchOperationJobFeed(
  operationId: string,
  options?: OperationJobFeedOptions,
): Promise<OperationJobFeed> {
  failIfEnabled("operationJobFeed");
  if (!(OPERATION_CATALOG.operations ?? []).some((operation) => operation.id === operationId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Operation '${operationId}' not found.`,
    });
  }
  validateOperationJobFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveOperationJobFeed(operationId, JOBS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative single-operation overview (C230 follow-up) derived from the same
 * catalog/provider stores as the live `/operations/{id}/overview` endpoint. An
 * unknown operation resolves to `undefined`, matching the live 404-to-undefined
 * detail mapping, and the injectable `"operationOverview"` failure domain keeps
 * error and empty states at parity with live mode.
 */
export async function fetchOperationOverview(
  operationId: string,
): Promise<OperationOverview | undefined> {
  failIfEnabled("operationOverview");
  if (!(OPERATION_CATALOG.operations ?? []).some((operation) => operation.id === operationId)) {
    return delay(undefined);
  }
  return delay(deriveOperationOverview(operationId, PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW));
}

/**
 * Authoritative single-capability overview (C298 follow-up) derived from the
 * same provider/catalog stores as the live `/capabilities/{id}/overview`
 * endpoint. A capability is known when the catalog or any provider advertises
 * it; unknown capabilities resolve to `undefined`, matching the live 404 detail
 * mapping. The injectable `"capabilityOverview"` failure domain keeps error and
 * empty states at parity with live mode.
 */
export async function fetchCapabilityOverview(
  operationId: string,
): Promise<CapabilityOverview | undefined> {
  failIfEnabled("capabilityOverview");
  if (!isKnownCapability(operationId, PROVIDERS, OPERATION_CATALOG)) {
    return delay(undefined);
  }
  return delay(deriveCapabilityOverview(operationId, PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW));
}

/**
 * Authoritative catalog metrics (C310) derived from the same provider/catalog
 * stores as the live `/capabilities/stats` endpoint. There are no query
 * parameters, so only the injectable `"capabilityStats"` failure domain can
 * make this query fail.
 */
export async function fetchCapabilityStats(): Promise<CapabilityStats> {
  failIfEnabled("capabilityStats");
  return delay(deriveCapabilityStats(PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW));
}

/**
 * Authoritative capability feed (C315 follow-up) derived from the same
 * provider/catalog stores as the live `/capabilities/feed` endpoint. Router-style
 * 422 validation (location / status / limit) and the `"capabilityFeed"` failure
 * domain keep error and empty states at parity with live mode.
 */
export async function fetchCapabilityFeed(
  options?: CapabilityFeedOptions,
): Promise<CapabilityFeed> {
  failIfEnabled("capabilityFeed");
  validateCapabilityFeedArgs(options);
  return delay(deriveCapabilityFeed(PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW, options));
}

/**
 * Authoritative capability-domain dashboard snapshot (C545 follow-up) derived
 * from the same catalog/provider seeds as the live `/capabilities/overview`
 * endpoint. Whole-scope totals and zero-filled health/location breakdowns agree
 * with `/capabilities/stats`, while only `capabilities` is bounded by `limit`
 * (matching `/capabilities/feed`). Both filters narrow the source views
 * identically. Router-style 422 validation (including the tighter 1..50 page
 * bound) and the injectable `"capabilityDomainOverview"` failure domain keep
 * error and empty states at parity with live mode.
 */
export async function fetchCapabilityDomainOverview(
  options?: CapabilityDomainOverviewOptions,
): Promise<CapabilityDomainOverview> {
  failIfEnabled("capabilityDomainOverview");
  validateCapabilityDomainOverviewArgs(options);
  return delay(
    deriveCapabilityDomainOverview(PROVIDERS, OPERATION_CATALOG, REFERENCE_NOW, options),
  );
}

/** Flattened capability rows, optionally filtered to one operation id. */
export async function fetchCapabilities(operationId?: string): Promise<readonly CapabilityMatch[]> {
  failIfEnabled("capabilities");
  const matches: CapabilityMatch[] = [];
  for (const provider of PROVIDERS) {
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
  return delay(matches);
}

/** Conversations for a project, newest activity first. */
export async function fetchConversations(projectId: string): Promise<readonly Conversation[]> {
  failIfEnabled("conversations");
  const conversations = CONVERSATIONS.filter(
    (conversation) => conversation.project_id === projectId,
  ).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return delay(conversations);
}

export async function fetchConversation(
  conversationId: string,
): Promise<Conversation | undefined> {
  failIfEnabled("conversations");
  return delay(CONVERSATIONS.find((conversation) => conversation.id === conversationId));
}

/** Messages in a conversation, oldest first so a chat transcript reads naturally. */
export async function fetchMessages(
  conversationId: string,
  limit?: number,
): Promise<readonly Message[]> {
  failIfEnabled("messages");
  let messages = [...MESSAGES, ...sentMessages]
    .filter((message) => message.conversation_id === conversationId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  if (limit !== undefined) messages = messages.slice(-limit);
  return delay(messages);
}

/**
 * Persist a message with an authoritative, UUID-shaped id and surface it on
 * subsequent `fetchMessages` calls, mirroring the live conversations POST.
 */
export async function sendMessage(
  conversationId: string,
  body: MessageCreate,
): Promise<Message> {
  failIfEnabled("messages");
  const message: Message = {
    id: `0b5c1e2a-7000-4000-8000-${String(nextMessageSeq++).padStart(12, "0")}`,
    conversation_id: conversationId,
    role: body.role ?? "user",
    content: body.content,
    status: "complete",
    ...(body.attachments ? { attachments: body.attachments } : {}),
    ...(body.operation_id !== undefined ? { operation_id: body.operation_id } : {}),
    created_at: new Date().toISOString(),
  };
  sentMessages.push(message);
  return delay(message);
}

/**
 * Simulated stream: emits `message_start` → `delta` → `message_complete` in
 * sequence order (or a single `error` frame when the `stream` domain fails),
 * with `seq` continuing from the resume cursor. `close` cancels pending timers
 * so no events leak after teardown.
 */
export function openConversationStream(
  _conversationId: string,
  resumeFrom?: number,
): ConversationStream {
  const listeners = new Set<(event: StreamEvent) => void>();
  const timers: Array<ReturnType<typeof setTimeout>> = [];
  let closed = false;
  const start = resumeFrom ?? 0;
  const messageId = "0b5c1e2a-7000-4000-8000-000000000001";
  const failing = activeFailures.has("stream") || activeFailures.has("*");
  const events: StreamEvent[] = failing
    ? [{ type: "error", message_id: messageId, seq: start + 1, error: "Mock stream failure" }]
    : [
        { type: "message_start", message_id: messageId, seq: start + 1 },
        { type: "delta", message_id: messageId, seq: start + 2, delta: "Acknowledged. " },
        { type: "delta", message_id: messageId, seq: start + 3, delta: "Working on it…" },
        { type: "message_complete", message_id: messageId, seq: start + 4 },
      ];

  events.forEach((event, index) => {
    timers.push(
      setTimeout(
        () => {
          if (closed) return;
          for (const handler of listeners) handler(event);
        },
        env.mockLatencyMs * (index + 1),
      ),
    );
  });

  return {
    onEvent(handler) {
      listeners.add(handler);
      return () => listeners.delete(handler);
    },
    close() {
      closed = true;
      for (const timer of timers) clearTimeout(timer);
      listeners.clear();
    },
  };
}

/**
 * Dev-local auth lifecycle (C726 follow-up). Sessions are kept separate from the
 * deterministic seed arrays so login/refresh/logout never mutate shared fixtures.
 * Refresh consumes the old pair before yielding, giving concurrent replay exactly
 * one winner just like the backend's compare-and-delete rotation.
 */
const MOCK_DEV_PASSWORD = "studio-dev";
const MOCK_ACCESS_TTL_SECONDS = 60 * 60;
const MOCK_ACCESS_TTL_MS = MOCK_ACCESS_TTL_SECONDS * 1_000;
const MOCK_REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1_000;

interface MockAuthSession {
  userId: User["id"];
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: number;
  refreshExpiresAt: number;
}

const mockAuthSessions = new Set<MockAuthSession>();
let activeMockAuthSession: MockAuthSession | null = null;
let nextMockAuthSession = 1;

function mockAuthError(code: string, message: string): ApiError {
  return new ApiError({ status: 401, code, message });
}

function mockValidationError(message: string): ApiError {
  return new ApiError({ status: 422, code: "validation_error", message });
}

function issueMockAuthSession(user: User): MockAuthSession {
  const sequence = nextMockAuthSession++;
  const now = Date.now();
  const session: MockAuthSession = {
    userId: user.id,
    accessToken: `mock-access-${sequence}`,
    refreshToken: `mock-refresh-${sequence}`,
    accessExpiresAt: now + MOCK_ACCESS_TTL_MS,
    refreshExpiresAt: now + MOCK_REFRESH_TTL_MS,
  };
  mockAuthSessions.add(session);
  return session;
}

/** Restore the deterministic, signed-in dev-local fixture after auth writes. */
export function resetMockAuth(): void {
  mockAuthSessions.clear();
  activeMockAuthSession = null;
  nextMockAuthSession = 1;
  activeMockAuthSession = issueMockAuthSession(CURRENT_USER);
}

resetMockAuth();

function requireActiveMockAuthSession(): { session: MockAuthSession; user: User } {
  const session = activeMockAuthSession;
  if (!session || !mockAuthSessions.has(session)) {
    throw mockAuthError("invalid_token", "Invalid access token.");
  }
  if (Date.now() >= session.accessExpiresAt) {
    throw mockAuthError("token_expired", "Access token has expired.");
  }
  const user = USERS.find((candidate) => candidate.id === session.userId);
  if (!user) throw mockAuthError("invalid_token", "Invalid access token.");
  // Session reads fail closed when the paired refresh half is gone or expired;
  // only POST /auth/refresh may rotate and mint replacement credentials.
  if (Date.now() >= session.refreshExpiresAt) {
    throw mockAuthError("invalid_token", "Invalid access token.");
  }
  return { session, user };
}

function mockTokenPair(session: MockAuthSession): TokenPair {
  return {
    access_token: session.accessToken,
    refresh_token: session.refreshToken,
    token_type: "bearer",
    expires_in: MOCK_ACCESS_TTL_SECONDS,
  };
}

function mockSessionResponse(session: MockAuthSession, user: User): SessionResponse {
  return { user, tokens: mockTokenPair(session) };
}

function validateMockLogin(body: LoginRequest): void {
  if (!body.email || !body.email.includes("@") || !body.password) {
    throw mockValidationError("Email and password are required.");
  }
}

function validateMockRefresh(body: RefreshRequest): void {
  if (!body.refresh_token) {
    throw mockValidationError("Refresh token is required.");
  }
}

export async function login(body: LoginRequest): Promise<SessionResponse> {
  failIfEnabled("auth");
  validateMockLogin(body);
  const user = USERS.find((candidate) => candidate.email === body.email);
  if (!user || body.password !== MOCK_DEV_PASSWORD) {
    throw mockAuthError("invalid_credentials", "Invalid email or password.");
  }
  const session = issueMockAuthSession(user);
  activeMockAuthSession = session;
  return delay(mockSessionResponse(session, user));
}

export async function refreshSession(body: RefreshRequest): Promise<TokenPair> {
  failIfEnabled("auth");
  validateMockRefresh(body);
  const previous = [...mockAuthSessions].find(
    (session) => session.refreshToken === body.refresh_token,
  );
  if (!previous) {
    throw mockAuthError("invalid_refresh_token", "Invalid refresh token.");
  }
  if (Date.now() >= previous.refreshExpiresAt) {
    throw mockAuthError("token_expired", "Refresh token has expired.");
  }
  const user = USERS.find((candidate) => candidate.id === previous.userId);
  if (!user) {
    throw mockAuthError("invalid_refresh_token", "Invalid refresh token.");
  }
  // Consume first: a concurrent refresh of this same token loses the lookup.
  mockAuthSessions.delete(previous);
  const session = issueMockAuthSession(user);
  if (activeMockAuthSession === previous) activeMockAuthSession = session;
  return delay(mockTokenPair(session));
}

export async function fetchSession(): Promise<SessionResponse> {
  failIfEnabled("auth");
  const { session, user } = requireActiveMockAuthSession();
  return delay(mockSessionResponse(session, user));
}

export async function logout(): Promise<void> {
  failIfEnabled("auth");
  const { session } = requireActiveMockAuthSession();
  mockAuthSessions.delete(session);
  if (activeMockAuthSession === session) activeMockAuthSession = null;
  return delay(undefined);
}

/** Current dev-local session user. */
export async function fetchCurrentUser(): Promise<User> {
  failIfEnabled("auth");
  const { user } = requireActiveMockAuthSession();
  return delay(user);
}

export async function fetchOrganizations(): Promise<readonly Organization[]> {
  failIfEnabled("auth");
  return delay(ORGANIZATIONS);
}

/** A run is returned by id; unknown ids resolve to `undefined`. */
export async function fetchOrchestrationRun(
  runId: string,
): Promise<OrchestrationRun | undefined> {
  failIfEnabled("orchestration");
  return delay(ORCHESTRATION_RUNS.find((run) => run.run_id === runId));
}

export async function fetchPresence(projectId: string): Promise<readonly Presence[]> {
  failIfEnabled("presence");
  return delay(PRESENCE.filter((entry) => entry.project_id === projectId));
}

export async function fetchComments(
  projectId: string,
  assetId?: string,
): Promise<readonly Comment[]> {
  failIfEnabled("comments");
  return delay(
    COMMENTS.filter((comment) => {
      if (comment.project_id !== projectId) return false;
      return !assetId || comment.asset_id === assetId;
    }).sort((a, b) => b.created_at.localeCompare(a.created_at)),
  );
}

/** Empty stats for an unknown project mirror the live API's default shape. */
export async function fetchStorageStats(projectId: string): Promise<StorageStats> {
  failIfEnabled("storage");
  const stats = STORAGE_STATS.find((entry) => entry.project_id === projectId);
  return delay(
    stats ?? {
      project_id: projectId,
      quota: { used: 0, limit: 0, unit: "bytes" },
      object_count: 0,
    },
  );
}

export async function fetchExtensions(): Promise<readonly Extension[]> {
  failIfEnabled("extensions");
  return delay(EXTENSIONS);
}

export async function fetchExtension(extensionId: string): Promise<Extension | undefined> {
  failIfEnabled("extensions");
  return delay(EXTENSIONS.find((extension) => extension.manifest.id === extensionId));
}

/**
 * Cross-domain search (C22) derived from the same authoritative seeds as the
 * live endpoint. Router-style 422 validation and the `"search"` failure domain
 * keep error and empty states at parity with live mode.
 */
export async function fetchSearch(
  query: string,
  options?: SearchOptions,
): Promise<SearchResponse> {
  failIfEnabled("search");
  validateSearchArgs(query, options);
  return delay(
    deriveSearchResponse(
      query,
      PROJECTS,
      ASSETS.map(withAssetOverrides),
      CONVERSATIONS,
      options,
    ),
  );
}

/**
 * Compact cross-domain autocomplete suggestions (C353) derived from the same
 * authoritative document seeds and ranking as the live `/search/suggest`
 * endpoint. Router-style 422 validation and the `"searchSuggest"` failure
 * domain keep error and empty states at parity with live mode.
 */
export async function fetchSearchSuggest(
  query: string,
  options?: SearchSuggestOptions,
): Promise<SearchSuggestResponse> {
  failIfEnabled("searchSuggest");
  validateSearchSuggestArgs(query, options);
  return delay(
    deriveSearchSuggest(
      query,
      PROJECTS,
      ASSETS.map(withAssetOverrides),
      CONVERSATIONS,
      options,
    ),
  );
}

/**
 * Authoritative searchable-document feed (C302) derived from the same project/
 * asset/conversation document seeds as the live `/search/feed` endpoint.
 * Router-style 422 validation (project id / kind / limit), a normalized 404 for
 * an unknown project scope and the `"searchFeed"` failure domain keep error and
 * empty states at parity with live mode.
 */
export async function fetchSearchFeed(options?: SearchFeedOptions): Promise<SearchFeed> {
  failIfEnabled("searchFeed");
  validateSearchFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveSearchFeed(
      PROJECTS,
      ASSETS.map(withAssetOverrides),
      CONVERSATIONS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative search-document calendar (C450 follow-up) derived from the same
 * document/project seeds as the live `/search/calendar` endpoint. Every active
 * UTC day carries a zero-filled project/asset/conversation breakdown and the
 * whole-scope `total`/`total_documents` are counted before the bounded `limit`
 * page. Router-style 422 validation (project id / kind / limit), a normalized
 * 404 for an unknown project scope and the injectable `"searchCalendar"`
 * failure domain keep error and empty states at parity with live mode.
 */
export async function fetchSearchCalendar(
  options?: SearchCalendarOptions,
): Promise<SearchCalendar> {
  failIfEnabled("searchCalendar");
  validateSearchCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveSearchCalendar(
      PROJECTS,
      ASSETS.map(withAssetOverrides),
      CONVERSATIONS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative single searchable-document overview (C306) derived from the same
 * feed derivation as the live `/search/{kind}/{id}/overview` endpoint. Router-style
 * 422 validation (kind / id / recent_limit), a normalized 404-to-`undefined` for
 * an unknown document and the `"searchOverview"` failure domain keep error and
 * missing states at parity with live mode.
 */
export async function fetchSearchOverview(
  kind: SearchResultKind,
  id: string,
  options?: SearchOverviewOptions,
): Promise<SearchOverview | undefined> {
  failIfEnabled("searchOverview");
  validateSearchOverviewArgs(kind, id, options);
  try {
    return delay(
      deriveSearchOverview(
        kind,
        id,
        {
          projects: PROJECTS,
          assets: ASSETS.map(withAssetOverrides),
          conversations: CONVERSATIONS,
          now: REFERENCE_NOW,
        },
        options,
      ),
    );
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) return delay(undefined);
    throw cause;
  }
}

/**
 * Authoritative search index metrics (C93) derived from the same project/asset/
 * conversation document seeds as the live `/search/stats` endpoint. Router-style
 * 422 validation, a normalized 404 for an unknown project scope and the
 * `"searchStats"` failure domain keep error and empty states at parity.
 */
export async function fetchSearchStats(options?: SearchStatsOptions): Promise<SearchStats> {
  failIfEnabled("searchStats");
  validateSearchStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveSearchStats(
      PROJECTS,
      ASSETS.map(withAssetOverrides),
      CONVERSATIONS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative search-domain overview (C555 follow-up) derived from the same
 * project/asset/conversation seeds as the live `/search/overview` endpoint. The
 * whole-scope count, zero-filled by-kind breakdown and newest-document recency
 * agree with `/search/stats`, while only `recent_documents` is bounded by
 * `recent_limit` (matching `/search/feed`). Router-style 422 validation, a
 * normalized 404 for an unknown project scope and the injectable
 * `"searchDomainOverview"` failure keep error and empty states at parity.
 */
export async function fetchSearchDomainOverview(
  options?: SearchDomainOverviewOptions,
): Promise<SearchDomainOverview> {
  failIfEnabled("searchDomainOverview");
  validateSearchDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveSearchDomainOverview(
      PROJECTS,
      ASSETS.map(withAssetOverrides),
      CONVERSATIONS,
      REFERENCE_NOW,
      options,
    ),
  );
}

/**
 * Authoritative upload metrics (C97) derived from the same ticket store as the
 * live `/uploads/stats` endpoint. Router-style 422 validation, a normalized 404
 * for an unknown project scope and the `"uploadStats"` failure domain keep error
 * and empty states at parity.
 */
export async function fetchUploadStats(options?: UploadStatsOptions): Promise<UploadStats> {
  failIfEnabled("uploadStats");
  validateUploadStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveUploadStats(UPLOADS, REFERENCE_NOW, options));
}

/**
 * Authoritative upload feed (C129) derived from the same ticket store as the
 * live `/uploads/feed` endpoint. Router-style 422 validation, a normalized 404
 * for an unknown project scope and the `"uploadFeed"` failure domain keep error
 * and empty states at parity.
 */
export async function fetchUploadFeed(options?: UploadFeedOptions): Promise<UploadFeed> {
  failIfEnabled("uploadFeed");
  validateUploadFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveUploadFeed(UPLOADS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative upload calendar (C406 follow-up) derived by reusing the same
 * upload-feed derivation as the live `/uploads/calendar` endpoint. Each live
 * ticket is bucketed by its own UTC calendar day and its lifecycle status.
 * Router-style 422 validation, a normalized 404 for an unknown project scope
 * and the injectable `"uploadCalendar"` failure domain keep error and empty
 * states at parity.
 */
export async function fetchUploadCalendar(
  options?: UploadCalendarOptions,
): Promise<UploadCalendar> {
  failIfEnabled("uploadCalendar");
  validateUploadCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveUploadCalendar(UPLOADS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative upload-domain overview (C504 follow-up) derived from the same
 * upload/project seeds as the live `/uploads/overview` endpoint. Whole-scope
 * totals, the zero-filled pending/complete and per-project breakdowns and ticket
 * recency agree with `/uploads/stats`, while only `recent_uploads` is bounded by
 * `recent_limit` (matching `/uploads/feed`). Router-style 422 validation, a
 * normalized 404 for an unknown project scope and the injectable
 * `"uploadDomainOverview"` failure keep error and empty states at parity.
 */
export async function fetchUploadDomainOverview(
  options?: UploadDomainOverviewOptions,
): Promise<UploadDomainOverview> {
  failIfEnabled("uploadDomainOverview");
  validateUploadDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveUploadDomainOverview(UPLOADS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative single-upload-ticket overview (C246 follow-up) derived from the
 * same upload/project seeds as the live `/uploads/{id}/overview` endpoint.
 * Router-style 422 validation (upload id), an unknown ticket resolving to
 * `undefined` (matching the live 404-to-undefined detail mapping) and the
 * injectable `"uploadOverview"` failure domain keep error and empty states at
 * parity with live mode.
 */
export async function fetchUploadOverview(
  uploadId: string,
): Promise<UploadOverview | undefined> {
  failIfEnabled("uploadOverview");
  validateUploadOverviewArgs(uploadId);
  if (!UPLOADS.some((upload) => upload.upload_id === uploadId)) return delay(undefined);
  return delay(deriveUploadOverview(uploadId, UPLOADS, PROJECTS, REFERENCE_NOW));
}

/**
 * Authoritative event-domain overview (C534) derived from the same
 * event/job/project seeds as the live `/events/overview` endpoint. Whole-scope
 * totals, zero-filled breakdowns and recency agree with `/events/stats`, while
 * only `recent_events` is bounded by `recent_limit` (matching `/events/feed`).
 * Router-style 422 validation, a normalized 404 for an unknown project scope and
 * the injectable `"eventDomainOverview"` failure domain keep error and empty
 * states at parity.
 */
export async function fetchEventDomainOverview(
  options?: EventDomainOverviewOptions,
): Promise<EventDomainOverview> {
  failIfEnabled("eventDomainOverview");
  validateEventDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveEventDomainOverview(JOB_EVENTS, JOBS, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative job event stream metrics (C101) derived from the same event
 * store as the live `/events/stats` endpoint. Router-style 422 validation, a
 * normalized 404 for an unknown project scope and the `"eventStats"` failure
 * domain keep error and empty states at parity.
 */
export async function fetchEventStats(options?: EventStatsOptions): Promise<EventStats> {
  failIfEnabled("eventStats");
  validateEventStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveEventStats(JOB_EVENTS, JOBS, REFERENCE_NOW, options));
}

/**
 * Authoritative job event feed (C169) derived from the same event store as the
 * live `/events/feed` endpoint, joined to jobs/projects over the shared seeds.
 * Router-style 422 validation (project id / event type / limit), a normalized
 * 404 for an unknown project scope and the `"eventFeed"` failure domain keep
 * error and empty states at parity.
 */
export async function fetchEventFeed(options?: EventFeedOptions): Promise<EventFeed> {
  failIfEnabled("eventFeed");
  validateEventFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveEventFeed(JOB_EVENTS, JOBS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative job event calendar (C418 follow-up) derived by reusing the same
 * event-feed derivation as the live `/events/calendar` endpoint. Events are
 * bucketed by their own UTC timestamp day with a zero-filled type breakdown.
 * Router-style 422 validation (project id / event type / limit), a normalized
 * 404 for an unknown project scope and the injectable `"eventCalendar"` failure
 * domain keep error and empty states at parity.
 */
export async function fetchEventCalendar(
  options?: EventCalendarOptions,
): Promise<EventCalendar> {
  failIfEnabled("eventCalendar");
  validateEventCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveEventCalendar(JOB_EVENTS, JOBS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative job retry metrics (C105) derived from the same retry ledger as
 * the live `/retries/stats` endpoint. Router-style 422 validation, a normalized
 * 404 for an unknown project scope and the `"retryStats"` failure domain keep
 * error and empty states at parity.
 */
export async function fetchRetryStats(options?: RetryStatsOptions): Promise<RetryStats> {
  failIfEnabled("retryStats");
  validateRetryStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveRetryStats(JOB_RETRIES, JOBS, REFERENCE_NOW, options));
}

/**
 * Authoritative job retry feed (C193) derived from the same retry ledger as the
 * live `/retries/feed` endpoint, joined to jobs/projects over the shared seeds.
 * Router-style 422 validation (project id / limit), a normalized 404 for an
 * unknown project scope and the `"retryFeed"` failure domain keep error and
 * empty states at parity.
 */
export async function fetchRetryFeed(options?: RetryFeedOptions): Promise<RetryFeed> {
  failIfEnabled("retryFeed");
  validateRetryFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveRetryFeed(JOB_RETRIES, JOBS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative job retry calendar (C426) derived from the same retry ledger/job/
 * project seeds as the live `/retries/calendar` endpoint. Router-style 422
 * validation (project id / limit), a normalized 404 for an unknown project scope
 * and the `"retryCalendar"` failure domain keep error and empty states at parity.
 */
export async function fetchRetryCalendar(
  options?: RetryCalendarOptions,
): Promise<RetryCalendar> {
  failIfEnabled("retryCalendar");
  validateRetryCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveRetryCalendar(JOB_RETRIES, JOBS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative retry-domain overview (C552 follow-up) derived from the same
 * retry ledger/job/project seeds as the live `/retries/overview` endpoint. The
 * whole-scope counts, zero-filled by-status/per-project breakdowns and recency
 * agree with `/retries/stats`, while only `recent_retries` is bounded by
 * `recent_limit` (matching `/retries/feed`). Router-style 422 validation, a
 * normalized 404 for an unknown project scope and the injectable
 * `"retryDomainOverview"` failure keep error and empty states at parity.
 */
export async function fetchRetryDomainOverview(
  options?: RetryDomainOverviewOptions,
): Promise<RetryDomainOverview> {
  failIfEnabled("retryDomainOverview");
  validateRetryDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveRetryDomainOverview(JOB_RETRIES, JOBS, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative single-retried-job overview (C286 follow-up) derived from the
 * same retry ledger/job/project seeds as the live `/retries/{id}/overview`
 * endpoint. Router-style 422 validation (job id + recent limit) and normalized
 * 404s for an unknown job or one without accepted retries (both resolve to
 * `undefined`, matching the live detail mapping) plus the injectable
 * `"retryOverview"` failure domain keep error and empty states at parity.
 */
export async function fetchRetryOverview(
  jobId: string,
  options?: RetryOverviewOptions,
): Promise<RetryOverview | undefined> {
  failIfEnabled("retryOverview");
  validateRetryOverviewArgs(jobId, options);
  try {
    const overview = deriveRetryOverview(
      jobId,
      { retries: JOB_RETRIES, jobs: JOBS, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
    return delay(overview);
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) return delay(undefined);
    throw cause;
  }
}

/**
 * Authoritative asset version metrics (C109) derived from the same version
 * collection as the live `/versions/stats` endpoint, attributed to each live
 * asset's project. Router-style 422 validation, a normalized 404 for an unknown
 * project scope and the `"versionStats"` failure domain keep error and empty
 * states at parity.
 */
export async function fetchVersionStats(options?: VersionStatsOptions): Promise<VersionStats> {
  failIfEnabled("versionStats");
  validateVersionStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveVersionStats(ASSET_VERSIONS, ASSETS, REFERENCE_NOW, options));
}

/**
 * Authoritative asset version feed (C153) derived from the same version/asset/
 * project seeds as the live `/versions/feed` endpoint. Router-style 422
 * validation, a normalized 404 for an unknown project scope and the
 * `"versionFeed"` failure domain keep error and empty states at parity.
 */
export async function fetchVersionFeed(options?: VersionFeedOptions): Promise<VersionFeed> {
  failIfEnabled("versionFeed");
  validateVersionFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveVersionFeed(ASSET_VERSIONS, ASSETS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative version calendar (C394 follow-up) derived by reusing the same
 * version-feed derivation as the live `/versions/calendar` endpoint. Each live
 * asset version is bucketed by its own UTC calendar day. Router-style 422
 * validation, a normalized 404 for an unknown project scope and the injectable
 * `"versionCalendar"` failure domain keep error and empty states at parity.
 */
export async function fetchVersionCalendar(
  options?: VersionCalendarOptions,
): Promise<VersionCalendar> {
  failIfEnabled("versionCalendar");
  validateVersionCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveVersionCalendar(ASSET_VERSIONS, ASSETS, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative version-domain overview (C496 follow-up) derived from the same
 * version/asset/project seeds as the live `/versions/overview` endpoint. Whole-scope
 * totals, the by-version/per-project breakdowns and version recency agree with
 * `/versions/stats`, while only `recent_versions` is bounded by `recent_limit`
 * (matching `/versions/feed`). Router-style 422 validation, a normalized 404 for
 * an unknown project scope and the injectable `"versionDomainOverview"` failure
 * keep error and empty states at parity with live mode.
 */
export async function fetchVersionDomainOverview(
  options?: VersionDomainOverviewOptions,
): Promise<VersionDomainOverview> {
  failIfEnabled("versionDomainOverview");
  validateVersionDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(
    deriveVersionDomainOverview(ASSET_VERSIONS, ASSETS, PROJECTS, REFERENCE_NOW, options),
  );
}

/**
 * Authoritative publish metrics (C113) derived from the same asset publish
 * receipts as the live `/publishes/stats` endpoint. Router-style 422 validation,
 * a normalized 404 for an unknown project scope and the `"publishStats"`
 * failure domain keep error and empty states at parity.
 */
export async function fetchPublishStats(options?: PublishStatsOptions): Promise<PublishStats> {
  failIfEnabled("publishStats");
  validatePublishStatsArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(derivePublishStats(ASSETS, REFERENCE_NOW, options));
}

/**
 * Authoritative publish-domain overview (C492 follow-up) derived from the same
 * asset publish receipts as the live `/publishes/overview` endpoint. Whole-scope
 * totals, the by-version/per-project breakdowns and publish recency agree with
 * `/publishes/stats`, while only `recent_publishes` is bounded by `recent_limit`
 * (matching `/publishes`). Router-style 422 validation, a normalized 404 for an
 * unknown project scope and the injectable `"publishDomainOverview"` failure
 * keep error and empty states at parity with live mode.
 */
export async function fetchPublishDomainOverview(
  options?: PublishDomainOverviewOptions,
): Promise<PublishDomainOverview> {
  failIfEnabled("publishDomainOverview");
  validatePublishDomainOverviewArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(derivePublishDomainOverview(ASSETS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative publish feed (C125) derived from the same asset publish receipts
 * as the live `/publishes` endpoint. Router-style 422 validation, a normalized
 * 404 for an unknown project scope and the `"publishFeed"` failure domain keep
 * error and empty states at parity.
 */
export async function fetchPublishFeed(options?: PublishFeedOptions): Promise<PublishFeed> {
  failIfEnabled("publishFeed");
  validatePublishFeedArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(derivePublishFeed(ASSETS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative publish calendar (C398 follow-up) derived by reusing the same
 * publish-feed derivation as the live `/publishes/calendar` endpoint. Each live
 * publication is bucketed by its receipt's UTC calendar day. Router-style 422
 * validation, a normalized 404 for an unknown project scope and the injectable
 * `"publishCalendar"` failure domain keep error and empty states at parity.
 */
export async function fetchPublishCalendar(
  options?: PublishCalendarOptions,
): Promise<PublishCalendar> {
  failIfEnabled("publishCalendar");
  validatePublishCalendarArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(derivePublishCalendar(ASSETS, PROJECTS, REFERENCE_NOW, options));
}

/**
 * Authoritative single-publication overview (C278 follow-up) derived from the
 * same asset/project seeds as the live `/publishes/{id}/overview` endpoint.
 * Router-style 422 validation (asset id + recent limit), normalized 404s for an
 * unknown or unpublished asset (both resolve to `undefined`, matching the live
 * detail mapping) and the injectable `"publishOverview"` failure domain keep
 * error and empty states at parity with live mode.
 */
export async function fetchPublishOverview(
  assetId: string,
  options?: PublishOverviewOptions,
): Promise<PublishOverview | undefined> {
  failIfEnabled("publishOverview");
  validatePublishOverviewArgs(assetId, options);
  try {
    const overview = derivePublishOverview(
      assetId,
      { assets: ASSETS, projects: PROJECTS, now: REFERENCE_NOW },
      options,
    );
    return delay(overview);
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) return delay(undefined);
    throw cause;
  }
}

/**
 * Authoritative tag facets (C33) derived from the same asset store as the live
 * `/tags` endpoint. Router-style 422 validation, a 404 for an unknown project
 * scope and the `"tags"` failure domain keep empty/error states at parity.
 */
export async function fetchTags(options?: TagOptions): Promise<TagIndex> {
  failIfEnabled("tags");
  validateTagArgs(options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    throw new ApiError({
      status: 404,
      code: "not_found",
      message: `Project '${options.projectId}' not found.`,
    });
  }
  return delay(deriveTagIndex(ASSETS.map(withAssetOverrides), options));
}

/**
 * Authoritative single-tag overview (C282 follow-up) derived from the same
 * asset/project seeds as the live `/tags/{tag}/overview` endpoint. Router-style
 * 422 validation (tag + project id + recent limit), normalized 404s for an
 * unknown tag or project scope (both resolve to `undefined`, matching the live
 * detail mapping) and the injectable `"tagOverview"` failure domain keep error
 * and empty states at parity with live mode. Asset patches are consulted so the
 * snapshot agrees with `/tags` after an edit.
 */
export async function fetchTagOverview(
  tag: string,
  options?: TagOverviewOptions,
): Promise<TagOverview | undefined> {
  failIfEnabled("tagOverview");
  validateTagOverviewArgs(tag, options);
  if (options?.projectId && !PROJECTS.some((project) => project.id === options.projectId)) {
    return delay(undefined);
  }
  try {
    return delay(
      deriveTagOverview(
        tag,
        { assets: ASSETS.map(withAssetOverrides), projects: PROJECTS, now: REFERENCE_NOW },
        options,
      ),
    );
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) return delay(undefined);
    throw cause;
  }
}

/**
 * Authoritative tag-domain overview (C509 follow-up) derived from the same
 * asset/project seeds as the live `/tags/overview` endpoint. Whole-scope totals,
 * the per-project breakdown, the most-used tag and recency agree with
 * `/tags/stats`, while only `recent_tags` is bounded by `recent_limit` (matching
 * `/tags/feed`). Router-style 422 validation, a normalized 404 for an unknown
 * project scope (thrown by the reused stats/feed derivations) and the injectable
 * `"tagDomainOverview"` failure keep error and empty states at parity. Asset
 * patches are consulted so the snapshot agrees with `/tags` after an edit.
 */
export async function fetchTagDomainOverview(
  options?: TagDomainOverviewOptions,
): Promise<TagDomainOverview> {
  failIfEnabled("tagDomainOverview");
  validateTagDomainOverviewArgs(options);
  return delay(
    deriveTagDomainOverview(
      { assets: ASSETS.map(withAssetOverrides), projects: PROJECTS, now: REFERENCE_NOW },
      options,
    ),
  );
}

/**
 * Authoritative tag calendar (C573 follow-up) derived by reusing the same tag
 * feed derivation as the live `/tags/calendar` endpoint. Router-style 422
 * validation, a normalized 404 for an unknown project scope and the injectable
 * `"tagCalendar"` failure domain keep error and empty states at parity.
 */
export async function fetchTagCalendar(
  options?: TagCalendarOptions,
): Promise<TagCalendar> {
  failIfEnabled("tagCalendar");
  validateTagCalendarArgs(options);
  return delay(
    deriveTagCalendar(
      { assets: ASSETS.map(withAssetOverrides), projects: PROJECTS, now: REFERENCE_NOW },
      options,
    ),
  );
}

/**
 * Authoritative tag feed (C325 follow-up) derived from the same asset/project
 * seeds as the live `/tags/feed` endpoint. Router-style 422 validation, a
 * normalized 404 for an unknown project scope and the injectable `"tagFeed"`
 * failure domain keep empty/error states at parity with live mode. Asset
 * patches are consulted so the feed agrees with `/tags` after an edit.
 */
export async function fetchTagFeed(options?: TagFeedOptions): Promise<TagFeed> {
  failIfEnabled("tagFeed");
  validateTagFeedArgs(options);
  return delay(
    deriveTagFeed(
      { assets: ASSETS.map(withAssetOverrides), projects: PROJECTS, now: REFERENCE_NOW },
      options,
    ),
  );
}

/**
 * Authoritative tag-index metrics (tag-stats follow-up) derived from the same
 * asset/project seeds as the live `/tags/stats` endpoint. Router-style 422
 * validation (project id), a normalized 404 for an unknown project scope and
 * the injectable `"tagStats"` failure domain keep empty/error states at parity
 * with live mode. Asset patches are consulted so the snapshot agrees with
 * `/tags` after an edit.
 */
export async function fetchTagStats(options?: TagStatsOptions): Promise<TagStats> {
  failIfEnabled("tagStats");
  validateTagStatsArgs(options);
  return delay(
    deriveTagStats(
      { assets: ASSETS.map(withAssetOverrides), projects: PROJECTS, now: REFERENCE_NOW },
      options,
    ),
  );
}

/**
 * Authoritative downstream impact (C34) derived from the same asset/lineage
 * seeds as the live `/assets/{id}/impact` endpoint. An unknown root resolves to
 * `undefined` (mirroring the live 404-to-undefined mapping); router-style 422
 * validation and the `"impact"` failure domain keep error states at parity.
 */
export async function fetchAssetImpact(
  assetId: string,
  options?: ImpactOptions,
): Promise<AssetImpact | undefined> {
  failIfEnabled("impact");
  validateImpactArgs(assetId, options);
  const asset = ASSETS.find((candidate) => candidate.id === assetId);
  if (!asset) return delay(undefined);
  return delay(deriveAssetImpact(assetId, ASSETS.map(withAssetOverrides), options));
}
