"""Repository composition root."""

from __future__ import annotations

from dataclasses import dataclass

from ..config import Settings
from ..schemas.common import utcnow
from ..storage.base import DocumentStore
from .activity import ActivityRepository
from .activity_stats import ActivityStatsRepository
from .activity_calendar import ActivityCalendarRepository
from .activity_domain_overview import ActivityDomainOverviewRepository
from .activity_overview import ActivityOverviewRepository
from .assets import AssetRepository
from .asset_calendar import AssetCalendarRepository
from .asset_feed import AssetFeedRepository
from .asset_stats import AssetStatsRepository
from .asset_overview import AssetOverviewRepository
from .asset_domain_overview import AssetDomainOverviewRepository
from .audit import AuditRepository
from .auth import AuthRepository
from .conversations import ConversationRepository
from .conversation_feed import ConversationFeedRepository
from .conversation_calendar import ConversationCalendarRepository
from .conversation_stats import ConversationStatsRepository
from .conversation_domain_overview import ConversationDomainOverviewRepository
from .conversation_overview import ConversationOverviewRepository
from .message_overview import MessageOverviewRepository
from .message_feed import MessageFeedRepository
from .message_calendar import MessageCalendarRepository
from .message_stats import MessageStatsRepository
from .message_domain_overview import MessageDomainOverviewRepository
from .collaboration_stats import CollaborationStatsRepository
from .collaboration_feed import CollaborationFeedRepository
from .collaboration_domain_overview import CollaborationDomainOverviewRepository
from .collaboration_calendar import CollaborationCalendarRepository
from .collaboration_overview import CollaborationOverviewRepository
from .comment_feed import CommentFeedRepository
from .comment_calendar import CommentCalendarRepository
from .comment_stats import CommentStatsRepository
from .comment_domain_overview import CommentDomainOverviewRepository
from .comment_overview import CommentOverviewRepository
from .dashboard import DashboardRepository
from .workspace_health import WorkspaceHealthRepository
from .workspace_overview import WorkspaceOverviewRepository
from .workspace_projects import WorkspaceProjectsRepository
from .workspace_assets import WorkspaceAssetsRepository
from .workspace_jobs import WorkspaceJobsRepository
from .workspace_conversations import WorkspaceConversationsRepository
from .workspace_comments import WorkspaceCommentsRepository
from .workspace_uploads import WorkspaceUploadsRepository
from .workspace_publishes import WorkspacePublishesRepository
from .workspace_events import WorkspaceEventsRepository
from .workspace_versions import WorkspaceVersionsRepository
from .workspace_lineage import WorkspaceLineageRepository
from .workspace_activity import WorkspaceActivityRepository
from .workspace_messages import WorkspaceMessagesRepository
from .workspace_retries import WorkspaceRetriesRepository
from .workspace_extensions import WorkspaceExtensionsRepository
from .workspace_providers import WorkspaceProvidersRepository
from .workspace_capabilities import WorkspaceCapabilitiesRepository
from .workspace_operations import WorkspaceOperationsRepository
from .workspace_pipelines import WorkspacePipelinesRepository
from .workspace_tags import WorkspaceTagsRepository
from .workspace_users import WorkspaceUsersRepository
from .workspace_organizations import WorkspaceOrganizationsRepository
from .workspace_memberships import WorkspaceMembershipsRepository
from .workspace_search import WorkspaceSearchRepository
from .workspace_collaboration import WorkspaceCollaborationRepository
from .workspace_timeline import WorkspaceTimelineRepository
from .workspace_orchestration import WorkspaceOrchestrationRepository
from .workspace_calendar import WorkspaceCalendarRepository
from .workspace_stats import WorkspaceStatsRepository
from .workspace_domains import WorkspaceDomainsRepository
from .workspace_feeds import TimelineFeedAdapter, WorkspaceFeedsRepository
from .workspace_peaks import WorkspacePeaksRepository
from .workspace_trends import WorkspaceTrendsRepository
from .workspace_streaks import WorkspaceStreaksRepository
from .workspace_weekdays import WorkspaceWeekdaysRepository
from .workspace_months import WorkspaceMonthsRepository
from .workspace_quarters import WorkspaceQuartersRepository
from .workspace_years import WorkspaceYearsRepository
from .workspace_month_days import WorkspaceMonthDaysRepository
from .workspace_year_days import WorkspaceYearDaysRepository
from .workspace_weeks import WorkspaceWeeksRepository
from .workspace_month_weeks import WorkspaceMonthWeeksRepository
from .workspace_half_years import WorkspaceHalfYearsRepository
from .workspace_seasons import WorkspaceSeasonsRepository
from .workspace_day_types import WorkspaceDayTypesRepository
from .workspace_hours import WorkspaceHoursRepository
from .workspace_day_parts import WorkspaceDayPartsRepository
from .workspace_minutes import WorkspaceMinutesRepository
from .workspace_week_hours import WorkspaceWeekHoursRepository
from .workspace_month_hours import WorkspaceMonthHoursRepository
from .workspace_quarter_hours import WorkspaceQuarterHoursRepository
from .workspace_year_hours import WorkspaceYearHoursRepository
from .workspace_month_day_hours import WorkspaceMonthDayHoursRepository
from .workspace_year_week_hours import WorkspaceYearWeekHoursRepository
from .workspace_season_hours import WorkspaceSeasonHoursRepository
from .workspace_half_year_hours import WorkspaceHalfYearHoursRepository
from .workspace_year_day_hours import WorkspaceYearDayHoursRepository
from .workspace_day_type_hours import WorkspaceDayTypeHoursRepository
from .workspace_day_part_hours import WorkspaceDayPartHoursRepository
from .workspace_weekday_day_parts import WorkspaceWeekdayDayPartsRepository
from .workspace_weekday_hours import WorkspaceWeekdayHoursRepository
from .workspace_minute_day_parts import WorkspaceMinuteDayPartsRepository
from .workspace_day_type_day_parts import WorkspaceDayTypeDayPartsRepository
from .workspace_day_type_weekdays import WorkspaceDayTypeWeekdaysRepository
from .workspace_week_weekdays import WorkspaceWeekWeekdaysRepository
from .workspace_minute_day_types import WorkspaceMinuteDayTypesRepository
from .workspace_week_day_types import WorkspaceWeekDayTypesRepository
from .workspace_month_day_types import WorkspaceMonthDayTypesRepository
from .workspace_quarter_day_types import WorkspaceQuarterDayTypesRepository
from .workspace_season_day_types import WorkspaceSeasonDayTypesRepository
from .workspace_half_year_day_types import WorkspaceHalfYearDayTypesRepository
from .workspace_year_day_types import WorkspaceYearDayTypesRepository
from .workspace_month_day_day_types import WorkspaceMonthDayDayTypesRepository
from .workspace_year_day_day_types import WorkspaceYearDayDayTypesRepository
from .workspace_year_minutes import WorkspaceYearMinutesRepository
from .workspace_half_year_minutes import WorkspaceHalfYearMinutesRepository
from .workspace_quarter_minutes import WorkspaceQuarterMinutesRepository
from .workspace_season_minutes import WorkspaceSeasonMinutesRepository
from .workspace_month_minutes import WorkspaceMonthMinutesRepository
from .workspace_iso_week_minutes import WorkspaceIsoWeekMinutesRepository
from .workspace_iso_week_hours import WorkspaceIsoWeekHoursRepository
from .workspace_iso_week_day_types import WorkspaceIsoWeekDayTypesRepository
from .workspace_iso_week_month_weeks import WorkspaceIsoWeekMonthWeeksRepository
from .workspace_iso_week_months import WorkspaceIsoWeekMonthsRepository
from .workspace_iso_week_month_days import WorkspaceIsoWeekMonthDaysRepository
from .workspace_iso_week_half_years import WorkspaceIsoWeekHalfYearsRepository
from .workspace_iso_week_quarters import WorkspaceIsoWeekQuartersRepository
from .workspace_iso_week_seasons import WorkspaceIsoWeekSeasonsRepository
from .workspace_month_week_minutes import WorkspaceMonthWeekMinutesRepository
from .workspace_month_day_minutes import WorkspaceMonthDayMinutesRepository
from .workspace_weekday_minutes import WorkspaceWeekdayMinutesRepository
from .workspace_day_type_minutes import WorkspaceDayTypeMinutesRepository
from .workspace_month_week_day_types import WorkspaceMonthWeekDayTypesRepository
from .workspace_month_day_parts import WorkspaceMonthDayPartsRepository
from .workspace_month_weekdays import WorkspaceMonthWeekdaysRepository
from .workspace_quarter_weekdays import WorkspaceQuarterWeekdaysRepository
from .workspace_season_weekdays import WorkspaceSeasonWeekdaysRepository
from .workspace_half_year_weekdays import WorkspaceHalfYearWeekdaysRepository
from .workspace_year_weekdays import WorkspaceYearWeekdaysRepository
from .workspace_iso_week_weekdays import WorkspaceIsoWeekWeekdaysRepository
from .workspace_month_week_weekdays import WorkspaceMonthWeekWeekdaysRepository
from .workspace_month_day_weekdays import WorkspaceMonthDayWeekdaysRepository
from .workspace_year_day_weekdays import WorkspaceYearDayWeekdaysRepository
from .workspace_minute_weekdays import WorkspaceMinuteWeekdaysRepository
from .workspace_minute_hours import WorkspaceMinuteHoursRepository
from .workspace_year_day_parts import WorkspaceYearDayPartsRepository
from .workspace_quarter_day_parts import WorkspaceQuarterDayPartsRepository
from .workspace_season_day_parts import WorkspaceSeasonDayPartsRepository
from .workspace_half_year_day_parts import WorkspaceHalfYearDayPartsRepository
from .workspace_iso_week_day_parts import WorkspaceIsoWeekDayPartsRepository
from .workspace_month_week_day_parts import WorkspaceMonthWeekDayPartsRepository
from .workspace_year_day_day_parts import WorkspaceYearDayDayPartsRepository
from .workspace_month_week_hours import WorkspaceMonthWeekHoursRepository
from .workspace_month_day_day_parts import WorkspaceMonthDayDayPartsRepository
from .event_feed import EventFeedRepository
from .event_calendar import EventCalendarRepository
from .event_stats import EventStatsRepository
from .event_domain_overview import EventDomainOverviewRepository
from .event_overview import EventOverviewRepository
from .extensions import ExtensionRepository
from .extension_calendar import ExtensionCalendarRepository
from .extension_feed import ExtensionFeedRepository
from .extension_overview import ExtensionOverviewRepository
from .extension_stats import ExtensionStatsRepository
from .extension_domain_overview import ExtensionDomainOverviewRepository
from .impact import ImpactRepository
from .lineage_feed import LineageFeedRepository
from .lineage_domain_overview import LineageDomainOverviewRepository
from .lineage_stats import LineageStatsRepository
from .lineage_calendar import LineageCalendarRepository
from .lineage_overview import LineageOverviewRepository
from .job_stats import JobStatsRepository
from .job_domain_overview import JobDomainOverviewRepository
from .job_calendar import JobCalendarRepository
from .job_feed import JobFeedRepository
from .job_overview import JobOverviewRepository
from .job_logs import JobLogsRepository
from .job_queue import JobQueueRepository
from .jobs import JobRepository
from .capability_overview import CapabilityOverviewRepository
from .capability_stats import CapabilityStatsRepository
from .capability_feed import CapabilityFeedRepository
from .capability_domain_overview import CapabilityDomainOverviewRepository
from .operation_feed import OperationFeedRepository
from .operation_domain_overview import OperationDomainOverviewRepository
from .operation_overview import OperationOverviewRepository
from .operation_stats import OperationStatsRepository
from .operation_execution_stats import OperationExecutionStatsRepository
from .operation_job_feed import OperationJobFeedRepository
from .pipeline_stats import PipelineStatsRepository
from .pipeline_feed import PipelineFeedRepository
from .pipeline_calendar import PipelineCalendarRepository
from .pipeline_overview import PipelineOverviewRepository
from .chain_overview import ChainOverviewRepository
from .organization_feed import OrganizationFeedRepository
from .organization_calendar import OrganizationCalendarRepository
from .organization_stats import OrganizationStatsRepository
from .organization_domain_overview import OrganizationDomainOverviewRepository
from .organization_overview import OrganizationOverviewRepository
from .orchestration import OrchestrationRepository
from .orchestration_calendar import OrchestrationCalendarRepository
from .orchestration_feed import OrchestrationFeedRepository
from .orchestration_stats import OrchestrationStatsRepository
from .orchestration_overview import OrchestrationOverviewRepository
from .plan_overview import PlanOverviewRepository
from .run_overview import RunOverviewRepository
from .projects import ProjectRepository
from .project_feed import ProjectFeedRepository
from .project_calendar import ProjectCalendarRepository
from .project_stats import ProjectStatsRepository
from .project_domain_overview import ProjectDomainOverviewRepository
from .project_overview import ProjectOverviewRepository
from .provider_feed import ProviderFeedRepository
from .provider_overview import ProviderOverviewRepository
from .provider_stats import ProviderStatsRepository
from .provider_domain_overview import ProviderDomainOverviewRepository
from .providers import ProviderRepository
from .publish_feed import PublishFeedRepository
from .publish_stats import PublishStatsRepository
from .publish_calendar import PublishCalendarRepository
from .publish_overview import PublishOverviewRepository
from .publish_domain_overview import PublishDomainOverviewRepository
from .retry_feed import RetryFeedRepository
from .retry_calendar import RetryCalendarRepository
from .retry_stats import RetryStatsRepository
from .retry_domain_overview import RetryDomainOverviewRepository
from .retry_overview import RetryOverviewRepository
from .search import SearchRepository
from .search_feed import SearchFeedRepository
from .search_calendar import SearchCalendarRepository
from .search_stats import SearchStatsRepository
from .search_domain_overview import SearchDomainOverviewRepository
from .search_suggest import SearchSuggestRepository
from .search_overview import SearchOverviewRepository
from .tags import TagRepository
from .tag_stats import TagStatsRepository
from .tag_feed import TagFeedRepository
from .tag_calendar import TagCalendarRepository
from .tag_domain_overview import TagDomainOverviewRepository
from .tag_overview import TagOverviewRepository
from .uploads import UploadRepository
from .upload_feed import UploadFeedRepository
from .upload_calendar import UploadCalendarRepository
from .upload_overview import UploadOverviewRepository
from .upload_stats import UploadStatsRepository
from .upload_domain_overview import UploadDomainOverviewRepository
from .user_feed import UserFeedRepository
from .user_calendar import UserCalendarRepository
from .user_overview import UserOverviewRepository
from .user_stats import UserStatsRepository
from .user_domain_overview import UserDomainOverviewRepository
from .membership_feed import MembershipFeedRepository
from .membership_stats import MembershipStatsRepository
from .membership_calendar import MembershipCalendarRepository
from .membership_overview import MembershipOverviewRepository
from .membership_domain_overview import MembershipDomainOverviewRepository
from .version_feed import VersionFeedRepository
from .version_stats import VersionStatsRepository
from .version_calendar import VersionCalendarRepository
from .version_overview import VersionOverviewRepository
from .version_domain_overview import VersionDomainOverviewRepository
from .timeline import TimelineRepository
from .timeline_stats import TimelineStatsRepository
from .timeline_domain_overview import TimelineDomainOverviewRepository
from .timeline_overview import TimelineOverviewRepository
from .timeline_calendar import TimelineCalendarRepository


@dataclass(slots=True)
class Repositories:
    activity: ActivityRepository
    activity_stats: ActivityStatsRepository
    activity_calendar: ActivityCalendarRepository
    activity_domain_overview: ActivityDomainOverviewRepository
    activity_overview: ActivityOverviewRepository
    projects: ProjectRepository
    project_feed: ProjectFeedRepository
    project_calendar: ProjectCalendarRepository
    project_stats: ProjectStatsRepository
    project_domain_overview: ProjectDomainOverviewRepository
    project_overview: ProjectOverviewRepository
    assets: AssetRepository
    asset_calendar: AssetCalendarRepository
    asset_feed: AssetFeedRepository
    asset_stats: AssetStatsRepository
    asset_overview: AssetOverviewRepository
    asset_domain_overview: AssetDomainOverviewRepository
    conversations: ConversationRepository
    conversation_feed: ConversationFeedRepository
    conversation_calendar: ConversationCalendarRepository
    conversation_stats: ConversationStatsRepository
    conversation_domain_overview: ConversationDomainOverviewRepository
    conversation_overview: ConversationOverviewRepository
    message_overview: MessageOverviewRepository
    message_feed: MessageFeedRepository
    message_calendar: MessageCalendarRepository
    message_stats: MessageStatsRepository
    message_domain_overview: MessageDomainOverviewRepository
    collaboration_stats: CollaborationStatsRepository
    collaboration_feed: CollaborationFeedRepository
    collaboration_domain_overview: CollaborationDomainOverviewRepository
    collaboration_calendar: CollaborationCalendarRepository
    collaboration_overview: CollaborationOverviewRepository
    comment_feed: CommentFeedRepository
    comment_calendar: CommentCalendarRepository
    comment_stats: CommentStatsRepository
    comment_domain_overview: CommentDomainOverviewRepository
    comment_overview: CommentOverviewRepository
    uploads: UploadRepository
    upload_feed: UploadFeedRepository
    upload_calendar: UploadCalendarRepository
    upload_overview: UploadOverviewRepository
    upload_stats: UploadStatsRepository
    upload_domain_overview: UploadDomainOverviewRepository
    user_feed: UserFeedRepository
    user_calendar: UserCalendarRepository
    user_overview: UserOverviewRepository
    user_stats: UserStatsRepository
    user_domain_overview: UserDomainOverviewRepository
    membership_feed: MembershipFeedRepository
    membership_stats: MembershipStatsRepository
    membership_calendar: MembershipCalendarRepository
    membership_overview: MembershipOverviewRepository
    membership_domain_overview: MembershipDomainOverviewRepository
    jobs: JobRepository
    job_stats: JobStatsRepository
    job_domain_overview: JobDomainOverviewRepository
    job_calendar: JobCalendarRepository
    job_feed: JobFeedRepository
    job_overview: JobOverviewRepository
    job_logs: JobLogsRepository
    job_queue: JobQueueRepository
    lineage_feed: LineageFeedRepository
    lineage_domain_overview: LineageDomainOverviewRepository
    lineage_stats: LineageStatsRepository
    lineage_calendar: LineageCalendarRepository
    lineage_overview: LineageOverviewRepository
    operation_feed: OperationFeedRepository
    operation_domain_overview: OperationDomainOverviewRepository
    operation_overview: OperationOverviewRepository
    operation_stats: OperationStatsRepository
    operation_execution_stats: OperationExecutionStatsRepository
    operation_job_feed: OperationJobFeedRepository
    pipeline_stats: PipelineStatsRepository
    pipeline_feed: PipelineFeedRepository
    pipeline_calendar: PipelineCalendarRepository
    pipeline_overview: PipelineOverviewRepository
    chain_overview: ChainOverviewRepository
    organization_feed: OrganizationFeedRepository
    organization_calendar: OrganizationCalendarRepository
    organization_stats: OrganizationStatsRepository
    organization_domain_overview: OrganizationDomainOverviewRepository
    organization_overview: OrganizationOverviewRepository
    providers: ProviderRepository
    capability_overview: CapabilityOverviewRepository
    capability_stats: CapabilityStatsRepository
    capability_feed: CapabilityFeedRepository
    capability_domain_overview: CapabilityDomainOverviewRepository
    provider_feed: ProviderFeedRepository
    provider_stats: ProviderStatsRepository
    provider_overview: ProviderOverviewRepository
    provider_domain_overview: ProviderDomainOverviewRepository
    publish_feed: PublishFeedRepository
    publish_stats: PublishStatsRepository
    publish_calendar: PublishCalendarRepository
    publish_overview: PublishOverviewRepository
    publish_domain_overview: PublishDomainOverviewRepository
    retry_feed: RetryFeedRepository
    retry_calendar: RetryCalendarRepository
    retry_stats: RetryStatsRepository
    retry_domain_overview: RetryDomainOverviewRepository
    retry_overview: RetryOverviewRepository
    orchestration: OrchestrationRepository
    orchestration_calendar: OrchestrationCalendarRepository
    orchestration_feed: OrchestrationFeedRepository
    orchestration_stats: OrchestrationStatsRepository
    orchestration_overview: OrchestrationOverviewRepository
    plan_overview: PlanOverviewRepository
    run_overview: RunOverviewRepository
    auth: AuthRepository
    event_feed: EventFeedRepository
    event_calendar: EventCalendarRepository
    event_stats: EventStatsRepository
    event_domain_overview: EventDomainOverviewRepository
    event_overview: EventOverviewRepository
    extensions: ExtensionRepository
    extension_calendar: ExtensionCalendarRepository
    extension_feed: ExtensionFeedRepository
    extension_overview: ExtensionOverviewRepository
    extension_stats: ExtensionStatsRepository
    extension_domain_overview: ExtensionDomainOverviewRepository
    audit: AuditRepository
    search: SearchRepository
    search_feed: SearchFeedRepository
    search_calendar: SearchCalendarRepository
    search_stats: SearchStatsRepository
    search_domain_overview: SearchDomainOverviewRepository
    search_suggest: SearchSuggestRepository
    search_overview: SearchOverviewRepository
    dashboard: DashboardRepository
    workspace_health: WorkspaceHealthRepository
    workspace_overview: WorkspaceOverviewRepository
    workspace_projects: WorkspaceProjectsRepository
    workspace_assets: WorkspaceAssetsRepository
    workspace_jobs: WorkspaceJobsRepository
    workspace_conversations: WorkspaceConversationsRepository
    workspace_comments: WorkspaceCommentsRepository
    workspace_uploads: WorkspaceUploadsRepository
    workspace_publishes: WorkspacePublishesRepository
    workspace_events: WorkspaceEventsRepository
    workspace_versions: WorkspaceVersionsRepository
    workspace_lineage: WorkspaceLineageRepository
    workspace_activity: WorkspaceActivityRepository
    workspace_messages: WorkspaceMessagesRepository
    workspace_retries: WorkspaceRetriesRepository
    workspace_extensions: WorkspaceExtensionsRepository
    workspace_providers: WorkspaceProvidersRepository
    workspace_capabilities: WorkspaceCapabilitiesRepository
    workspace_operations: WorkspaceOperationsRepository
    workspace_pipelines: WorkspacePipelinesRepository
    workspace_tags: WorkspaceTagsRepository
    workspace_users: WorkspaceUsersRepository
    workspace_organizations: WorkspaceOrganizationsRepository
    workspace_memberships: WorkspaceMembershipsRepository
    workspace_search: WorkspaceSearchRepository
    workspace_collaboration: WorkspaceCollaborationRepository
    workspace_timeline: WorkspaceTimelineRepository
    workspace_orchestration: WorkspaceOrchestrationRepository
    workspace_calendar: WorkspaceCalendarRepository
    workspace_stats: WorkspaceStatsRepository
    workspace_domains: WorkspaceDomainsRepository
    workspace_feeds: WorkspaceFeedsRepository
    workspace_peaks: WorkspacePeaksRepository
    workspace_trends: WorkspaceTrendsRepository
    workspace_streaks: WorkspaceStreaksRepository
    workspace_weekdays: WorkspaceWeekdaysRepository
    workspace_months: WorkspaceMonthsRepository
    workspace_quarters: WorkspaceQuartersRepository
    workspace_years: WorkspaceYearsRepository
    workspace_month_days: WorkspaceMonthDaysRepository
    workspace_year_days: WorkspaceYearDaysRepository
    workspace_weeks: WorkspaceWeeksRepository
    workspace_month_weeks: WorkspaceMonthWeeksRepository
    workspace_half_years: WorkspaceHalfYearsRepository
    workspace_seasons: WorkspaceSeasonsRepository
    workspace_day_types: WorkspaceDayTypesRepository
    workspace_hours: WorkspaceHoursRepository
    workspace_day_parts: WorkspaceDayPartsRepository
    workspace_minutes: WorkspaceMinutesRepository
    workspace_week_hours: WorkspaceWeekHoursRepository
    workspace_month_hours: WorkspaceMonthHoursRepository
    workspace_quarter_hours: WorkspaceQuarterHoursRepository
    workspace_year_hours: WorkspaceYearHoursRepository
    workspace_month_day_hours: WorkspaceMonthDayHoursRepository
    workspace_year_week_hours: WorkspaceYearWeekHoursRepository
    workspace_season_hours: WorkspaceSeasonHoursRepository
    workspace_half_year_hours: WorkspaceHalfYearHoursRepository
    workspace_year_day_hours: WorkspaceYearDayHoursRepository
    workspace_day_type_hours: WorkspaceDayTypeHoursRepository
    workspace_day_part_hours: WorkspaceDayPartHoursRepository
    workspace_weekday_day_parts: WorkspaceWeekdayDayPartsRepository
    workspace_weekday_hours: WorkspaceWeekdayHoursRepository
    workspace_minute_day_parts: WorkspaceMinuteDayPartsRepository
    workspace_day_type_day_parts: WorkspaceDayTypeDayPartsRepository
    workspace_day_type_weekdays: WorkspaceDayTypeWeekdaysRepository
    workspace_week_weekdays: WorkspaceWeekWeekdaysRepository
    workspace_minute_day_types: WorkspaceMinuteDayTypesRepository
    workspace_week_day_types: WorkspaceWeekDayTypesRepository
    workspace_month_day_types: WorkspaceMonthDayTypesRepository
    workspace_quarter_day_types: WorkspaceQuarterDayTypesRepository
    workspace_season_day_types: WorkspaceSeasonDayTypesRepository
    workspace_half_year_day_types: WorkspaceHalfYearDayTypesRepository
    workspace_year_day_types: WorkspaceYearDayTypesRepository
    workspace_month_day_day_types: WorkspaceMonthDayDayTypesRepository
    workspace_year_day_day_types: WorkspaceYearDayDayTypesRepository
    workspace_year_minutes: WorkspaceYearMinutesRepository
    workspace_half_year_minutes: WorkspaceHalfYearMinutesRepository
    workspace_quarter_minutes: WorkspaceQuarterMinutesRepository
    workspace_season_minutes: WorkspaceSeasonMinutesRepository
    workspace_month_minutes: WorkspaceMonthMinutesRepository
    workspace_iso_week_minutes: WorkspaceIsoWeekMinutesRepository
    workspace_iso_week_hours: WorkspaceIsoWeekHoursRepository
    workspace_iso_week_day_types: WorkspaceIsoWeekDayTypesRepository
    workspace_iso_week_month_weeks: WorkspaceIsoWeekMonthWeeksRepository
    workspace_iso_week_months: WorkspaceIsoWeekMonthsRepository
    workspace_iso_week_month_days: WorkspaceIsoWeekMonthDaysRepository
    workspace_iso_week_half_years: WorkspaceIsoWeekHalfYearsRepository
    workspace_iso_week_quarters: WorkspaceIsoWeekQuartersRepository
    workspace_iso_week_seasons: WorkspaceIsoWeekSeasonsRepository
    workspace_month_week_minutes: WorkspaceMonthWeekMinutesRepository
    workspace_month_day_minutes: WorkspaceMonthDayMinutesRepository
    workspace_weekday_minutes: WorkspaceWeekdayMinutesRepository
    workspace_day_type_minutes: WorkspaceDayTypeMinutesRepository
    workspace_month_week_day_types: WorkspaceMonthWeekDayTypesRepository
    workspace_month_day_parts: WorkspaceMonthDayPartsRepository
    workspace_month_weekdays: WorkspaceMonthWeekdaysRepository
    workspace_quarter_weekdays: WorkspaceQuarterWeekdaysRepository
    workspace_season_weekdays: WorkspaceSeasonWeekdaysRepository
    workspace_half_year_weekdays: WorkspaceHalfYearWeekdaysRepository
    workspace_year_weekdays: WorkspaceYearWeekdaysRepository
    workspace_iso_week_weekdays: WorkspaceIsoWeekWeekdaysRepository
    workspace_month_week_weekdays: WorkspaceMonthWeekWeekdaysRepository
    workspace_month_day_weekdays: WorkspaceMonthDayWeekdaysRepository
    workspace_year_day_weekdays: WorkspaceYearDayWeekdaysRepository
    workspace_minute_weekdays: WorkspaceMinuteWeekdaysRepository
    workspace_minute_hours: WorkspaceMinuteHoursRepository
    workspace_year_day_parts: WorkspaceYearDayPartsRepository
    workspace_quarter_day_parts: WorkspaceQuarterDayPartsRepository
    workspace_season_day_parts: WorkspaceSeasonDayPartsRepository
    workspace_half_year_day_parts: WorkspaceHalfYearDayPartsRepository
    workspace_iso_week_day_parts: WorkspaceIsoWeekDayPartsRepository
    workspace_month_week_day_parts: WorkspaceMonthWeekDayPartsRepository
    workspace_year_day_day_parts: WorkspaceYearDayDayPartsRepository
    workspace_month_week_hours: WorkspaceMonthWeekHoursRepository
    workspace_month_day_day_parts: WorkspaceMonthDayDayPartsRepository
    tags: TagRepository
    tag_stats: TagStatsRepository
    tag_feed: TagFeedRepository
    tag_calendar: TagCalendarRepository
    tag_domain_overview: TagDomainOverviewRepository
    tag_overview: TagOverviewRepository
    impact: ImpactRepository
    version_feed: VersionFeedRepository
    version_stats: VersionStatsRepository
    version_calendar: VersionCalendarRepository
    version_overview: VersionOverviewRepository
    version_domain_overview: VersionDomainOverviewRepository
    timeline: TimelineRepository
    timeline_stats: TimelineStatsRepository
    timeline_domain_overview: TimelineDomainOverviewRepository
    timeline_overview: TimelineOverviewRepository
    timeline_calendar: TimelineCalendarRepository

    @classmethod
    def build(
        cls,
        store: DocumentStore,
        settings: Settings,
        clock=utcnow,
    ) -> "Repositories":
        projects = ProjectRepository(store, clock=clock)
        project_feed = ProjectFeedRepository(store, clock=clock)
        project_calendar = ProjectCalendarRepository(project_feed, clock=clock)
        project_stats = ProjectStatsRepository(store, clock=clock)
        project_domain_overview = ProjectDomainOverviewRepository(
            project_stats, project_feed, clock=clock
        )
        project_overview = ProjectOverviewRepository(store, projects, clock=clock)
        assets = AssetRepository(store, projects, clock=clock)
        asset_feed = AssetFeedRepository(store, projects, clock=clock)
        asset_calendar = AssetCalendarRepository(asset_feed, clock=clock)
        asset_stats = AssetStatsRepository(store, projects, clock=clock)
        asset_overview = AssetOverviewRepository(store, assets, projects, clock=clock)
        asset_domain_overview = AssetDomainOverviewRepository(
            asset_stats, asset_feed, clock=clock
        )
        conversations = ConversationRepository(store, projects, assets, clock=clock)
        conversation_feed = ConversationFeedRepository(store, projects, clock=clock)
        conversation_calendar = ConversationCalendarRepository(conversation_feed, clock=clock)
        conversation_stats = ConversationStatsRepository(store, projects, clock=clock)
        conversation_domain_overview = ConversationDomainOverviewRepository(
            conversation_stats, conversation_feed, clock=clock
        )
        conversation_overview = ConversationOverviewRepository(store, conversations, clock=clock)
        message_overview = MessageOverviewRepository(store, conversations, clock=clock)
        message_feed = MessageFeedRepository(store, conversations, projects, clock=clock)
        message_calendar = MessageCalendarRepository(message_feed, clock=clock)
        message_stats = MessageStatsRepository(store, conversations, projects, clock=clock)
        message_domain_overview = MessageDomainOverviewRepository(
            message_stats, message_feed, clock=clock
        )
        collaboration_stats = CollaborationStatsRepository(store, projects, clock=clock)
        collaboration_feed = CollaborationFeedRepository(store, projects, clock=clock)
        collaboration_domain_overview = CollaborationDomainOverviewRepository(
            collaboration_stats, collaboration_feed, clock=clock
        )
        collaboration_calendar = CollaborationCalendarRepository(
            collaboration_feed, clock=clock
        )
        collaboration_overview = CollaborationOverviewRepository(
            store, collaboration_feed, clock=clock
        )
        # Built after the canonical collaboration feed/stats/overview so the
        # per-signal board can reuse all three derivations (rows, breakdown,
        # counts) without a second index.
        workspace_collaboration = WorkspaceCollaborationRepository(
            store,
            collaboration_feed,
            collaboration_stats,
            collaboration_overview,
            clock=clock,
        )
        comment_feed = CommentFeedRepository(store, projects, clock=clock)
        comment_calendar = CommentCalendarRepository(comment_feed, clock=clock)
        comment_stats = CommentStatsRepository(store, projects, clock=clock)
        comment_domain_overview = CommentDomainOverviewRepository(
            comment_stats, comment_feed, clock=clock
        )
        comment_overview = CommentOverviewRepository(store, projects, clock=clock)
        uploads = UploadRepository(
            store, projects, upload_dir=settings.upload_dir, clock=clock
        )
        upload_feed = UploadFeedRepository(store, projects, clock=clock)
        upload_calendar = UploadCalendarRepository(upload_feed, clock=clock)
        upload_overview = UploadOverviewRepository(store, projects, clock=clock)
        upload_stats = UploadStatsRepository(store, projects, clock=clock)
        upload_domain_overview = UploadDomainOverviewRepository(
            upload_stats, upload_feed, clock=clock
        )
        user_feed = UserFeedRepository(store, clock=clock)
        user_stats = UserStatsRepository(store, clock=clock)
        user_domain_overview = UserDomainOverviewRepository(
            user_stats, user_feed, clock=clock
        )
        user_calendar = UserCalendarRepository(user_feed, user_stats, clock=clock)
        user_overview = UserOverviewRepository(store, clock=clock)
        # Built after the canonical user feed/overview/stats so the per-user board
        # can reuse all three derivations for its rows and role breakdown.
        workspace_users = WorkspaceUsersRepository(
            store, user_feed, user_overview, user_stats, clock=clock
        )
        membership_feed = MembershipFeedRepository(store, clock=clock)
        membership_stats = MembershipStatsRepository(store, clock=clock)
        membership_calendar = MembershipCalendarRepository(membership_feed, clock=clock)
        membership_overview = MembershipOverviewRepository(store, clock=clock)
        membership_domain_overview = MembershipDomainOverviewRepository(
            membership_stats, membership_feed, clock=clock
        )
        # Built after the canonical membership feed/stats/overview so the
        # per-membership board can reuse all three derivations (rows, breakdowns
        # and counts) without a second index.
        workspace_memberships = WorkspaceMembershipsRepository(
            store,
            membership_feed,
            membership_stats,
            membership_overview,
            clock=clock,
        )
        jobs = JobRepository(store, projects, clock=clock)
        job_stats = JobStatsRepository(store, projects, clock=clock)
        job_feed = JobFeedRepository(store, projects, clock=clock)
        job_domain_overview = JobDomainOverviewRepository(job_stats, job_feed, clock=clock)
        job_calendar = JobCalendarRepository(job_feed, clock=clock)
        job_overview = JobOverviewRepository(store, jobs, clock=clock)
        job_logs = JobLogsRepository(store, jobs, clock=clock)
        job_queue = JobQueueRepository(store, projects, clock=clock)
        lineage_feed = LineageFeedRepository(store, projects, clock=clock)
        lineage_stats = LineageStatsRepository(store, projects, clock=clock)
        lineage_domain_overview = LineageDomainOverviewRepository(
            lineage_stats, lineage_feed, clock=clock
        )
        lineage_calendar = LineageCalendarRepository(lineage_feed, clock=clock)
        lineage_overview = LineageOverviewRepository(store, projects, clock=clock)
        # Built once lineage_overview exists so the per-relationship board can
        # reuse the canonical single-relationship derivation for each of its rows.
        workspace_lineage = WorkspaceLineageRepository(
            store, projects, lineage_overview, clock=clock
        )
        operation_feed = OperationFeedRepository(store, clock=clock)
        operation_stats = OperationStatsRepository(store, clock=clock)
        operation_domain_overview = OperationDomainOverviewRepository(
            operation_stats, operation_feed, clock=clock
        )
        operation_execution_stats = OperationExecutionStatsRepository(store, projects, clock=clock)
        operation_job_feed = OperationJobFeedRepository(store, projects, clock=clock)
        pipeline_stats = PipelineStatsRepository(store, projects, clock=clock)
        pipeline_feed = PipelineFeedRepository(store, projects, clock=clock)
        pipeline_calendar = PipelineCalendarRepository(pipeline_feed, clock=clock)
        pipeline_overview = PipelineOverviewRepository(pipeline_stats, pipeline_feed, clock=clock)
        chain_overview = ChainOverviewRepository(store, projects, clock=clock)
        # Built after the canonical pipeline feed/stats/chain overview so the
        # per-chain board can reuse all three derivations (rows, order and
        # breakdowns) without a second index.
        workspace_pipelines = WorkspacePipelinesRepository(
            store, pipeline_feed, pipeline_stats, chain_overview, clock=clock
        )
        organization_feed = OrganizationFeedRepository(store, clock=clock)
        organization_calendar = OrganizationCalendarRepository(organization_feed, clock=clock)
        organization_stats = OrganizationStatsRepository(store, clock=clock)
        providers = ProviderRepository(store, clock=clock)
        capability_overview = CapabilityOverviewRepository(store, providers, clock=clock)
        capability_stats = CapabilityStatsRepository(store, providers, clock=clock)
        capability_feed = CapabilityFeedRepository(store, providers, clock=clock)
        capability_domain_overview = CapabilityDomainOverviewRepository(
            capability_stats, capability_feed, clock=clock
        )
        operation_overview = OperationOverviewRepository(store, providers, clock=clock)
        provider_feed = ProviderFeedRepository(store, clock=clock)
        provider_stats = ProviderStatsRepository(store, clock=clock)
        provider_overview = ProviderOverviewRepository(store, providers, clock=clock)
        provider_domain_overview = ProviderDomainOverviewRepository(
            provider_stats, provider_feed, clock=clock
        )
        publish_feed = PublishFeedRepository(store, projects, clock=clock)
        publish_stats = PublishStatsRepository(store, projects, clock=clock)
        publish_calendar = PublishCalendarRepository(publish_feed, clock=clock)
        publish_overview = PublishOverviewRepository(store, assets, projects, clock=clock)
        publish_domain_overview = PublishDomainOverviewRepository(
            publish_stats, publish_feed, clock=clock
        )
        retry_feed = RetryFeedRepository(store, projects, clock=clock)
        retry_calendar = RetryCalendarRepository(retry_feed, clock=clock)
        retry_stats = RetryStatsRepository(store, projects, clock=clock)
        retry_domain_overview = RetryDomainOverviewRepository(
            retry_stats, retry_feed, clock=clock
        )
        retry_overview = RetryOverviewRepository(store, jobs, clock=clock)
        orchestration = OrchestrationRepository(
            store,
            projects,
            assets,
            storage_quota_bytes=settings.storage_quota_bytes,
            clock=clock,
        )
        orchestration_feed = OrchestrationFeedRepository(store, projects, clock=clock)
        orchestration_calendar = OrchestrationCalendarRepository(orchestration_feed, clock=clock)
        orchestration_stats = OrchestrationStatsRepository(store, projects, clock=clock)
        orchestration_overview = OrchestrationOverviewRepository(
            orchestration_stats, orchestration_feed, clock=clock
        )
        plan_overview = PlanOverviewRepository(store, projects, clock=clock)
        run_overview = RunOverviewRepository(store, projects, clock=clock)
        auth = AuthRepository(
            store,
            default_user_id=settings.default_user_id,
            default_org_id=settings.default_org_id,
            clock=clock,
        )
        organization_overview = OrganizationOverviewRepository(store, auth, clock=clock)
        organization_domain_overview = OrganizationDomainOverviewRepository(
            organization_stats, organization_feed, clock=clock
        )
        # Built after the canonical organization feed/overview/stats so the
        # per-organization board can reuse all three derivations for its rows and
        # role breakdown.
        workspace_organizations = WorkspaceOrganizationsRepository(
            store,
            organization_feed,
            organization_overview,
            organization_stats,
            clock=clock,
        )
        event_feed = EventFeedRepository(store, projects, clock=clock)
        event_calendar = EventCalendarRepository(event_feed, clock=clock)
        event_stats = EventStatsRepository(store, projects, clock=clock)
        event_domain_overview = EventDomainOverviewRepository(
            event_stats, event_feed, clock=clock
        )
        event_overview = EventOverviewRepository(store, jobs, clock=clock)
        extensions = ExtensionRepository(store, clock=clock)
        extension_feed = ExtensionFeedRepository(store, clock=clock)
        extension_calendar = ExtensionCalendarRepository(extension_feed, clock=clock)
        extension_overview = ExtensionOverviewRepository(store, extensions, clock=clock)
        extension_stats = ExtensionStatsRepository(store, clock=clock)
        extension_domain_overview = ExtensionDomainOverviewRepository(
            extension_stats, extension_feed, clock=clock
        )
        audit = AuditRepository(store, projects, assets, jobs, clock=clock)
        search = SearchRepository(store, clock=clock)
        search_feed = SearchFeedRepository(store, projects, clock=clock)
        search_calendar = SearchCalendarRepository(search_feed, clock=clock)
        search_stats = SearchStatsRepository(store, projects, clock=clock)
        search_domain_overview = SearchDomainOverviewRepository(
            search_stats, search_feed, clock=clock
        )
        search_suggest = SearchSuggestRepository(store, clock=clock)
        search_overview = SearchOverviewRepository(store, search_feed, clock=clock)
        # Built after the canonical search feed/stats/overview so the per-document
        # board can reuse all three derivations (rows, breakdown, counts) without
        # a second index.
        workspace_search = WorkspaceSearchRepository(
            store,
            search_feed,
            search_stats,
            search_overview,
            clock=clock,
        )
        dashboard = DashboardRepository(store, clock=clock)
        workspace_health = WorkspaceHealthRepository(
            store,
            projects,
            storage_quota_bytes=settings.storage_quota_bytes,
            clock=clock,
        )
        activity = ActivityRepository(store, projects, clock=clock)
        workspace_overview = WorkspaceOverviewRepository(
            store, projects, workspace_health, activity, clock=clock
        )
        workspace_projects = WorkspaceProjectsRepository(
            store, projects, project_overview, workspace_health, clock=clock
        )
        workspace_assets = WorkspaceAssetsRepository(
            store, projects, asset_overview, clock=clock
        )
        workspace_jobs = WorkspaceJobsRepository(
            store, projects, job_overview, clock=clock
        )
        workspace_conversations = WorkspaceConversationsRepository(
            store, projects, conversation_overview, clock=clock
        )
        workspace_comments = WorkspaceCommentsRepository(
            store, projects, comment_overview, clock=clock
        )
        workspace_uploads = WorkspaceUploadsRepository(
            store, projects, upload_overview, clock=clock
        )
        workspace_publishes = WorkspacePublishesRepository(
            store, projects, publish_overview, clock=clock
        )
        workspace_events = WorkspaceEventsRepository(
            store, projects, event_overview, clock=clock
        )
        activity_stats = ActivityStatsRepository(activity, clock=clock)
        activity_calendar = ActivityCalendarRepository(activity, clock=clock)
        activity_domain_overview = ActivityDomainOverviewRepository(
            activity_stats, activity, clock=clock
        )
        activity_overview = ActivityOverviewRepository(
            store, activity, projects, clock=clock
        )
        # Built once activity_overview exists so the per-event board can reuse the
        # canonical single-event derivation for each of its rows.
        workspace_activity = WorkspaceActivityRepository(
            store, projects, activity, activity_overview, clock=clock
        )
        # Built after the canonical message feed/overview so the per-message board
        # can reuse both derivations for each of its rows.
        workspace_messages = WorkspaceMessagesRepository(
            store, message_feed, message_overview, clock=clock
        )
        # Built after the canonical retry feed/overview so the per-retried-job board
        # can reuse both derivations for each of its rows.
        workspace_retries = WorkspaceRetriesRepository(
            store, retry_feed, retry_overview, clock=clock
        )
        # Built after the canonical extension feed/overview so the per-extension
        # board can reuse both derivations for each of its rows.
        workspace_extensions = WorkspaceExtensionsRepository(
            store, extension_feed, extension_overview, clock=clock
        )
        # Built after the canonical provider feed/overview so the per-provider
        # board can reuse both derivations for each of its rows.
        workspace_providers = WorkspaceProvidersRepository(
            store, provider_feed, provider_overview, clock=clock
        )
        # Built after the canonical capability feed/overview/stats so the
        # per-capability board can reuse all three derivations (rows, order and
        # breakdowns) without a second index.
        workspace_capabilities = WorkspaceCapabilitiesRepository(
            store, capability_feed, capability_overview, capability_stats, clock=clock
        )
        # Built after the canonical operation feed/overview/stats so the
        # per-operation board can reuse all three derivations (rows, order and
        # breakdowns) without a second index.
        workspace_operations = WorkspaceOperationsRepository(
            store, operation_feed, operation_overview, operation_stats, clock=clock
        )
        tags = TagRepository(store, projects, clock=clock)
        tag_stats = TagStatsRepository(store, projects, clock=clock)
        tag_feed = TagFeedRepository(store, projects, clock=clock)
        tag_calendar = TagCalendarRepository(tag_feed, clock=clock)
        tag_domain_overview = TagDomainOverviewRepository(
            tag_stats, tag_feed, clock=clock
        )
        tag_overview = TagOverviewRepository(store, projects, clock=clock)
        # Built after the canonical tag feed/overview/stats so the per-tag board
        # can reuse all three derivations (rows, order and breakdown) without a
        # second index.
        workspace_tags = WorkspaceTagsRepository(
            store, tag_feed, tag_overview, tag_stats, clock=clock
        )
        impact = ImpactRepository(store, assets, clock=clock)
        version_feed = VersionFeedRepository(store, projects, clock=clock)
        version_stats = VersionStatsRepository(store, projects, clock=clock)
        version_calendar = VersionCalendarRepository(version_feed, clock=clock)
        version_overview = VersionOverviewRepository(store, assets, projects, clock=clock)
        version_domain_overview = VersionDomainOverviewRepository(
            version_stats, version_feed, clock=clock
        )
        # Built once version_overview exists so the per-version board can reuse
        # the canonical single-version derivation for each of its rows.
        workspace_versions = WorkspaceVersionsRepository(
            store, projects, version_overview, clock=clock
        )
        timeline = TimelineRepository(store, projects, clock=clock)
        timeline_stats = TimelineStatsRepository(timeline, clock=clock)
        timeline_domain_overview = TimelineDomainOverviewRepository(
            timeline_stats, timeline, clock=clock
        )
        timeline_overview = TimelineOverviewRepository(store, timeline, clock=clock)
        timeline_calendar = TimelineCalendarRepository(timeline, clock=clock)
        # Built after the canonical timeline feed/stats/overview so the per-entry
        # board can reuse all three derivations (rows, breakdown, counts) without
        # a second index.
        workspace_timeline = WorkspaceTimelineRepository(
            store, timeline, timeline_stats, timeline_overview, clock=clock
        )
        # Built after the canonical orchestration feed/stats and single-entry
        # plan/run overviews so the per-entry board can reuse all four derivations
        # (rows, breakdown, counts) without a second index.
        workspace_orchestration = WorkspaceOrchestrationRepository(
            store,
            orchestration_feed,
            orchestration_stats,
            plan_overview,
            run_overview,
            clock=clock,
        )
        # Canonical domain derivation maps, shared by the three workspace
        # cross-domain views (calendar, stats rollup and domain directory) so they
        # read exactly the same per-domain repo instances without a second index.
        calendars = {
            "activity": activity_calendar,
            "asset": asset_calendar,
            "collaboration": collaboration_calendar,
            "comment": comment_calendar,
            "conversation": conversation_calendar,
            "event": event_calendar,
            "extension": extension_calendar,
            "job": job_calendar,
            "lineage": lineage_calendar,
            "membership": membership_calendar,
            "message": message_calendar,
            "orchestration": orchestration_calendar,
            "organization": organization_calendar,
            "pipeline": pipeline_calendar,
            "project": project_calendar,
            "publish": publish_calendar,
            "retry": retry_calendar,
            "search": search_calendar,
            "tag": tag_calendar,
            "timeline": timeline_calendar,
            "upload": upload_calendar,
            "user": user_calendar,
            "version": version_calendar,
        }
        stats_repos = {
            "activity": activity_stats,
            "asset": asset_stats,
            "collaboration": collaboration_stats,
            "comment": comment_stats,
            "conversation": conversation_stats,
            "event": event_stats,
            "extension": extension_stats,
            "job": job_stats,
            "lineage": lineage_stats,
            "membership": membership_stats,
            "message": message_stats,
            "orchestration": orchestration_stats,
            "organization": organization_stats,
            "pipeline": pipeline_stats,
            "project": project_stats,
            "publish": publish_stats,
            "retry": retry_stats,
            "search": search_stats,
            "tag": tag_stats,
            "timeline": timeline_stats,
            "upload": upload_stats,
            "user": user_stats,
            "version": version_stats,
        }
        feeds = {
            "activity": activity,
            "asset": asset_feed,
            "collaboration": collaboration_feed,
            "comment": comment_feed,
            "conversation": conversation_feed,
            "event": event_feed,
            "extension": extension_feed,
            "job": job_feed,
            "lineage": lineage_feed,
            "membership": membership_feed,
            "message": message_feed,
            "orchestration": orchestration_feed,
            "organization": organization_feed,
            "pipeline": pipeline_feed,
            "project": project_feed,
            "publish": publish_feed,
            "retry": retry_feed,
            "search": search_feed,
            "tag": tag_feed,
            "timeline": TimelineFeedAdapter(timeline),
            "upload": upload_feed,
            "user": user_feed,
            "version": version_feed,
        }
        # Built after every canonical domain derivation so the unified workspace
        # calendar/stats/directory/feed views can aggregate them without a second index.
        workspace_calendar = WorkspaceCalendarRepository(
            store, projects, calendars=calendars, clock=clock
        )
        workspace_stats = WorkspaceStatsRepository(
            store, projects, stats_repos=stats_repos, clock=clock
        )
        workspace_domains = WorkspaceDomainsRepository(
            store,
            projects,
            stats_repos=stats_repos,
            calendars=calendars,
            clock=clock,
        )
        workspace_feeds = WorkspaceFeedsRepository(
            store,
            projects,
            feeds=feeds,
            calendars=calendars,
            clock=clock,
        )
        workspace_peaks = WorkspacePeaksRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_trends = WorkspaceTrendsRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_streaks = WorkspaceStreaksRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_weekdays = WorkspaceWeekdaysRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_months = WorkspaceMonthsRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_quarters = WorkspaceQuartersRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_years = WorkspaceYearsRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_month_days = WorkspaceMonthDaysRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_year_days = WorkspaceYearDaysRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_weeks = WorkspaceWeeksRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_month_weeks = WorkspaceMonthWeeksRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_half_years = WorkspaceHalfYearsRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_seasons = WorkspaceSeasonsRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        workspace_day_types = WorkspaceDayTypesRepository(
            store,
            projects,
            calendars=calendars,
            clock=clock,
        )
        # Built from the canonical feed derivations so the hour-of-day directory
        # cannot drift from the per-domain feeds (the feeds dict is shared with
        # the workspace feed directory).
        workspace_hours = WorkspaceHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the hour directory, grouped into
        # 6-hour UTC day parts so the two views cannot drift.
        workspace_day_parts = WorkspaceDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the hour directory, bucketed by the
        # UTC minute (0..59) so the finest time profile cannot drift either.
        workspace_minutes = WorkspaceMinutesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the weekday/hour directories,
        # crossed into a Monday-first × UTC-hour heatmap so the two views cannot
        # drift.
        workspace_week_hours = WorkspaceWeekHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the weekday/hour directories,
        # crossed into a January-first × UTC-hour heatmap so the two views cannot
        # drift.
        workspace_month_hours = WorkspaceMonthHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the weekday/month directories,
        # crossed into a calendar-quarter × UTC-hour heatmap so the two views
        # cannot drift.
        workspace_quarter_hours = WorkspaceQuarterHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a relative-year × UTC-hour heatmap so the views cannot drift.
        workspace_year_hours = WorkspaceYearHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a day-of-month × UTC-hour heatmap so the views cannot drift.
        workspace_month_day_hours = WorkspaceMonthDayHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into an ISO-week-of-year × UTC-hour heatmap so the views cannot drift.
        workspace_year_week_hours = WorkspaceYearWeekHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a meteorological-season × UTC-hour heatmap so the views
        # cannot drift (distinct from the calendar-quarter heatmap).
        workspace_season_hours = WorkspaceSeasonHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a half-year × UTC-hour heatmap so the views cannot drift.
        workspace_half_year_hours = WorkspaceHalfYearHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a leap-day-aware day-of-year × UTC-hour heatmap so the
        # views cannot drift.
        workspace_year_day_hours = WorkspaceYearDayHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a weekday/weekend × UTC-hour heatmap so the views cannot drift.
        workspace_day_type_hours = WorkspaceDayTypeHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a 6-hour day-part × UTC-hour heatmap so the views cannot drift.
        workspace_day_part_hours = WorkspaceDayPartHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a weekday × 6-hour day-part planning directory.
        workspace_weekday_day_parts = WorkspaceWeekdayDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a weekday × UTC-hour planning heatmap.
        workspace_weekday_hours = WorkspaceWeekdayHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a minute-of-hour × 6-hour day-part directory.
        workspace_minute_day_parts = WorkspaceMinuteDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a weekday/weekend × 6-hour day-part planning directory.
        workspace_day_type_day_parts = WorkspaceDayTypeDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a weekday/weekend ×
        # Monday-first weekday weekly-rhythm directory (completes the day-type row).
        workspace_day_type_weekdays = WorkspaceDayTypeWeekdaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a w01-first ISO week-of-year
        # × Monday-first weekday directory (completes the weekday cross-tab row).
        workspace_week_weekdays = WorkspaceWeekWeekdaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a UTC minute-of-hour ×
        # weekday/weekend directory (completes the minute cross-tab row).
        workspace_minute_day_types = WorkspaceMinuteDayTypesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a w01-first ISO week ×
        # weekday/weekend directory (completes the ISO-week cross-tab row).
        workspace_week_day_types = WorkspaceWeekDayTypesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a January-first month ×
        # weekday/weekend directory (completes the month cross-tab row).
        workspace_month_day_types = WorkspaceMonthDayTypesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a Q1-first calendar
        # quarter × weekday/weekend directory (completes the quarter cross-tab row).
        workspace_quarter_day_types = WorkspaceQuarterDayTypesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a spring-first
        # meteorological season × weekday/weekend directory (completes the
        # season cross-tab row).
        workspace_season_day_types = WorkspaceSeasonDayTypesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into an h1-first half-year ×
        # weekday/weekend directory (completes the half-year cross-tab row).
        workspace_half_year_day_types = WorkspaceHalfYearDayTypesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a y0-first relative-year ×
        # weekday/weekend directory (completes the year cross-tab row).
        workspace_year_day_types = WorkspaceYearDayTypesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a d01-first day-of-month ×
        # weekday/weekend directory (completes the day cross-tab row).
        workspace_month_day_day_types = WorkspaceMonthDayDayTypesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a whole-year d001-first
        # day-of-year × weekday/weekend directory (completes the year-day row).
        workspace_year_day_day_types = WorkspaceYearDayDayTypesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a y0-first relative-year ×
        # UTC minute-of-hour directory (completes the minute cross-tab row).
        workspace_year_minutes = WorkspaceYearMinutesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into an h1-first half-year ×
        # UTC minute-of-hour directory (completes the minute cross-tab row).
        workspace_half_year_minutes = WorkspaceHalfYearMinutesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a q1-first calendar quarter
        # × UTC minute-of-hour directory (completes the minute cross-tab row).
        workspace_quarter_minutes = WorkspaceQuarterMinutesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a spring-first meteorological
        # season × UTC minute-of-hour directory (completes the minute cross-tab row).
        workspace_season_minutes = WorkspaceSeasonMinutesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a January-first month ×
        # UTC minute-of-hour directory (completes the minute cross-tab row).
        workspace_month_minutes = WorkspaceMonthMinutesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into an ISO week-of-year ×
        # UTC minute-of-hour directory (completes the minute cross-tab row).
        workspace_iso_week_minutes = WorkspaceIsoWeekMinutesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into an ISO week-of-year ×
        # UTC hour-of-day directory (completes the hour cross-tab row).
        workspace_iso_week_hours = WorkspaceIsoWeekHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into an ISO week-of-year ×
        # weekday/weekend directory (completes the iso-week cross-tab family).
        workspace_iso_week_day_types = WorkspaceIsoWeekDayTypesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a w01-first ISO week ×
        # wk1-first week-of-month directory (completes the ISO-week × calendar
        # cross-tab family).
        workspace_iso_week_month_weeks = WorkspaceIsoWeekMonthWeeksRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a w01-first ISO week ×
        # jan-first calendar month directory (completes another ISO-week ×
        # calendar cross-tab).
        workspace_iso_week_months = WorkspaceIsoWeekMonthsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a w01-first ISO week ×
        # d01-first day-of-month directory (completes another ISO-week ×
        # calendar cross-tab).
        workspace_iso_week_month_days = WorkspaceIsoWeekMonthDaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a w01-first ISO week ×
        # q1-first calendar quarter directory (completes another ISO-week ×
        # calendar cross-tab).
        workspace_iso_week_quarters = WorkspaceIsoWeekQuartersRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a w01-first ISO week ×
        # h1-first calendar half-year directory (completes another ISO-week ×
        # time-axis cross-tab).
        workspace_iso_week_half_years = WorkspaceIsoWeekHalfYearsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a w01-first ISO week ×
        # spring-first meteorological season directory (completes another
        # ISO-week × time-axis cross-tab).
        workspace_iso_week_seasons = WorkspaceIsoWeekSeasonsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a wk1-first week-of-month ×
        # UTC minute-of-hour directory (completes the minute cross-tab row).
        workspace_month_week_minutes = WorkspaceMonthWeekMinutesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a d01-first day-of-month ×
        # UTC minute-of-hour directory (minute cross-tab row, day-level period).
        workspace_month_day_minutes = WorkspaceMonthDayMinutesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a Monday-first weekday ×
        # UTC minute-of-hour directory (minute cross-tab row, weekday period).
        workspace_weekday_minutes = WorkspaceWeekdayMinutesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a weekday/weekend × UTC
        # minute-of-hour directory (completes the day-type cross-tab row).
        workspace_day_type_minutes = WorkspaceDayTypeMinutesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations, crossed into a wk1-first week-of-month ×
        # weekday/weekend directory (completes the week-of-month cross-tab row).
        workspace_month_week_day_types = WorkspaceMonthWeekDayTypesRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a January-first month × 6-hour day-part planning directory.
        workspace_month_day_parts = WorkspaceMonthDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a January-first month × Monday-first weekday directory.
        workspace_month_weekdays = WorkspaceMonthWeekdaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a Q1-first calendar quarter × Monday-first weekday directory.
        workspace_quarter_weekdays = WorkspaceQuarterWeekdaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a meteorological-season × Monday-first weekday directory.
        workspace_season_weekdays = WorkspaceSeasonWeekdaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a half-year × Monday-first weekday planning directory.
        workspace_half_year_weekdays = WorkspaceHalfYearWeekdaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a relative-year × Monday-first weekday planning directory.
        workspace_year_weekdays = WorkspaceYearWeekdaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into an ISO-week × Monday-first weekday planning directory.
        workspace_iso_week_weekdays = WorkspaceIsoWeekWeekdaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a week-of-month × Monday-first weekday planning directory.
        workspace_month_week_weekdays = WorkspaceMonthWeekWeekdaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a day-of-month × Monday-first weekday planning directory.
        workspace_month_day_weekdays = WorkspaceMonthDayWeekdaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a day-of-year × Monday-first weekday planning directory.
        workspace_year_day_weekdays = WorkspaceYearDayWeekdaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a UTC-minute × Monday-first weekday planning directory.
        workspace_minute_weekdays = WorkspaceMinuteWeekdaysRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a UTC-minute × UTC-hour time-of-day directory.
        workspace_minute_hours = WorkspaceMinuteHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a relative-year × 6-hour day-part planning directory.
        workspace_year_day_parts = WorkspaceYearDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a calendar-quarter × 6-hour day-part planning directory.
        workspace_quarter_day_parts = WorkspaceQuarterDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a meteorological-season × 6-hour day-part planning directory
        # (distinct from the calendar-quarter directory).
        workspace_season_day_parts = WorkspaceSeasonDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a first/second-half × 6-hour day-part planning directory
        # (distinct from quarters and meteorological seasons).
        workspace_half_year_day_parts = WorkspaceHalfYearDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into an ISO week-of-year × 6-hour day-part planning directory.
        workspace_iso_week_day_parts = WorkspaceIsoWeekDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a week-of-month × 6-hour day-part planning directory.
        workspace_month_week_day_parts = WorkspaceMonthWeekDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a day-of-year × 6-hour day-part planning directory.
        workspace_year_day_day_parts = WorkspaceYearDayDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a week-of-month × UTC-hour planning heatmap directory.
        workspace_month_week_hours = WorkspaceMonthWeekHoursRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        # Same canonical feed derivations as the other time-axis directories,
        # crossed into a day-of-month × 6-hour day-part planning directory.
        workspace_month_day_day_parts = WorkspaceMonthDayDayPartsRepository(
            store,
            projects,
            feeds=feeds,
            clock=clock,
        )
        return cls(
            activity=activity,
            activity_stats=activity_stats,
            activity_calendar=activity_calendar,
            activity_domain_overview=activity_domain_overview,
            activity_overview=activity_overview,
            projects=projects,
            project_feed=project_feed,
            project_calendar=project_calendar,
            project_stats=project_stats,
            project_domain_overview=project_domain_overview,
            project_overview=project_overview,
            assets=assets,
            asset_calendar=asset_calendar,
            asset_feed=asset_feed,
            asset_stats=asset_stats,
            asset_overview=asset_overview,
            asset_domain_overview=asset_domain_overview,
            conversations=conversations,
            conversation_feed=conversation_feed,
            conversation_calendar=conversation_calendar,
            conversation_stats=conversation_stats,
            conversation_domain_overview=conversation_domain_overview,
            conversation_overview=conversation_overview,
            message_overview=message_overview,
            message_feed=message_feed,
            message_calendar=message_calendar,
            message_stats=message_stats,
            message_domain_overview=message_domain_overview,
            collaboration_stats=collaboration_stats,
            collaboration_feed=collaboration_feed,
            collaboration_domain_overview=collaboration_domain_overview,
            collaboration_calendar=collaboration_calendar,
            collaboration_overview=collaboration_overview,
            comment_feed=comment_feed,
            comment_calendar=comment_calendar,
            comment_stats=comment_stats,
            comment_domain_overview=comment_domain_overview,
            comment_overview=comment_overview,
            uploads=uploads,
            upload_feed=upload_feed,
            upload_calendar=upload_calendar,
            upload_overview=upload_overview,
            upload_stats=upload_stats,
            upload_domain_overview=upload_domain_overview,
            user_feed=user_feed,
            user_calendar=user_calendar,
            user_overview=user_overview,
            user_stats=user_stats,
            user_domain_overview=user_domain_overview,
            membership_feed=membership_feed,
            membership_stats=membership_stats,
            membership_calendar=membership_calendar,
            membership_overview=membership_overview,
            membership_domain_overview=membership_domain_overview,
            jobs=jobs,
            job_stats=job_stats,
            job_domain_overview=job_domain_overview,
            job_calendar=job_calendar,
            job_feed=job_feed,
            job_overview=job_overview,
            job_logs=job_logs,
            job_queue=job_queue,
            lineage_feed=lineage_feed,
            lineage_domain_overview=lineage_domain_overview,
            lineage_stats=lineage_stats,
            lineage_calendar=lineage_calendar,
            lineage_overview=lineage_overview,
            operation_feed=operation_feed,
            operation_domain_overview=operation_domain_overview,
            operation_overview=operation_overview,
            operation_stats=operation_stats,
            operation_execution_stats=operation_execution_stats,
            operation_job_feed=operation_job_feed,
            pipeline_stats=pipeline_stats,
            pipeline_feed=pipeline_feed,
            pipeline_calendar=pipeline_calendar,
            pipeline_overview=pipeline_overview,
            chain_overview=chain_overview,
            organization_feed=organization_feed,
            organization_calendar=organization_calendar,
            organization_stats=organization_stats,
            organization_domain_overview=organization_domain_overview,
            organization_overview=organization_overview,
            providers=providers,
            capability_overview=capability_overview,
            capability_stats=capability_stats,
            capability_feed=capability_feed,
            capability_domain_overview=capability_domain_overview,
            provider_feed=provider_feed,
            provider_stats=provider_stats,
            provider_overview=provider_overview,
            provider_domain_overview=provider_domain_overview,
            publish_feed=publish_feed,
            publish_stats=publish_stats,
            publish_calendar=publish_calendar,
            publish_overview=publish_overview,
            publish_domain_overview=publish_domain_overview,
            retry_feed=retry_feed,
            retry_calendar=retry_calendar,
            retry_stats=retry_stats,
            retry_domain_overview=retry_domain_overview,
            retry_overview=retry_overview,
            orchestration=orchestration,
            orchestration_calendar=orchestration_calendar,
            orchestration_feed=orchestration_feed,
            orchestration_stats=orchestration_stats,
            orchestration_overview=orchestration_overview,
            plan_overview=plan_overview,
            run_overview=run_overview,
            auth=auth,
            event_feed=event_feed,
            event_calendar=event_calendar,
            event_stats=event_stats,
            event_domain_overview=event_domain_overview,
            event_overview=event_overview,
            extensions=extensions,
            extension_calendar=extension_calendar,
            extension_feed=extension_feed,
            extension_overview=extension_overview,
            extension_stats=extension_stats,
            extension_domain_overview=extension_domain_overview,
            audit=audit,
            search=search,
            search_feed=search_feed,
            search_calendar=search_calendar,
            search_stats=search_stats,
            search_domain_overview=search_domain_overview,
            search_suggest=search_suggest,
            search_overview=search_overview,
            dashboard=dashboard,
            workspace_health=workspace_health,
            workspace_overview=workspace_overview,
            workspace_projects=workspace_projects,
            workspace_assets=workspace_assets,
            workspace_jobs=workspace_jobs,
            workspace_conversations=workspace_conversations,
            workspace_comments=workspace_comments,
            workspace_uploads=workspace_uploads,
            workspace_publishes=workspace_publishes,
            workspace_events=workspace_events,
            workspace_versions=workspace_versions,
            workspace_lineage=workspace_lineage,
            workspace_activity=workspace_activity,
            workspace_messages=workspace_messages,
            workspace_retries=workspace_retries,
            workspace_extensions=workspace_extensions,
            workspace_providers=workspace_providers,
            workspace_capabilities=workspace_capabilities,
            workspace_operations=workspace_operations,
            workspace_pipelines=workspace_pipelines,
            workspace_tags=workspace_tags,
            workspace_users=workspace_users,
            workspace_organizations=workspace_organizations,
            workspace_memberships=workspace_memberships,
            workspace_search=workspace_search,
            workspace_collaboration=workspace_collaboration,
            workspace_timeline=workspace_timeline,
            workspace_orchestration=workspace_orchestration,
            workspace_calendar=workspace_calendar,
            workspace_stats=workspace_stats,
            workspace_domains=workspace_domains,
            workspace_feeds=workspace_feeds,
            workspace_peaks=workspace_peaks,
            workspace_trends=workspace_trends,
            workspace_streaks=workspace_streaks,
            workspace_weekdays=workspace_weekdays,
            workspace_months=workspace_months,
            workspace_quarters=workspace_quarters,
            workspace_years=workspace_years,
            workspace_month_days=workspace_month_days,
            workspace_year_days=workspace_year_days,
            workspace_weeks=workspace_weeks,
            workspace_month_weeks=workspace_month_weeks,
            workspace_half_years=workspace_half_years,
            workspace_seasons=workspace_seasons,
            workspace_day_types=workspace_day_types,
            workspace_hours=workspace_hours,
            workspace_day_parts=workspace_day_parts,
            workspace_minutes=workspace_minutes,
            workspace_week_hours=workspace_week_hours,
            workspace_month_hours=workspace_month_hours,
            workspace_quarter_hours=workspace_quarter_hours,
            workspace_year_hours=workspace_year_hours,
            workspace_month_day_hours=workspace_month_day_hours,
            workspace_year_week_hours=workspace_year_week_hours,
            workspace_season_hours=workspace_season_hours,
            workspace_half_year_hours=workspace_half_year_hours,
            workspace_year_day_hours=workspace_year_day_hours,
            workspace_day_type_hours=workspace_day_type_hours,
            workspace_day_part_hours=workspace_day_part_hours,
            workspace_weekday_day_parts=workspace_weekday_day_parts,
            workspace_weekday_hours=workspace_weekday_hours,
            workspace_minute_day_parts=workspace_minute_day_parts,
            workspace_day_type_day_parts=workspace_day_type_day_parts,
            workspace_day_type_weekdays=workspace_day_type_weekdays,
            workspace_week_weekdays=workspace_week_weekdays,
            workspace_minute_day_types=workspace_minute_day_types,
            workspace_week_day_types=workspace_week_day_types,
            workspace_month_day_types=workspace_month_day_types,
            workspace_quarter_day_types=workspace_quarter_day_types,
            workspace_season_day_types=workspace_season_day_types,
            workspace_half_year_day_types=workspace_half_year_day_types,
            workspace_year_day_types=workspace_year_day_types,
            workspace_month_day_day_types=workspace_month_day_day_types,
            workspace_year_day_day_types=workspace_year_day_day_types,
            workspace_year_minutes=workspace_year_minutes,
            workspace_half_year_minutes=workspace_half_year_minutes,
            workspace_quarter_minutes=workspace_quarter_minutes,
            workspace_season_minutes=workspace_season_minutes,
            workspace_month_minutes=workspace_month_minutes,
            workspace_iso_week_minutes=workspace_iso_week_minutes,
            workspace_iso_week_hours=workspace_iso_week_hours,
            workspace_iso_week_day_types=workspace_iso_week_day_types,
            workspace_iso_week_month_weeks=workspace_iso_week_month_weeks,
            workspace_iso_week_months=workspace_iso_week_months,
            workspace_iso_week_month_days=workspace_iso_week_month_days,
            workspace_iso_week_half_years=workspace_iso_week_half_years,
            workspace_iso_week_quarters=workspace_iso_week_quarters,
            workspace_iso_week_seasons=workspace_iso_week_seasons,
            workspace_month_week_minutes=workspace_month_week_minutes,
            workspace_month_day_minutes=workspace_month_day_minutes,
            workspace_weekday_minutes=workspace_weekday_minutes,
            workspace_day_type_minutes=workspace_day_type_minutes,
            workspace_month_week_day_types=workspace_month_week_day_types,
            workspace_month_day_parts=workspace_month_day_parts,
            workspace_month_weekdays=workspace_month_weekdays,
            workspace_quarter_weekdays=workspace_quarter_weekdays,
            workspace_season_weekdays=workspace_season_weekdays,
            workspace_half_year_weekdays=workspace_half_year_weekdays,
            workspace_year_weekdays=workspace_year_weekdays,
            workspace_iso_week_weekdays=workspace_iso_week_weekdays,
            workspace_month_week_weekdays=workspace_month_week_weekdays,
            workspace_month_day_weekdays=workspace_month_day_weekdays,
            workspace_year_day_weekdays=workspace_year_day_weekdays,
            workspace_minute_weekdays=workspace_minute_weekdays,
            workspace_minute_hours=workspace_minute_hours,
            workspace_year_day_parts=workspace_year_day_parts,
            workspace_quarter_day_parts=workspace_quarter_day_parts,
            workspace_season_day_parts=workspace_season_day_parts,
            workspace_half_year_day_parts=workspace_half_year_day_parts,
            workspace_iso_week_day_parts=workspace_iso_week_day_parts,
            workspace_month_week_day_parts=workspace_month_week_day_parts,
            workspace_year_day_day_parts=workspace_year_day_day_parts,
            workspace_month_week_hours=workspace_month_week_hours,
            workspace_month_day_day_parts=workspace_month_day_day_parts,
            tags=tags,
            tag_stats=tag_stats,
            tag_feed=tag_feed,
            tag_calendar=tag_calendar,
            tag_domain_overview=tag_domain_overview,
            tag_overview=tag_overview,
            impact=impact,
            version_feed=version_feed,
            version_stats=version_stats,
            version_calendar=version_calendar,
            version_overview=version_overview,
            version_domain_overview=version_domain_overview,
            timeline=timeline,
            timeline_stats=timeline_stats,
            timeline_domain_overview=timeline_domain_overview,
            timeline_calendar=timeline_calendar,
            timeline_overview=timeline_overview,
        )


__all__ = ["Repositories"]
