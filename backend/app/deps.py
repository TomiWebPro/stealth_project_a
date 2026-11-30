"""FastAPI dependency providers."""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import Depends, Header, Request

from .adapters import AdapterRegistry
from .config import Settings
from .errors import ApiError
from .exports import ExportService
from .links import ReferenceLinkService
from .publish import PublishService
from .repositories import Repositories
from .repositories.activity import ActivityRepository
from .repositories.activity_stats import ActivityStatsRepository
from .repositories.activity_calendar import ActivityCalendarRepository
from .repositories.activity_domain_overview import ActivityDomainOverviewRepository
from .repositories.activity_overview import ActivityOverviewRepository
from .repositories.auth import AuthRepository
from .repositories.capability_overview import CapabilityOverviewRepository
from .repositories.capability_stats import CapabilityStatsRepository
from .repositories.capability_feed import CapabilityFeedRepository
from .repositories.capability_domain_overview import CapabilityDomainOverviewRepository
from .repositories.assets import AssetRepository
from .repositories.asset_calendar import AssetCalendarRepository
from .repositories.asset_feed import AssetFeedRepository
from .repositories.asset_stats import AssetStatsRepository
from .repositories.asset_overview import AssetOverviewRepository
from .repositories.asset_domain_overview import AssetDomainOverviewRepository
from .repositories.audit import AuditRepository
from .repositories.conversations import ConversationRepository
from .repositories.conversation_feed import ConversationFeedRepository
from .repositories.conversation_calendar import ConversationCalendarRepository
from .repositories.conversation_stats import ConversationStatsRepository
from .repositories.conversation_domain_overview import ConversationDomainOverviewRepository
from .repositories.conversation_overview import ConversationOverviewRepository
from .repositories.message_overview import MessageOverviewRepository
from .repositories.message_feed import MessageFeedRepository
from .repositories.message_calendar import MessageCalendarRepository
from .repositories.message_stats import MessageStatsRepository
from .repositories.message_domain_overview import MessageDomainOverviewRepository
from .repositories.collaboration_stats import CollaborationStatsRepository
from .repositories.collaboration_feed import CollaborationFeedRepository
from .repositories.collaboration_domain_overview import CollaborationDomainOverviewRepository
from .repositories.collaboration_calendar import CollaborationCalendarRepository
from .repositories.collaboration_overview import CollaborationOverviewRepository
from .repositories.comment_feed import CommentFeedRepository
from .repositories.comment_calendar import CommentCalendarRepository
from .repositories.comment_stats import CommentStatsRepository
from .repositories.comment_domain_overview import CommentDomainOverviewRepository
from .repositories.comment_overview import CommentOverviewRepository
from .repositories.dashboard import DashboardRepository
from .repositories.workspace_health import WorkspaceHealthRepository
from .repositories.workspace_overview import WorkspaceOverviewRepository
from .repositories.workspace_projects import WorkspaceProjectsRepository
from .repositories.workspace_assets import WorkspaceAssetsRepository
from .repositories.workspace_jobs import WorkspaceJobsRepository
from .repositories.workspace_conversations import WorkspaceConversationsRepository
from .repositories.workspace_comments import WorkspaceCommentsRepository
from .repositories.workspace_uploads import WorkspaceUploadsRepository
from .repositories.workspace_publishes import WorkspacePublishesRepository
from .repositories.workspace_events import WorkspaceEventsRepository
from .repositories.workspace_versions import WorkspaceVersionsRepository
from .repositories.workspace_lineage import WorkspaceLineageRepository
from .repositories.workspace_activity import WorkspaceActivityRepository
from .repositories.workspace_messages import WorkspaceMessagesRepository
from .repositories.workspace_retries import WorkspaceRetriesRepository
from .repositories.workspace_extensions import WorkspaceExtensionsRepository
from .repositories.workspace_providers import WorkspaceProvidersRepository
from .repositories.workspace_capabilities import WorkspaceCapabilitiesRepository
from .repositories.workspace_operations import WorkspaceOperationsRepository
from .repositories.workspace_pipelines import WorkspacePipelinesRepository
from .repositories.workspace_tags import WorkspaceTagsRepository
from .repositories.workspace_users import WorkspaceUsersRepository
from .repositories.workspace_organizations import WorkspaceOrganizationsRepository
from .repositories.workspace_memberships import WorkspaceMembershipsRepository
from .repositories.workspace_search import WorkspaceSearchRepository
from .repositories.workspace_collaboration import WorkspaceCollaborationRepository
from .repositories.workspace_timeline import WorkspaceTimelineRepository
from .repositories.workspace_orchestration import WorkspaceOrchestrationRepository
from .repositories.workspace_calendar import WorkspaceCalendarRepository
from .repositories.workspace_stats import WorkspaceStatsRepository
from .repositories.workspace_domains import WorkspaceDomainsRepository
from .repositories.workspace_feeds import WorkspaceFeedsRepository
from .repositories.workspace_peaks import WorkspacePeaksRepository
from .repositories.workspace_trends import WorkspaceTrendsRepository
from .repositories.workspace_streaks import WorkspaceStreaksRepository
from .repositories.workspace_weekdays import WorkspaceWeekdaysRepository
from .repositories.workspace_months import WorkspaceMonthsRepository
from .repositories.workspace_quarters import WorkspaceQuartersRepository
from .repositories.workspace_years import WorkspaceYearsRepository
from .repositories.workspace_month_days import WorkspaceMonthDaysRepository
from .repositories.workspace_year_days import WorkspaceYearDaysRepository
from .repositories.workspace_weeks import WorkspaceWeeksRepository
from .repositories.workspace_month_weeks import WorkspaceMonthWeeksRepository
from .repositories.workspace_half_years import WorkspaceHalfYearsRepository
from .repositories.workspace_seasons import WorkspaceSeasonsRepository
from .repositories.workspace_day_types import WorkspaceDayTypesRepository
from .repositories.workspace_hours import WorkspaceHoursRepository
from .repositories.workspace_day_parts import WorkspaceDayPartsRepository
from .repositories.workspace_minutes import WorkspaceMinutesRepository
from .repositories.workspace_week_hours import WorkspaceWeekHoursRepository
from .repositories.workspace_month_hours import WorkspaceMonthHoursRepository
from .repositories.workspace_quarter_hours import WorkspaceQuarterHoursRepository
from .repositories.workspace_year_hours import WorkspaceYearHoursRepository
from .repositories.workspace_month_day_hours import WorkspaceMonthDayHoursRepository
from .repositories.workspace_year_week_hours import WorkspaceYearWeekHoursRepository
from .repositories.workspace_season_hours import WorkspaceSeasonHoursRepository
from .repositories.workspace_half_year_hours import WorkspaceHalfYearHoursRepository
from .repositories.workspace_year_day_hours import WorkspaceYearDayHoursRepository
from .repositories.workspace_day_type_hours import WorkspaceDayTypeHoursRepository
from .repositories.workspace_day_part_hours import WorkspaceDayPartHoursRepository
from .repositories.workspace_weekday_day_parts import WorkspaceWeekdayDayPartsRepository
from .repositories.workspace_weekday_hours import WorkspaceWeekdayHoursRepository
from .repositories.workspace_minute_day_parts import WorkspaceMinuteDayPartsRepository
from .repositories.workspace_day_type_day_parts import WorkspaceDayTypeDayPartsRepository
from .repositories.workspace_day_type_weekdays import WorkspaceDayTypeWeekdaysRepository
from .repositories.workspace_week_weekdays import WorkspaceWeekWeekdaysRepository
from .repositories.workspace_minute_day_types import WorkspaceMinuteDayTypesRepository
from .repositories.workspace_week_day_types import WorkspaceWeekDayTypesRepository
from .repositories.workspace_month_day_types import WorkspaceMonthDayTypesRepository
from .repositories.workspace_quarter_day_types import WorkspaceQuarterDayTypesRepository
from .repositories.workspace_season_day_types import WorkspaceSeasonDayTypesRepository
from .repositories.workspace_half_year_day_types import WorkspaceHalfYearDayTypesRepository
from .repositories.workspace_year_day_types import WorkspaceYearDayTypesRepository
from .repositories.workspace_month_day_day_types import WorkspaceMonthDayDayTypesRepository
from .repositories.workspace_year_day_day_types import WorkspaceYearDayDayTypesRepository
from .repositories.workspace_year_minutes import WorkspaceYearMinutesRepository
from .repositories.workspace_half_year_minutes import WorkspaceHalfYearMinutesRepository
from .repositories.workspace_quarter_minutes import WorkspaceQuarterMinutesRepository
from .repositories.workspace_season_minutes import WorkspaceSeasonMinutesRepository
from .repositories.workspace_month_minutes import WorkspaceMonthMinutesRepository
from .repositories.workspace_iso_week_minutes import WorkspaceIsoWeekMinutesRepository
from .repositories.workspace_iso_week_hours import WorkspaceIsoWeekHoursRepository
from .repositories.workspace_iso_week_day_types import WorkspaceIsoWeekDayTypesRepository
from .repositories.workspace_iso_week_month_weeks import (
    WorkspaceIsoWeekMonthWeeksRepository,
)
from .repositories.workspace_iso_week_months import (
    WorkspaceIsoWeekMonthsRepository,
)
from .repositories.workspace_iso_week_month_days import (
    WorkspaceIsoWeekMonthDaysRepository,
)
from .repositories.workspace_iso_week_half_years import (
    WorkspaceIsoWeekHalfYearsRepository,
)
from .repositories.workspace_iso_week_quarters import (
    WorkspaceIsoWeekQuartersRepository,
)
from .repositories.workspace_iso_week_seasons import (
    WorkspaceIsoWeekSeasonsRepository,
)
from .repositories.workspace_month_week_minutes import WorkspaceMonthWeekMinutesRepository
from .repositories.workspace_month_day_minutes import WorkspaceMonthDayMinutesRepository
from .repositories.workspace_weekday_minutes import WorkspaceWeekdayMinutesRepository
from .repositories.workspace_day_type_minutes import WorkspaceDayTypeMinutesRepository
from .repositories.workspace_month_week_day_types import WorkspaceMonthWeekDayTypesRepository
from .repositories.workspace_month_day_parts import WorkspaceMonthDayPartsRepository
from .repositories.workspace_month_weekdays import WorkspaceMonthWeekdaysRepository
from .repositories.workspace_quarter_weekdays import WorkspaceQuarterWeekdaysRepository
from .repositories.workspace_season_weekdays import WorkspaceSeasonWeekdaysRepository
from .repositories.workspace_half_year_weekdays import WorkspaceHalfYearWeekdaysRepository
from .repositories.workspace_year_weekdays import WorkspaceYearWeekdaysRepository
from .repositories.workspace_iso_week_weekdays import WorkspaceIsoWeekWeekdaysRepository
from .repositories.workspace_month_week_weekdays import WorkspaceMonthWeekWeekdaysRepository
from .repositories.workspace_month_day_weekdays import WorkspaceMonthDayWeekdaysRepository
from .repositories.workspace_year_day_weekdays import WorkspaceYearDayWeekdaysRepository
from .repositories.workspace_minute_weekdays import WorkspaceMinuteWeekdaysRepository
from .repositories.workspace_minute_hours import WorkspaceMinuteHoursRepository
from .repositories.workspace_year_day_parts import WorkspaceYearDayPartsRepository
from .repositories.workspace_quarter_day_parts import WorkspaceQuarterDayPartsRepository
from .repositories.workspace_season_day_parts import WorkspaceSeasonDayPartsRepository
from .repositories.workspace_half_year_day_parts import WorkspaceHalfYearDayPartsRepository
from .repositories.workspace_iso_week_day_parts import WorkspaceIsoWeekDayPartsRepository
from .repositories.workspace_month_week_day_parts import WorkspaceMonthWeekDayPartsRepository
from .repositories.workspace_year_day_day_parts import WorkspaceYearDayDayPartsRepository
from .repositories.workspace_month_week_hours import WorkspaceMonthWeekHoursRepository
from .repositories.workspace_month_day_day_parts import WorkspaceMonthDayDayPartsRepository
from .repositories.event_feed import EventFeedRepository
from .repositories.event_calendar import EventCalendarRepository
from .repositories.event_stats import EventStatsRepository
from .repositories.event_domain_overview import EventDomainOverviewRepository
from .repositories.event_overview import EventOverviewRepository
from .repositories.extensions import ExtensionRepository
from .repositories.extension_calendar import ExtensionCalendarRepository
from .repositories.extension_feed import ExtensionFeedRepository
from .repositories.extension_overview import ExtensionOverviewRepository
from .repositories.extension_stats import ExtensionStatsRepository
from .repositories.extension_domain_overview import ExtensionDomainOverviewRepository
from .repositories.impact import ImpactRepository
from .repositories.lineage_feed import LineageFeedRepository
from .repositories.lineage_domain_overview import LineageDomainOverviewRepository
from .repositories.lineage_stats import LineageStatsRepository
from .repositories.lineage_calendar import LineageCalendarRepository
from .repositories.lineage_overview import LineageOverviewRepository
from .repositories.job_stats import JobStatsRepository
from .repositories.job_domain_overview import JobDomainOverviewRepository
from .repositories.job_calendar import JobCalendarRepository
from .repositories.job_feed import JobFeedRepository
from .repositories.job_overview import JobOverviewRepository
from .repositories.job_logs import JobLogsRepository
from .repositories.job_queue import JobQueueRepository
from .repositories.jobs import JobRepository
from .repositories.operation_feed import OperationFeedRepository
from .repositories.operation_domain_overview import OperationDomainOverviewRepository
from .repositories.operation_overview import OperationOverviewRepository
from .repositories.operation_stats import OperationStatsRepository
from .repositories.operation_execution_stats import OperationExecutionStatsRepository
from .repositories.operation_job_feed import OperationJobFeedRepository
from .repositories.pipeline_stats import PipelineStatsRepository
from .repositories.pipeline_feed import PipelineFeedRepository
from .repositories.pipeline_calendar import PipelineCalendarRepository
from .repositories.pipeline_overview import PipelineOverviewRepository
from .repositories.chain_overview import ChainOverviewRepository
from .repositories.organization_feed import OrganizationFeedRepository
from .repositories.organization_calendar import OrganizationCalendarRepository
from .repositories.organization_stats import OrganizationStatsRepository
from .repositories.organization_domain_overview import OrganizationDomainOverviewRepository
from .repositories.organization_overview import OrganizationOverviewRepository
from .repositories.orchestration import OrchestrationRepository
from .repositories.orchestration_calendar import OrchestrationCalendarRepository
from .repositories.orchestration_feed import OrchestrationFeedRepository
from .repositories.orchestration_stats import OrchestrationStatsRepository
from .repositories.orchestration_overview import OrchestrationOverviewRepository
from .repositories.plan_overview import PlanOverviewRepository
from .repositories.run_overview import RunOverviewRepository
from .repositories.projects import ProjectRepository
from .repositories.project_feed import ProjectFeedRepository
from .repositories.project_calendar import ProjectCalendarRepository
from .repositories.project_stats import ProjectStatsRepository
from .repositories.project_domain_overview import ProjectDomainOverviewRepository
from .repositories.project_overview import ProjectOverviewRepository
from .repositories.provider_feed import ProviderFeedRepository
from .repositories.provider_overview import ProviderOverviewRepository
from .repositories.provider_stats import ProviderStatsRepository
from .repositories.provider_domain_overview import ProviderDomainOverviewRepository
from .repositories.providers import ProviderRepository
from .repositories.publish_feed import PublishFeedRepository
from .repositories.publish_stats import PublishStatsRepository
from .repositories.publish_calendar import PublishCalendarRepository
from .repositories.publish_overview import PublishOverviewRepository
from .repositories.publish_domain_overview import PublishDomainOverviewRepository
from .repositories.retry_feed import RetryFeedRepository
from .repositories.retry_calendar import RetryCalendarRepository
from .repositories.retry_stats import RetryStatsRepository
from .repositories.retry_domain_overview import RetryDomainOverviewRepository
from .repositories.retry_overview import RetryOverviewRepository
from .repositories.search import SearchRepository
from .repositories.search_feed import SearchFeedRepository
from .repositories.search_calendar import SearchCalendarRepository
from .repositories.search_stats import SearchStatsRepository
from .repositories.search_domain_overview import SearchDomainOverviewRepository
from .repositories.search_suggest import SearchSuggestRepository
from .repositories.search_overview import SearchOverviewRepository
from .repositories.tags import TagRepository
from .repositories.tag_stats import TagStatsRepository
from .repositories.tag_feed import TagFeedRepository
from .repositories.tag_calendar import TagCalendarRepository
from .repositories.tag_domain_overview import TagDomainOverviewRepository
from .repositories.tag_overview import TagOverviewRepository
from .repositories.uploads import UploadRepository
from .repositories.upload_feed import UploadFeedRepository
from .repositories.upload_calendar import UploadCalendarRepository
from .repositories.upload_overview import UploadOverviewRepository
from .repositories.upload_stats import UploadStatsRepository
from .repositories.upload_domain_overview import UploadDomainOverviewRepository
from .repositories.user_feed import UserFeedRepository
from .repositories.user_calendar import UserCalendarRepository
from .repositories.user_overview import UserOverviewRepository
from .repositories.user_stats import UserStatsRepository
from .repositories.user_domain_overview import UserDomainOverviewRepository
from .repositories.membership_feed import MembershipFeedRepository
from .repositories.membership_stats import MembershipStatsRepository
from .repositories.membership_calendar import MembershipCalendarRepository
from .repositories.membership_overview import MembershipOverviewRepository
from .repositories.membership_domain_overview import MembershipDomainOverviewRepository
from .repositories.version_feed import VersionFeedRepository
from .repositories.version_stats import VersionStatsRepository
from .repositories.version_calendar import VersionCalendarRepository
from .repositories.version_overview import VersionOverviewRepository
from .repositories.version_domain_overview import VersionDomainOverviewRepository
from .repositories.timeline import TimelineRepository
from .repositories.timeline_stats import TimelineStatsRepository
from .repositories.timeline_domain_overview import TimelineDomainOverviewRepository
from .repositories.timeline_overview import TimelineOverviewRepository
from .repositories.timeline_calendar import TimelineCalendarRepository
from .storage.base import DocumentStore
from .tree import ProjectTree
from .shots import ShotPipelineService
from .splat import SplatPipelineService
from .training import TrainingChainService


def get_settings(request: Request) -> Settings:
    return request.app.state.settings


def get_store(request: Request) -> DocumentStore:
    return request.app.state.store


def get_adapter_registry() -> AdapterRegistry:
    return AdapterRegistry()


def get_project_tree(settings: Annotated[Settings, Depends(get_settings)]) -> ProjectTree:
    return ProjectTree(settings.studio_root)


def get_publish_service(
    assets: Annotated[AssetRepository, Depends(get_asset_repository)],
    projects: Annotated[ProjectRepository, Depends(get_project_repository)],
    tree: Annotated[ProjectTree, Depends(get_project_tree)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> PublishService:
    return PublishService(assets, projects, tree, settings.upload_dir)


def get_link_service(
    tree: Annotated[ProjectTree, Depends(get_project_tree)],
) -> ReferenceLinkService:
    return ReferenceLinkService(tree)


def get_export_service(
    repositories: Annotated[Repositories, Depends(get_repositories)],
    tree: Annotated[ProjectTree, Depends(get_project_tree)],
) -> ExportService:
    return ExportService(repositories.assets, repositories.projects, tree)


def get_training_service(
    store: Annotated[DocumentStore, Depends(get_store)],
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> TrainingChainService:
    return TrainingChainService(
        store,
        repositories.projects,
        repositories.assets,
        repositories.jobs,
    )


def get_shot_service(
    store: Annotated[DocumentStore, Depends(get_store)],
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ShotPipelineService:
    return ShotPipelineService(
        store,
        repositories.projects,
        repositories.assets,
        repositories.jobs,
    )


def get_splat_service(
    store: Annotated[DocumentStore, Depends(get_store)],
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> SplatPipelineService:
    return SplatPipelineService(
        store,
        repositories.projects,
        repositories.assets,
        repositories.jobs,
    )


def get_repositories(request: Request) -> Repositories:
    return request.app.state.repositories


def get_project_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ProjectRepository:
    return repositories.projects


def get_project_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ProjectFeedRepository:
    return repositories.project_feed


def get_project_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ProjectCalendarRepository:
    return repositories.project_calendar


def get_project_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ProjectStatsRepository:
    return repositories.project_stats


def get_project_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ProjectDomainOverviewRepository:
    return repositories.project_domain_overview


def get_project_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ProjectOverviewRepository:
    return repositories.project_overview


def get_asset_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> AssetRepository:
    return repositories.assets


def get_asset_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> AssetCalendarRepository:
    return repositories.asset_calendar


def get_asset_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> AssetFeedRepository:
    return repositories.asset_feed


def get_asset_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> AssetStatsRepository:
    return repositories.asset_stats


def get_asset_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> AssetOverviewRepository:
    return repositories.asset_overview


def get_asset_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> AssetDomainOverviewRepository:
    return repositories.asset_domain_overview


def get_conversation_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ConversationRepository:
    return repositories.conversations


def get_conversation_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ConversationFeedRepository:
    return repositories.conversation_feed


def get_conversation_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ConversationCalendarRepository:
    return repositories.conversation_calendar


def get_conversation_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ConversationStatsRepository:
    return repositories.conversation_stats


def get_conversation_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ConversationDomainOverviewRepository:
    return repositories.conversation_domain_overview


def get_conversation_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ConversationOverviewRepository:
    return repositories.conversation_overview


def get_message_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> MessageOverviewRepository:
    return repositories.message_overview


def get_message_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> MessageFeedRepository:
    return repositories.message_feed


def get_message_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> MessageCalendarRepository:
    return repositories.message_calendar


def get_message_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> MessageStatsRepository:
    return repositories.message_stats


def get_message_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> MessageDomainOverviewRepository:
    return repositories.message_domain_overview


def get_collaboration_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CollaborationStatsRepository:
    return repositories.collaboration_stats


def get_collaboration_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CollaborationFeedRepository:
    return repositories.collaboration_feed


def get_collaboration_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CollaborationDomainOverviewRepository:
    return repositories.collaboration_domain_overview


def get_collaboration_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CollaborationCalendarRepository:
    return repositories.collaboration_calendar


def get_collaboration_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CollaborationOverviewRepository:
    return repositories.collaboration_overview


def get_comment_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CommentFeedRepository:
    return repositories.comment_feed


def get_comment_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CommentCalendarRepository:
    return repositories.comment_calendar


def get_comment_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CommentStatsRepository:
    return repositories.comment_stats


def get_comment_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CommentOverviewRepository:
    return repositories.comment_overview


def get_comment_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CommentDomainOverviewRepository:
    return repositories.comment_domain_overview


def get_upload_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> UploadRepository:
    return repositories.uploads


def get_upload_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> UploadFeedRepository:
    return repositories.upload_feed


def get_upload_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> UploadCalendarRepository:
    return repositories.upload_calendar


def get_upload_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> UploadOverviewRepository:
    return repositories.upload_overview


def get_upload_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> UploadStatsRepository:
    return repositories.upload_stats


def get_upload_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> UploadDomainOverviewRepository:
    return repositories.upload_domain_overview


def get_user_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> UserFeedRepository:
    return repositories.user_feed


def get_user_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> UserCalendarRepository:
    return repositories.user_calendar


def get_user_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> UserOverviewRepository:
    return repositories.user_overview


def get_user_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> UserStatsRepository:
    return repositories.user_stats


def get_user_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> UserDomainOverviewRepository:
    return repositories.user_domain_overview


def get_membership_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> MembershipFeedRepository:
    return repositories.membership_feed


def get_membership_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> MembershipStatsRepository:
    return repositories.membership_stats


def get_membership_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> MembershipCalendarRepository:
    return repositories.membership_calendar


def get_membership_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> MembershipOverviewRepository:
    return repositories.membership_overview


def get_membership_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> MembershipDomainOverviewRepository:
    return repositories.membership_domain_overview


def get_job_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> JobRepository:
    return repositories.jobs


def get_job_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> JobStatsRepository:
    return repositories.job_stats


def get_job_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> JobDomainOverviewRepository:
    return repositories.job_domain_overview


def get_job_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> JobCalendarRepository:
    return repositories.job_calendar


def get_job_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> JobFeedRepository:
    return repositories.job_feed


def get_job_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> JobOverviewRepository:
    return repositories.job_overview


def get_job_logs_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> JobLogsRepository:
    return repositories.job_logs


def get_job_queue_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> JobQueueRepository:
    return repositories.job_queue


def get_lineage_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> LineageFeedRepository:
    return repositories.lineage_feed


def get_lineage_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> LineageDomainOverviewRepository:
    return repositories.lineage_domain_overview


def get_lineage_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> LineageStatsRepository:
    return repositories.lineage_stats


def get_lineage_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> LineageCalendarRepository:
    return repositories.lineage_calendar


def get_lineage_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> LineageOverviewRepository:
    return repositories.lineage_overview


def get_operation_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OperationFeedRepository:
    return repositories.operation_feed


def get_operation_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OperationDomainOverviewRepository:
    return repositories.operation_domain_overview


def get_operation_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OperationOverviewRepository:
    return repositories.operation_overview


def get_operation_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OperationStatsRepository:
    return repositories.operation_stats


def get_operation_execution_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OperationExecutionStatsRepository:
    return repositories.operation_execution_stats


def get_operation_job_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OperationJobFeedRepository:
    return repositories.operation_job_feed


def get_pipeline_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> PipelineStatsRepository:
    return repositories.pipeline_stats


def get_pipeline_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> PipelineFeedRepository:
    return repositories.pipeline_feed


def get_pipeline_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> PipelineCalendarRepository:
    return repositories.pipeline_calendar


def get_pipeline_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> PipelineOverviewRepository:
    return repositories.pipeline_overview


def get_chain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ChainOverviewRepository:
    return repositories.chain_overview


def get_organization_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OrganizationFeedRepository:
    return repositories.organization_feed


def get_organization_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OrganizationCalendarRepository:
    return repositories.organization_calendar


def get_organization_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OrganizationStatsRepository:
    return repositories.organization_stats


def get_organization_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OrganizationDomainOverviewRepository:
    return repositories.organization_domain_overview


def get_organization_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OrganizationOverviewRepository:
    return repositories.organization_overview


def get_provider_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ProviderRepository:
    return repositories.providers


def get_capability_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CapabilityOverviewRepository:
    return repositories.capability_overview


def get_capability_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CapabilityStatsRepository:
    return repositories.capability_stats


def get_capability_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CapabilityFeedRepository:
    return repositories.capability_feed


def get_capability_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> CapabilityDomainOverviewRepository:
    return repositories.capability_domain_overview


def get_provider_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ProviderFeedRepository:
    return repositories.provider_feed


def get_provider_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ProviderStatsRepository:
    return repositories.provider_stats


def get_provider_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ProviderOverviewRepository:
    return repositories.provider_overview


def get_provider_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ProviderDomainOverviewRepository:
    return repositories.provider_domain_overview


def get_publish_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> PublishFeedRepository:
    return repositories.publish_feed


def get_publish_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> PublishStatsRepository:
    return repositories.publish_stats


def get_publish_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> PublishCalendarRepository:
    return repositories.publish_calendar


def get_publish_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> PublishOverviewRepository:
    return repositories.publish_overview


def get_publish_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> PublishDomainOverviewRepository:
    return repositories.publish_domain_overview


def get_retry_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> RetryFeedRepository:
    return repositories.retry_feed


def get_retry_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> RetryCalendarRepository:
    return repositories.retry_calendar


def get_retry_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> RetryStatsRepository:
    return repositories.retry_stats


def get_retry_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> RetryDomainOverviewRepository:
    return repositories.retry_domain_overview


def get_retry_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> RetryOverviewRepository:
    return repositories.retry_overview


def get_orchestration_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OrchestrationRepository:
    return repositories.orchestration


def get_orchestration_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OrchestrationStatsRepository:
    return repositories.orchestration_stats


def get_orchestration_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OrchestrationCalendarRepository:
    return repositories.orchestration_calendar


def get_orchestration_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OrchestrationFeedRepository:
    return repositories.orchestration_feed


def get_orchestration_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> OrchestrationOverviewRepository:
    return repositories.orchestration_overview


def get_plan_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> PlanOverviewRepository:
    return repositories.plan_overview


def get_run_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> RunOverviewRepository:
    return repositories.run_overview


def get_auth_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> AuthRepository:
    return repositories.auth


def get_audit_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> AuditRepository:
    return repositories.audit


def get_activity_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ActivityRepository:
    return repositories.activity


def get_activity_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ActivityStatsRepository:
    return repositories.activity_stats


def get_activity_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ActivityCalendarRepository:
    return repositories.activity_calendar


def get_activity_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ActivityDomainOverviewRepository:
    return repositories.activity_domain_overview


def get_activity_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ActivityOverviewRepository:
    return repositories.activity_overview


def get_event_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> EventFeedRepository:
    return repositories.event_feed


def get_event_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> EventCalendarRepository:
    return repositories.event_calendar


def get_event_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> EventStatsRepository:
    return repositories.event_stats


def get_event_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> EventDomainOverviewRepository:
    return repositories.event_domain_overview


def get_event_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> EventOverviewRepository:
    return repositories.event_overview


def get_extension_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ExtensionRepository:
    return repositories.extensions


def get_extension_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ExtensionCalendarRepository:
    return repositories.extension_calendar


def get_extension_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ExtensionFeedRepository:
    return repositories.extension_feed


def get_extension_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ExtensionOverviewRepository:
    return repositories.extension_overview


def get_extension_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ExtensionStatsRepository:
    return repositories.extension_stats


def get_extension_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ExtensionDomainOverviewRepository:
    return repositories.extension_domain_overview


def get_search_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> SearchRepository:
    return repositories.search


def get_search_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> SearchFeedRepository:
    return repositories.search_feed


def get_search_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> SearchCalendarRepository:
    return repositories.search_calendar


def get_search_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> SearchStatsRepository:
    return repositories.search_stats


def get_search_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> SearchDomainOverviewRepository:
    return repositories.search_domain_overview


def get_search_suggest_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> SearchSuggestRepository:
    return repositories.search_suggest


def get_search_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> SearchOverviewRepository:
    return repositories.search_overview


def get_dashboard_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> DashboardRepository:
    return repositories.dashboard


def get_workspace_health_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceHealthRepository:
    return repositories.workspace_health


def get_workspace_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceOverviewRepository:
    return repositories.workspace_overview


def get_workspace_projects_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceProjectsRepository:
    return repositories.workspace_projects


def get_workspace_assets_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceAssetsRepository:
    return repositories.workspace_assets


def get_workspace_jobs_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceJobsRepository:
    return repositories.workspace_jobs


def get_workspace_conversations_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceConversationsRepository:
    return repositories.workspace_conversations


def get_workspace_comments_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceCommentsRepository:
    return repositories.workspace_comments


def get_workspace_uploads_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceUploadsRepository:
    return repositories.workspace_uploads


def get_workspace_publishes_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspacePublishesRepository:
    return repositories.workspace_publishes


def get_workspace_events_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceEventsRepository:
    return repositories.workspace_events


def get_workspace_versions_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceVersionsRepository:
    return repositories.workspace_versions


def get_workspace_lineage_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceLineageRepository:
    return repositories.workspace_lineage


def get_workspace_activity_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceActivityRepository:
    return repositories.workspace_activity


def get_workspace_messages_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMessagesRepository:
    return repositories.workspace_messages


def get_workspace_retries_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceRetriesRepository:
    return repositories.workspace_retries


def get_workspace_extensions_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceExtensionsRepository:
    return repositories.workspace_extensions


def get_workspace_providers_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceProvidersRepository:
    return repositories.workspace_providers


def get_workspace_capabilities_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceCapabilitiesRepository:
    return repositories.workspace_capabilities


def get_workspace_operations_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceOperationsRepository:
    return repositories.workspace_operations


def get_workspace_pipelines_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspacePipelinesRepository:
    return repositories.workspace_pipelines


def get_workspace_tags_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceTagsRepository:
    return repositories.workspace_tags


def get_workspace_users_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceUsersRepository:
    return repositories.workspace_users


def get_workspace_organizations_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceOrganizationsRepository:
    return repositories.workspace_organizations


def get_workspace_memberships_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMembershipsRepository:
    return repositories.workspace_memberships


def get_workspace_search_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceSearchRepository:
    return repositories.workspace_search


def get_workspace_collaboration_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceCollaborationRepository:
    return repositories.workspace_collaboration


def get_workspace_timeline_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceTimelineRepository:
    return repositories.workspace_timeline


def get_workspace_orchestration_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceOrchestrationRepository:
    return repositories.workspace_orchestration


def get_workspace_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceCalendarRepository:
    return repositories.workspace_calendar


def get_workspace_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceStatsRepository:
    return repositories.workspace_stats


def get_workspace_domains_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceDomainsRepository:
    return repositories.workspace_domains


def get_workspace_feeds_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceFeedsRepository:
    return repositories.workspace_feeds


def get_workspace_peaks_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspacePeaksRepository:
    return repositories.workspace_peaks


def get_workspace_trends_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceTrendsRepository:
    return repositories.workspace_trends


def get_workspace_streaks_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceStreaksRepository:
    return repositories.workspace_streaks


def get_workspace_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceWeekdaysRepository:
    return repositories.workspace_weekdays


def get_workspace_months_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthsRepository:
    return repositories.workspace_months


def get_workspace_quarters_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceQuartersRepository:
    return repositories.workspace_quarters


def get_workspace_years_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceYearsRepository:
    return repositories.workspace_years


def get_workspace_month_days_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthDaysRepository:
    return repositories.workspace_month_days


def get_workspace_year_days_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceYearDaysRepository:
    return repositories.workspace_year_days


def get_workspace_weeks_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceWeeksRepository:
    return repositories.workspace_weeks


def get_workspace_month_weeks_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthWeeksRepository:
    return repositories.workspace_month_weeks


def get_workspace_half_years_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceHalfYearsRepository:
    return repositories.workspace_half_years


def get_workspace_seasons_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceSeasonsRepository:
    return repositories.workspace_seasons


def get_workspace_day_types_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceDayTypesRepository:
    return repositories.workspace_day_types


def get_workspace_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceHoursRepository:
    return repositories.workspace_hours


def get_workspace_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceDayPartsRepository:
    return repositories.workspace_day_parts


def get_workspace_minutes_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMinutesRepository:
    return repositories.workspace_minutes


def get_workspace_week_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceWeekHoursRepository:
    return repositories.workspace_week_hours


def get_workspace_month_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthHoursRepository:
    return repositories.workspace_month_hours


def get_workspace_quarter_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceQuarterHoursRepository:
    return repositories.workspace_quarter_hours


def get_workspace_year_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceYearHoursRepository:
    return repositories.workspace_year_hours


def get_workspace_month_day_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthDayHoursRepository:
    return repositories.workspace_month_day_hours


def get_workspace_year_week_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceYearWeekHoursRepository:
    return repositories.workspace_year_week_hours


def get_workspace_season_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceSeasonHoursRepository:
    return repositories.workspace_season_hours


def get_workspace_half_year_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceHalfYearHoursRepository:
    return repositories.workspace_half_year_hours


def get_workspace_year_day_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceYearDayHoursRepository:
    return repositories.workspace_year_day_hours


def get_workspace_day_type_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceDayTypeHoursRepository:
    return repositories.workspace_day_type_hours


def get_workspace_day_part_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceDayPartHoursRepository:
    return repositories.workspace_day_part_hours


def get_workspace_weekday_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceWeekdayDayPartsRepository:
    return repositories.workspace_weekday_day_parts


def get_workspace_weekday_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceWeekdayHoursRepository:
    return repositories.workspace_weekday_hours


def get_workspace_minute_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMinuteDayPartsRepository:
    return repositories.workspace_minute_day_parts


def get_workspace_day_type_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceDayTypeDayPartsRepository:
    return repositories.workspace_day_type_day_parts


def get_workspace_day_type_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceDayTypeWeekdaysRepository:
    return repositories.workspace_day_type_weekdays


def get_workspace_week_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceWeekWeekdaysRepository:
    return repositories.workspace_week_weekdays


def get_workspace_minute_day_types_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMinuteDayTypesRepository:
    return repositories.workspace_minute_day_types


def get_workspace_week_day_types_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceWeekDayTypesRepository:
    return repositories.workspace_week_day_types


def get_workspace_month_day_types_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthDayTypesRepository:
    return repositories.workspace_month_day_types


def get_workspace_quarter_day_types_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceQuarterDayTypesRepository:
    return repositories.workspace_quarter_day_types


def get_workspace_season_day_types_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceSeasonDayTypesRepository:
    return repositories.workspace_season_day_types


def get_workspace_half_year_day_types_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceHalfYearDayTypesRepository:
    return repositories.workspace_half_year_day_types


def get_workspace_year_day_types_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceYearDayTypesRepository:
    return repositories.workspace_year_day_types


def get_workspace_month_day_day_types_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthDayDayTypesRepository:
    return repositories.workspace_month_day_day_types


def get_workspace_year_day_day_types_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceYearDayDayTypesRepository:
    return repositories.workspace_year_day_day_types


def get_workspace_year_minutes_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceYearMinutesRepository:
    return repositories.workspace_year_minutes


def get_workspace_half_year_minutes_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceHalfYearMinutesRepository:
    return repositories.workspace_half_year_minutes


def get_workspace_quarter_minutes_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceQuarterMinutesRepository:
    return repositories.workspace_quarter_minutes


def get_workspace_season_minutes_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceSeasonMinutesRepository:
    return repositories.workspace_season_minutes


def get_workspace_month_minutes_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthMinutesRepository:
    return repositories.workspace_month_minutes


def get_workspace_iso_week_minutes_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceIsoWeekMinutesRepository:
    return repositories.workspace_iso_week_minutes


def get_workspace_iso_week_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceIsoWeekHoursRepository:
    return repositories.workspace_iso_week_hours


def get_workspace_iso_week_day_types_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceIsoWeekDayTypesRepository:
    return repositories.workspace_iso_week_day_types


def get_workspace_iso_week_month_weeks_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceIsoWeekMonthWeeksRepository:
    return repositories.workspace_iso_week_month_weeks


def get_workspace_iso_week_months_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceIsoWeekMonthsRepository:
    return repositories.workspace_iso_week_months


def get_workspace_iso_week_month_days_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceIsoWeekMonthDaysRepository:
    return repositories.workspace_iso_week_month_days


def get_workspace_iso_week_half_years_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceIsoWeekHalfYearsRepository:
    return repositories.workspace_iso_week_half_years


def get_workspace_iso_week_quarters_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceIsoWeekQuartersRepository:
    return repositories.workspace_iso_week_quarters


def get_workspace_iso_week_seasons_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceIsoWeekSeasonsRepository:
    return repositories.workspace_iso_week_seasons


def get_workspace_month_week_minutes_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthWeekMinutesRepository:
    return repositories.workspace_month_week_minutes


def get_workspace_month_day_minutes_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthDayMinutesRepository:
    return repositories.workspace_month_day_minutes


def get_workspace_weekday_minutes_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceWeekdayMinutesRepository:
    return repositories.workspace_weekday_minutes


def get_workspace_day_type_minutes_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceDayTypeMinutesRepository:
    return repositories.workspace_day_type_minutes


def get_workspace_month_week_day_types_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthWeekDayTypesRepository:
    return repositories.workspace_month_week_day_types


def get_workspace_month_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthDayPartsRepository:
    return repositories.workspace_month_day_parts


def get_workspace_month_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthWeekdaysRepository:
    return repositories.workspace_month_weekdays


def get_workspace_quarter_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceQuarterWeekdaysRepository:
    return repositories.workspace_quarter_weekdays


def get_workspace_season_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceSeasonWeekdaysRepository:
    return repositories.workspace_season_weekdays


def get_workspace_half_year_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceHalfYearWeekdaysRepository:
    return repositories.workspace_half_year_weekdays


def get_workspace_year_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceYearWeekdaysRepository:
    return repositories.workspace_year_weekdays


def get_workspace_iso_week_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceIsoWeekWeekdaysRepository:
    return repositories.workspace_iso_week_weekdays


def get_workspace_month_week_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthWeekWeekdaysRepository:
    return repositories.workspace_month_week_weekdays


def get_workspace_month_day_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthDayWeekdaysRepository:
    return repositories.workspace_month_day_weekdays


def get_workspace_year_day_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceYearDayWeekdaysRepository:
    return repositories.workspace_year_day_weekdays


def get_workspace_minute_weekdays_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMinuteWeekdaysRepository:
    return repositories.workspace_minute_weekdays


def get_workspace_minute_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMinuteHoursRepository:
    return repositories.workspace_minute_hours


def get_workspace_year_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceYearDayPartsRepository:
    return repositories.workspace_year_day_parts


def get_workspace_quarter_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceQuarterDayPartsRepository:
    return repositories.workspace_quarter_day_parts


def get_workspace_season_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceSeasonDayPartsRepository:
    return repositories.workspace_season_day_parts


def get_workspace_half_year_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceHalfYearDayPartsRepository:
    return repositories.workspace_half_year_day_parts


def get_workspace_iso_week_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceIsoWeekDayPartsRepository:
    return repositories.workspace_iso_week_day_parts


def get_workspace_month_week_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthWeekDayPartsRepository:
    return repositories.workspace_month_week_day_parts


def get_workspace_year_day_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceYearDayDayPartsRepository:
    return repositories.workspace_year_day_day_parts


def get_workspace_month_week_hours_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthWeekHoursRepository:
    return repositories.workspace_month_week_hours


def get_workspace_month_day_day_parts_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> WorkspaceMonthDayDayPartsRepository:
    return repositories.workspace_month_day_day_parts


def get_tag_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> TagRepository:
    return repositories.tags


def get_tag_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> TagStatsRepository:
    return repositories.tag_stats


def get_tag_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> TagFeedRepository:
    return repositories.tag_feed


def get_tag_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> TagCalendarRepository:
    return repositories.tag_calendar


def get_tag_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> TagDomainOverviewRepository:
    return repositories.tag_domain_overview


def get_tag_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> TagOverviewRepository:
    return repositories.tag_overview


def get_impact_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> ImpactRepository:
    return repositories.impact


def get_version_feed_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> VersionFeedRepository:
    return repositories.version_feed


def get_version_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> VersionStatsRepository:
    return repositories.version_stats


def get_version_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> VersionCalendarRepository:
    return repositories.version_calendar


def get_version_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> VersionOverviewRepository:
    return repositories.version_overview


def get_version_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> VersionDomainOverviewRepository:
    return repositories.version_domain_overview


def get_timeline_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> TimelineRepository:
    return repositories.timeline


def get_timeline_stats_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> TimelineStatsRepository:
    return repositories.timeline_stats


def get_timeline_domain_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> TimelineDomainOverviewRepository:
    return repositories.timeline_domain_overview


def get_timeline_overview_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> TimelineOverviewRepository:
    return repositories.timeline_overview


def get_timeline_calendar_repository(
    repositories: Annotated[Repositories, Depends(get_repositories)],
) -> TimelineCalendarRepository:
    return repositories.timeline_calendar


def get_bearer_token(
    authorization: Annotated[str | None, Header(alias="Authorization")] = None,
) -> str:
    """Extract an access token from ``Authorization: Bearer <token>``."""
    if not authorization or not authorization.lower().startswith("bearer "):
        raise ApiError(
            "A bearer access token is required.",
            status_code=401,
            code="unauthorized",
        )
    token = authorization.split(None, 1)[1].strip()
    if not token:
        raise ApiError("A bearer access token is required.", status_code=401, code="unauthorized")
    return token


def get_current_user_id(
    settings: Annotated[Settings, Depends(get_settings)],
    x_user_id: Annotated[UUID | None, Header(alias="X-User-Id")] = None,
) -> UUID:
    """Resolve the acting user.

    Until the auth service lands, callers may supply ``X-User-Id``/``X-Org-Id``
    headers; otherwise the configured development identity is used.
    """
    return x_user_id or settings.default_user_id


def get_current_org_id(
    settings: Annotated[Settings, Depends(get_settings)],
    x_org_id: Annotated[UUID | None, Header(alias="X-Org-Id")] = None,
) -> UUID:
    return x_org_id or settings.default_org_id


__all__ = [
    "get_activity_repository",
    "get_activity_stats_repository",
    "get_activity_calendar_repository",
    "get_activity_domain_overview_repository",
    "get_activity_overview_repository",
    "get_adapter_registry",
    "get_asset_repository",
    "get_asset_calendar_repository",
    "get_asset_feed_repository",
    "get_asset_stats_repository",
    "get_asset_overview_repository",
    "get_asset_domain_overview_repository",
    "get_audit_repository",
    "get_auth_repository",
    "get_bearer_token",
    "get_capability_overview_repository",
    "get_capability_stats_repository",
    "get_capability_feed_repository",
    "get_capability_domain_overview_repository",
    "get_collaboration_stats_repository",
    "get_collaboration_feed_repository",
    "get_collaboration_domain_overview_repository",
    "get_collaboration_calendar_repository",
    "get_collaboration_overview_repository",
    "get_comment_feed_repository",
    "get_comment_calendar_repository",
    "get_comment_stats_repository",
    "get_comment_overview_repository",
    "get_comment_domain_overview_repository",
    "get_conversation_repository",
    "get_conversation_feed_repository",
    "get_conversation_calendar_repository",
    "get_conversation_stats_repository",
    "get_conversation_domain_overview_repository",
    "get_conversation_overview_repository",
    "get_message_overview_repository",
    "get_message_feed_repository",
    "get_message_calendar_repository",
    "get_message_stats_repository",
    "get_message_domain_overview_repository",
    "get_dashboard_repository",
    "get_workspace_health_repository",
    "get_workspace_overview_repository",
    "get_workspace_projects_repository",
    "get_workspace_assets_repository",
    "get_workspace_jobs_repository",
    "get_workspace_conversations_repository",
    "get_workspace_comments_repository",
    "get_workspace_uploads_repository",
    "get_workspace_publishes_repository",
    "get_workspace_events_repository",
    "get_workspace_versions_repository",
    "get_workspace_lineage_repository",
    "get_workspace_activity_repository",
    "get_workspace_messages_repository",
    "get_workspace_retries_repository",
    "get_workspace_extensions_repository",
    "get_workspace_providers_repository",
    "get_workspace_capabilities_repository",
    "get_workspace_tags_repository",
    "get_workspace_users_repository",
    "get_workspace_organizations_repository",
    "get_workspace_memberships_repository",
    "get_workspace_search_repository",
    "get_workspace_collaboration_repository",
    "get_workspace_timeline_repository",
    "get_workspace_orchestration_repository",
    "get_workspace_calendar_repository",
    "get_workspace_stats_repository",
    "get_workspace_domains_repository",
    "get_workspace_feeds_repository",
    "get_workspace_peaks_repository",
    "get_workspace_trends_repository",
    "get_workspace_streaks_repository",
    "get_workspace_weekdays_repository",
    "get_workspace_months_repository",
    "get_workspace_quarters_repository",
    "get_workspace_years_repository",
    "get_workspace_month_days_repository",
    "get_workspace_year_days_repository",
    "get_workspace_weeks_repository",
    "get_workspace_month_weeks_repository",
    "get_workspace_half_years_repository",
    "get_workspace_seasons_repository",
    "get_workspace_day_types_repository",
    "get_workspace_hours_repository",
    "get_workspace_day_parts_repository",
    "get_workspace_minutes_repository",
    "get_workspace_week_hours_repository",
    "get_workspace_month_hours_repository",
    "get_workspace_quarter_hours_repository",
    "get_workspace_year_hours_repository",
    "get_workspace_month_day_hours_repository",
    "get_workspace_year_week_hours_repository",
    "get_workspace_season_hours_repository",
    "get_workspace_half_year_hours_repository",
    "get_workspace_year_day_hours_repository",
    "get_workspace_day_type_hours_repository",
    "get_workspace_day_part_hours_repository",
    "get_workspace_weekday_day_parts_repository",
    "get_workspace_weekday_hours_repository",
    "get_workspace_minute_day_parts_repository",
    "get_workspace_day_type_day_parts_repository",
    "get_workspace_day_type_weekdays_repository",
    "get_workspace_week_weekdays_repository",
    "get_workspace_minute_day_types_repository",
    "get_workspace_week_day_types_repository",
    "get_workspace_month_day_types_repository",
    "get_workspace_quarter_day_types_repository",
    "get_workspace_season_day_types_repository",
    "get_workspace_half_year_day_types_repository",
    "get_workspace_year_day_types_repository",
    "get_workspace_month_day_day_types_repository",
    "get_workspace_year_day_day_types_repository",
    "get_workspace_year_minutes_repository",
    "get_workspace_half_year_minutes_repository",
    "get_workspace_quarter_minutes_repository",
    "get_workspace_season_minutes_repository",
    "get_workspace_month_minutes_repository",
    "get_workspace_iso_week_minutes_repository",
    "get_workspace_iso_week_hours_repository",
    "get_workspace_iso_week_day_types_repository",
    "get_workspace_iso_week_month_weeks_repository",
    "get_workspace_iso_week_months_repository",
    "get_workspace_iso_week_month_days_repository",
    "get_workspace_iso_week_half_years_repository",
    "get_workspace_iso_week_quarters_repository",
    "get_workspace_iso_week_seasons_repository",
    "get_workspace_month_week_minutes_repository",
    "get_workspace_month_day_minutes_repository",
    "get_workspace_weekday_minutes_repository",
    "get_workspace_day_type_minutes_repository",
    "get_workspace_month_week_day_types_repository",
    "get_workspace_month_day_parts_repository",
    "get_workspace_month_weekdays_repository",
    "get_workspace_quarter_weekdays_repository",
    "get_workspace_season_weekdays_repository",
    "get_workspace_half_year_weekdays_repository",
    "get_workspace_year_weekdays_repository",
    "get_workspace_iso_week_weekdays_repository",
    "get_workspace_month_week_weekdays_repository",
    "get_workspace_month_day_weekdays_repository",
    "get_workspace_year_day_weekdays_repository",
    "get_workspace_minute_weekdays_repository",
    "get_workspace_minute_hours_repository",
    "get_workspace_year_day_parts_repository",
    "get_workspace_quarter_day_parts_repository",
    "get_workspace_season_day_parts_repository",
    "get_workspace_half_year_day_parts_repository",
    "get_workspace_iso_week_day_parts_repository",
    "get_workspace_month_week_day_parts_repository",
    "get_workspace_year_day_day_parts_repository",
    "get_workspace_month_week_hours_repository",
    "get_workspace_month_day_day_parts_repository",
    "get_event_feed_repository",
    "get_event_calendar_repository",
    "get_event_stats_repository",
    "get_event_domain_overview_repository",
    "get_event_overview_repository",
    "get_extension_repository",
    "get_extension_calendar_repository",
    "get_extension_feed_repository",
    "get_extension_overview_repository",
    "get_extension_stats_repository",
    "get_extension_domain_overview_repository",
    "get_impact_repository",
    "get_current_org_id",
    "get_export_service",
    "get_current_user_id",
    "get_job_repository",
    "get_job_stats_repository",
    "get_job_domain_overview_repository",
    "get_job_calendar_repository",
    "get_job_feed_repository",
    "get_job_overview_repository",
    "get_job_logs_repository",
    "get_job_queue_repository",
    "get_lineage_feed_repository",
    "get_lineage_domain_overview_repository",
    "get_lineage_stats_repository",
    "get_lineage_calendar_repository",
    "get_lineage_overview_repository",
    "get_link_service",
    "get_operation_feed_repository",
    "get_operation_domain_overview_repository",
    "get_operation_overview_repository",
    "get_operation_stats_repository",
    "get_operation_execution_stats_repository",
    "get_operation_job_feed_repository",
    "get_pipeline_stats_repository",
    "get_pipeline_feed_repository",
    "get_pipeline_calendar_repository",
    "get_pipeline_overview_repository",
    "get_chain_overview_repository",
    "get_organization_feed_repository",
    "get_organization_calendar_repository",
    "get_organization_stats_repository",
    "get_organization_domain_overview_repository",
    "get_organization_overview_repository",
    "get_orchestration_repository",
    "get_orchestration_calendar_repository",
    "get_orchestration_feed_repository",
    "get_orchestration_stats_repository",
    "get_orchestration_overview_repository",
    "get_plan_overview_repository",
    "get_run_overview_repository",
    "get_project_repository",
    "get_project_feed_repository",
    "get_project_calendar_repository",
    "get_project_stats_repository",
    "get_project_domain_overview_repository",
    "get_project_overview_repository",
    "get_project_tree",
    "get_provider_feed_repository",
    "get_provider_overview_repository",
    "get_provider_domain_overview_repository",
    "get_provider_repository",
    "get_provider_stats_repository",
    "get_publish_feed_repository",
    "get_publish_stats_repository",
    "get_publish_calendar_repository",
    "get_publish_overview_repository",
    "get_publish_domain_overview_repository",
    "get_retry_feed_repository",
    "get_retry_calendar_repository",
    "get_retry_stats_repository",
    "get_retry_domain_overview_repository",
    "get_retry_overview_repository",
    "get_publish_service",
    "get_repositories",
    "get_settings",
    "get_shot_service",
    "get_splat_service",
    "get_search_repository",
    "get_search_feed_repository",
    "get_search_calendar_repository",
    "get_search_stats_repository",
    "get_search_domain_overview_repository",
    "get_search_suggest_repository",
    "get_search_overview_repository",
    "get_tag_repository",
    "get_tag_stats_repository",
    "get_tag_feed_repository",
    "get_tag_calendar_repository",
    "get_tag_domain_overview_repository",
    "get_tag_overview_repository",
    "get_store",
    "get_training_service",
    "get_upload_repository",
    "get_upload_feed_repository",
    "get_upload_calendar_repository",
    "get_upload_overview_repository",
    "get_upload_stats_repository",
    "get_upload_domain_overview_repository",
    "get_user_feed_repository",
    "get_user_calendar_repository",
    "get_user_overview_repository",
    "get_user_stats_repository",
    "get_user_domain_overview_repository",
    "get_membership_feed_repository",
    "get_membership_stats_repository",
    "get_membership_calendar_repository",
    "get_membership_overview_repository",
    "get_membership_domain_overview_repository",
    "get_version_feed_repository",
    "get_version_stats_repository",
    "get_version_calendar_repository",
    "get_version_overview_repository",
    "get_version_domain_overview_repository",
    "get_timeline_repository",
    "get_timeline_stats_repository",
    "get_timeline_domain_overview_repository",
    "get_timeline_overview_repository",
    "get_timeline_calendar_repository",
]
