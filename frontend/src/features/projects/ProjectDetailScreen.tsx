import { useOperations, useProjectDetail } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { PageHeader } from "../../layout/AppLayout";
import { useUiStore } from "../../stores/uiStore";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ActivityCalendarPanel } from "../activity/ActivityCalendarPanel";
import { ActivityDomainOverviewPanel } from "../activity/ActivityDomainOverviewPanel";
import { ActivityOverviewPanel } from "../activity/ActivityOverviewPanel";
import { ActivityStatsPanel } from "../activity/ActivityStatsPanel";
import { WorkspaceActivityBoardPanel } from "../activity/WorkspaceActivityBoardPanel";
import { CommentCalendarPanel } from "../comments/CommentCalendarPanel";
import { CommentDomainOverviewPanel } from "../comments/CommentDomainOverviewPanel";
import { CommentFeedPanel } from "../comments/CommentFeedPanel";
import { CommentOverviewPanel } from "../comments/CommentOverviewPanel";
import { CommentStatsPanel } from "../comments/CommentStatsPanel";
import { WorkspaceCommentBoardPanel } from "../comments/WorkspaceCommentBoardPanel";
import { ExportPanel } from "../export/ExportPanel";
import { EventCalendarPanel } from "../jobs/EventCalendarPanel";
import { EventDomainOverviewPanel } from "../jobs/EventDomainOverviewPanel";
import { EventFeedPanel } from "../jobs/EventFeedPanel";
import { EventOverviewPanel } from "../jobs/EventOverviewPanel";
import { EventStatsPanel } from "../jobs/EventStatsPanel";
import { WorkspaceEventBoardPanel } from "../jobs/WorkspaceEventBoardPanel";
import { JobCalendarPanel } from "../jobs/JobCalendarPanel";
import { JobDomainOverviewPanel } from "../jobs/JobDomainOverviewPanel";
import { JobFeedPanel } from "../jobs/JobFeedPanel";
import { JobEventStreamPanel } from "../jobs/JobEventStreamPanel";
import { JobLogConsole } from "../jobs/JobLogConsole";
import { JobOverviewPanel } from "../jobs/JobOverviewPanel";
import { JobQueuePanel } from "../jobs/JobQueuePanel";
import { JobStatsPanel } from "../jobs/JobStatsPanel";
import { JobsPanel } from "../jobs/JobsPanel";
import { WorkspaceJobBoardPanel } from "../jobs/WorkspaceJobBoardPanel";
import { WorkspaceRetryBoardPanel } from "../jobs/WorkspaceRetryBoardPanel";
import { OrchestrationCalendarPanel } from "../jobs/OrchestrationCalendarPanel";
import { OrchestrationFeedPanel } from "../jobs/OrchestrationFeedPanel";
import { OrchestrationOverviewPanel } from "../jobs/OrchestrationOverviewPanel";
import { OrchestrationStatsPanel } from "../jobs/OrchestrationStatsPanel";
import { WorkspaceOrchestrationBoardPanel } from "../jobs/WorkspaceOrchestrationBoardPanel";
import { PlanOverviewPanel } from "../jobs/PlanOverviewPanel";
import { RunOverviewPanel } from "../jobs/RunOverviewPanel";
import { RetryCalendarPanel } from "../jobs/RetryCalendarPanel";
import { RetryDomainOverviewPanel } from "../jobs/RetryDomainOverviewPanel";
import { RetryFeedPanel } from "../jobs/RetryFeedPanel";
import { RetryOverviewPanel } from "../jobs/RetryOverviewPanel";
import { RetryStatsPanel } from "../jobs/RetryStatsPanel";
import { ConversationCalendarPanel } from "../chat/ConversationCalendarPanel";
import { ConversationDomainOverviewPanel } from "../chat/ConversationDomainOverviewPanel";
import { ConversationFeedPanel } from "../chat/ConversationFeedPanel";
import { ConversationStatsPanel } from "../chat/ConversationStatsPanel";
import { WorkspaceConversationBoardPanel } from "../chat/WorkspaceConversationBoardPanel";
import { MessageCalendarPanel } from "../chat/MessageCalendarPanel";
import { MessageDomainOverviewPanel } from "../chat/MessageDomainOverviewPanel";
import { MessageFeedPanel } from "../chat/MessageFeedPanel";
import { MessageStatsPanel } from "../chat/MessageStatsPanel";
import { WorkspaceMessageBoardPanel } from "../chat/WorkspaceMessageBoardPanel";
import { AuditFeedPanel } from "../lineage/AuditFeedPanel";
import { OperationExecutionStatsPanel } from "../operations/OperationExecutionStatsPanel";
import { OperationJobFeedPanel } from "../operations/OperationJobFeedPanel";
import { LineageCalendarPanel } from "../lineage/LineageCalendarPanel";
import { LineageDomainOverviewPanel } from "../lineage/LineageDomainOverviewPanel";
import { LineageFeedPanel } from "../lineage/LineageFeedPanel";
import { LineageGraph } from "../lineage/LineageGraph";
import { LineageOverviewPanel } from "../lineage/LineageOverviewPanel";
import { LineageStatsPanel } from "../lineage/LineageStatsPanel";
import { WorkspaceLineageBoardPanel } from "../lineage/WorkspaceLineageBoardPanel";
import { StoragePanel } from "../storage/StoragePanel";
import { WorkspaceHealthPanel } from "../workspaces/WorkspaceHealthPanel";
import { WorkspaceOverviewPanel } from "../workspaces/WorkspaceOverviewPanel";
import { LineageView } from "../lineage/LineageView";
import { VersionPanel } from "../assets/VersionPanel";
import { AssetCalendarPanel } from "../assets/AssetCalendarPanel";
import { AssetDomainOverviewPanel } from "../assets/AssetDomainOverviewPanel";
import { AssetFeedPanel } from "../assets/AssetFeedPanel";
import { TagCalendarPanel } from "../tags/TagCalendarPanel";
import { TagDomainOverviewPanel } from "../tags/TagDomainOverviewPanel";
import { TagFeedPanel } from "../tags/TagFeedPanel";
import { TagOverviewPanel } from "../tags/TagOverviewPanel";
import { TagStatsPanel } from "../tags/TagStatsPanel";
import { TimelineCalendarPanel } from "../timeline/TimelineCalendarPanel";
import { TimelineDomainOverviewPanel } from "../timeline/TimelineDomainOverviewPanel";
import { TimelinePanel } from "../timeline/TimelinePanel";
import { TimelineOverviewPanel } from "../timeline/TimelineOverviewPanel";
import { TimelineStatsPanel } from "../timeline/TimelineStatsPanel";
import { WorkspaceTimelineBoardPanel } from "../timeline/WorkspaceTimelineBoardPanel";
import { AssetStatsPanel } from "../assets/AssetStatsPanel";
import { PublishCalendarPanel } from "../assets/PublishCalendarPanel";
import { PublishDomainOverviewPanel } from "../assets/PublishDomainOverviewPanel";
import { PublishFeedPanel } from "../assets/PublishFeedPanel";
import { WorkspacePublishBoardPanel } from "../assets/WorkspacePublishBoardPanel";
import { PublishOverviewPanel } from "../assets/PublishOverviewPanel";
import { PublishStatsPanel } from "../assets/PublishStatsPanel";
import { VersionCalendarPanel } from "../assets/VersionCalendarPanel";
import { VersionDomainOverviewPanel } from "../assets/VersionDomainOverviewPanel";
import { VersionFeedPanel } from "../assets/VersionFeedPanel";
import { VersionOverviewPanel } from "../assets/VersionOverviewPanel";
import { VersionStatsPanel } from "../assets/VersionStatsPanel";
import { WorkspaceVersionBoardPanel } from "../assets/WorkspaceVersionBoardPanel";
import { formatAssetMeta, isPublishAsset, assetTypeTone, assetPreviewUrl } from "../assets/helpers";
import { ChainOverviewPanel } from "./ChainOverviewPanel";
import { PipelineCalendarPanel } from "./PipelineCalendarPanel";
import { PipelineFeedPanel } from "./PipelineFeedPanel";
import { PipelineOverviewPanel } from "./PipelineOverviewPanel";
import { PipelineStatsPanel } from "./PipelineStatsPanel";
import { WorkspacePipelineBoardPanel } from "./WorkspacePipelineBoardPanel";
import { ProjectFeedPanel } from "./ProjectFeedPanel";
import { ProjectOverviewPanel } from "./ProjectOverviewPanel";
import { SearchCalendarPanel } from "../search/SearchCalendarPanel";
import { SearchDomainOverviewPanel } from "../search/SearchDomainOverviewPanel";
import { SearchFeedPanel } from "../search/SearchFeedPanel";
import { SearchOverviewPanel } from "../search/SearchOverviewPanel";
import { SearchStatsPanel } from "../search/SearchStatsPanel";
import { UploadCalendarPanel } from "../uploads/UploadCalendarPanel";
import { UploadFeedPanel } from "../uploads/UploadFeedPanel";
import { UploadOverviewPanel } from "../uploads/UploadOverviewPanel";
import { UploadStatsPanel } from "../uploads/UploadStatsPanel";
import { UploadDomainOverviewPanel } from "../uploads/UploadDomainOverviewPanel";
import { WorkspaceUploadBoardPanel } from "../uploads/WorkspaceUploadBoardPanel";
import { CollaborationCalendarPanel } from "../workspaces/CollaborationCalendarPanel";
import { CollaborationDomainOverviewPanel } from "../workspaces/CollaborationDomainOverviewPanel";
import { CollaborationFeedPanel } from "../workspaces/CollaborationFeedPanel";
import { CollaborationOverviewPanel } from "../workspaces/CollaborationOverviewPanel";
import { CollaborationStatsPanel } from "../workspaces/CollaborationStatsPanel";
import { WorkspaceCollaborationBoardPanel } from "../workspaces/WorkspaceCollaborationBoardPanel";
import { formatProjectUpdatedAtLong } from "./helpers";

function ProjectDetailContent({ projectId }: { readonly projectId: string }) {
  const selectProject = useUiStore((s) => s.selectProject);
  const { data, isPending, isError, error, refetch } = useProjectDetail(projectId);
  const { data: operationCatalog } = useOperations();

  if (isPending) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading project detail">
        <Skeleton className="h-24" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="p-6">
        <EmptyState
          title="Could not load project"
          description={errorMessage(error)}
          action={
            <div className="flex gap-2">
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
              <Button variant="secondary" size="sm" onClick={() => selectProject(null)}>
                Back to projects
              </Button>
            </div>
          }
        />
      </Card>
    );
  }

  if (!data) {
    return (
      <Card className="p-6">
        <EmptyState
          title="Project not found"
          description="The selected project could not be resolved from the mock API."
          action={
            <Button variant="secondary" size="sm" onClick={() => selectProject(null)}>
              Back to projects
            </Button>
          }
        />
      </Card>
    );
  }

  const { project, assets, jobs } = data;
  return (
    <div className="space-y-6">
      <PageHeader
        title={project.name}
        description={project.description ?? "No description"}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              Refresh
            </Button>
            <Button variant="secondary" size="sm" onClick={() => selectProject(null)}>
              Back
            </Button>
          </div>
        }
      />

      <Card className="p-4">
        <SectionHeader title="Project overview" description="Details from useProjectDetail." />
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
          <div>
            <dt className="text-xs text-content-muted">Status</dt>
            <dd className="mt-1">
              <Badge tone={project.archived ? "neutral" : "success"}>
                {project.archived ? "Archived" : "Active"}
              </Badge>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-content-muted">Assets</dt>
            <dd className="mt-1 font-medium text-content">{assets.length}</dd>
          </div>
          <div>
            <dt className="text-xs text-content-muted">Jobs</dt>
            <dd className="mt-1 font-medium text-content">{jobs.length}</dd>
          </div>
          <div>
            <dt className="text-xs text-content-muted">Updated</dt>
            <dd className="mt-1 text-content">{formatProjectUpdatedAtLong(project.updated_at)}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <div className="p-4">
          <SectionHeader
            title="Project assets"
            description="Assets associated with this project (grid summary)."
          />
        </div>
        {assets.length === 0 ? (
          <div className="border-t border-line p-4">
            <EmptyState title="No assets" description="This project has no assets yet." />
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 border-t border-line p-4 sm:grid-cols-3 lg:grid-cols-4">
            {assets.map((asset) => {
              const preview = assetPreviewUrl(asset);
              return (
                <li key={asset.id} className="overflow-hidden rounded-md border border-line bg-surface-raised">
                  <div className="aspect-4/3 bg-surface-overlay">
                    {preview ? (
                      <img src={preview} alt={asset.name} loading="lazy" className="size-full object-cover" />
                    ) : (
                      <div className="grid size-full place-items-center text-2xs uppercase text-content-subtle">
                        {asset.type}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1 p-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-xs font-medium text-content" title={asset.name}>{asset.name}</p>
                      <Badge tone={assetTypeTone(asset.type)}>{asset.type}</Badge>
                    </div>
                    <p className="truncate text-2xs text-content-muted">{formatAssetMeta(asset)}</p>
                    <div>{isPublishAsset(asset) ? <Badge tone="success">Publish</Badge> : <Badge tone="neutral">Output</Badge>}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <ProjectOverviewPanel projectId={projectId} />
      <TimelinePanel
        projectId={projectId}
        title="Project timeline"
        description="A unified, newest-first stream of this project's assets, jobs, conversations, messages, comments and uploads."
      />
      <TimelineStatsPanel
        projectId={projectId}
        title="Project timeline stats"
        description="Authoritative cross-domain metrics from the unified timeline, scoped to this project."
      />
      <TimelineCalendarPanel
        projectId={projectId}
        title="Project timeline calendar"
        description="Authoritative activity days for this project, shown as a UTC heatmap with per-day composition."
      />
      <TimelineOverviewPanel
        projectId={projectId}
        title="Project timeline overview"
        description="Select an entry in this project to inspect its identity, activity and newest siblings."
      />
      <TimelineDomainOverviewPanel
        projectId={projectId}
        title="Project timeline domain overview"
        description="Authoritative entry counts, breakdowns and newest events from this project's unified timeline."
      />
      <WorkspaceTimelineBoardPanel
        projectId={projectId}
        title="Project timeline board"
        description="Newest-first cross-domain entries in this project with authoritative overview counts and a zero-filled per-kind breakdown."
      />
      <ProjectFeedPanel
        orgId={project.org_id}
        title="Organization project feed"
        description="Newest-first projects in this organization, derived from the authoritative project store."
      />
      <StoragePanel projectId={projectId} />
      <WorkspaceHealthPanel
        projectId={projectId}
        title="Project health"
        description="Authoritative provider, job, storage and extension readiness scoped to this project."
      />
      <WorkspaceOverviewPanel
        projectId={projectId}
        title="Project command center"
        description="Authoritative entity counts, readiness and recent activity scoped to this project."
      />
      <WorkspaceActivityBoardPanel
        projectId={projectId}
        title="Project activity board"
        description="Newest-first activity events in this project with authoritative overview counts and a zero-filled asset/publish/job/comment breakdown."
      />
      <ActivityStatsPanel
        projectId={projectId}
        title="Project activity stats"
        description="Authoritative event metrics scoped to this project."
      />
      <ActivityCalendarPanel
        projectId={projectId}
        title="Project activity calendar"
        description="Authoritative activity days for this project, shown as a UTC heatmap with per-day composition."
      />
      <ActivityOverviewPanel
        projectId={projectId}
        title="Project activity overview"
        description="Select an event in this project to inspect its identity, activity and newest siblings."
      />
      <ActivityDomainOverviewPanel
        projectId={projectId}
        title="Project activity domain overview"
        description="Authoritative event counts, breakdowns and newest events scoped to this project."
      />
      <AssetStatsPanel
        projectId={projectId}
        title="Project asset stats"
        description="Authoritative inventory metrics scoped to this project."
      />
      <AssetDomainOverviewPanel
        projectId={projectId}
        title="Project asset overview"
        description="Authoritative inventory counts, breakdowns and newest assets scoped to this project."
      />
      <AssetFeedPanel
        projectId={projectId}
        title="Project asset feed"
        description="Newest-first live assets scoped to this project."
      />
      <AssetCalendarPanel
        projectId={projectId}
        title="Project asset calendar"
        description="Authoritative asset days for this project, shown as a UTC heatmap with per-day composition."
      />
      <TagFeedPanel
        projectId={projectId}
        title="Project tag feed"
        description="Newest-first distinct tags derived from this project's live assets."
      />
      <TagCalendarPanel
        projectId={projectId}
        title="Project tag calendar"
        description="Authoritative tag-application days for this project, shown as a UTC heatmap with per-project composition."
      />
      <TagOverviewPanel
        projectId={projectId}
        title="Project tag overview"
        description="Select a tag in this project to inspect its usage and newest tagged assets."
      />
      <TagStatsPanel
        projectId={projectId}
        title="Project tag stats"
        description="Authoritative tag-index metrics scoped to this project."
      />
      <TagDomainOverviewPanel
        projectId={projectId}
        title="Project tag domain overview"
        description="Authoritative tag counts, breakdowns and newest tags scoped to this project."
      />
      <VersionStatsPanel
        projectId={projectId}
        title="Project version stats"
        description="Authoritative asset version metrics scoped to this project."
      />
      <VersionDomainOverviewPanel
        projectId={projectId}
        title="Project version overview"
        description="Authoritative version counts, breakdowns and newest records scoped to this project."
      />
      <VersionFeedPanel
        projectId={projectId}
        title="Project version feed"
        description="Newest-first asset version records scoped to this project."
      />
      <WorkspaceVersionBoardPanel
        projectId={projectId}
        title="Project version board"
        description="Newest-first asset versions in this project with authoritative overview counts and an ascending version-number breakdown."
      />
      <VersionCalendarPanel
        projectId={projectId}
        title="Project version calendar"
        description="Authoritative asset version days for this project, shown as a UTC heatmap with per-day composition."
      />
      <VersionOverviewPanel
        projectId={projectId}
        title="Project version overview"
        description="Select a version of an asset in this project to inspect its identity and version activity."
      />
      <PublishFeedPanel
        projectId={projectId}
        title="Project published deliverables"
        description="Newest-first published assets scoped to this project."
      />
      <WorkspacePublishBoardPanel
        projectId={projectId}
        title="Project publish board"
        description="Newest-first published assets in this project with authoritative overview counts and a zero-filled asset-type breakdown."
      />
      <PublishOverviewPanel
        projectId={projectId}
        title="Project publication overview"
        description="Select a publication in this project to inspect its receipt identity and publish activity."
      />
      <PublishStatsPanel
        projectId={projectId}
        title="Project publish stats"
        description="Authoritative publish metrics scoped to this project."
      />
      <PublishDomainOverviewPanel
        projectId={projectId}
        title="Project publish overview"
        description="Authoritative publish counts, breakdowns and newest publications scoped to this project."
      />
      <PublishCalendarPanel
        projectId={projectId}
        title="Project publish calendar"
        description="Authoritative publication days for this project, shown as a UTC heatmap with per-day composition."
      />
      <SearchDomainOverviewPanel
        projectId={projectId}
        title="Project search overview"
        description="Authoritative searchable-document counts, breakdowns and newest documents scoped to this project."
      />
      <SearchFeedPanel
        projectId={projectId}
        title="Project search documents"
        description="Newest-first project, asset and conversation documents scoped to this project."
      />
      <SearchOverviewPanel
        projectId={projectId}
        title="Project search document overview"
        description="Select an indexed document in this project to inspect its identity, project index and newest siblings."
      />
      <SearchStatsPanel
        projectId={projectId}
        title="Project search stats"
        description="Authoritative index metrics scoped to this project."
      />
      <SearchCalendarPanel
        projectId={projectId}
        title="Project search calendar"
        description="Authoritative search days for this project, shown as a UTC heatmap with per-day composition."
      />
      <UploadFeedPanel
        projectId={projectId}
        title="Project upload tickets"
        description="Newest-first upload tickets scoped to this project."
      />
      <WorkspaceUploadBoardPanel
        projectId={projectId}
        title="Project upload board"
        description="Newest-first upload tickets in this project with authoritative overview counts and a zero-filled status breakdown."
      />
      <UploadStatsPanel
        projectId={projectId}
        title="Project upload stats"
        description="Authoritative upload-ticket metrics scoped to this project."
      />
      <UploadOverviewPanel
        projectId={projectId}
        title="Project upload overview"
        description="Select an upload ticket in this project to inspect its byte accounting and whole-project activity."
      />
      <UploadDomainOverviewPanel
        projectId={projectId}
        title="Project upload domain overview"
        description="Authoritative upload counts, breakdowns and newest tickets scoped to this project."
      />
      <UploadCalendarPanel
        projectId={projectId}
        title="Project upload calendar"
        description="Authoritative upload-ticket days for this project, shown as a UTC heatmap with per-day composition."
      />
      <LineageStatsPanel
        projectId={projectId}
        title="Project lineage stats"
        description="Authoritative asset relationship metrics scoped to this project."
      />
      <LineageFeedPanel
        projectId={projectId}
        title="Project lineage feed"
        description="Newest-first typed asset relationships scoped to this project."
      />
      <WorkspaceLineageBoardPanel
        projectId={projectId}
        title="Project lineage board"
        description="Newest-first typed relationships in this project with authoritative overview counts and a zero-filled type breakdown."
      />
      <LineageCalendarPanel
        projectId={projectId}
        title="Project lineage calendar"
        description="Authoritative relationship days for this project, shown as a UTC heatmap with per-day composition."
      />
      <LineageOverviewPanel
        projectId={projectId}
        title="Project relationship overview"
        description="Select any relationship in this project to inspect both endpoints and whole-source-asset lineage activity."
      />
      <LineageDomainOverviewPanel
        projectId={projectId}
        title="Project lineage overview"
        description="Authoritative relationship counts, type/project breakdowns and newest links scoped to this project."
      />
      <JobStatsPanel
        projectId={projectId}
        title="Project job stats"
        description="Authoritative execution metrics scoped to this project."
      />
      <JobDomainOverviewPanel
        projectId={projectId}
        title="Project job overview"
        description="Authoritative execution counts, breakdowns and newest jobs scoped to this project."
      />
      <JobCalendarPanel
        projectId={projectId}
        title="Project job calendar"
        description="Authoritative job days for this project, with status and day filters."
      />
      <OperationExecutionStatsPanel
        operations={operationCatalog?.operations ?? []}
        projectId={projectId}
        title="Project operation execution stats"
        description="Select a catalog operation to inspect its authoritative execution history in this project."
      />
      <OperationJobFeedPanel
        operations={operationCatalog?.operations ?? []}
        projectId={projectId}
        title="Project operation job feed"
        description="Select a catalog operation to inspect its newest-first job drill-down in this project."
      />
      <ConversationStatsPanel
        projectId={projectId}
        title="Project conversation stats"
        description="Authoritative message metrics scoped to this project."
      />
      <ConversationDomainOverviewPanel
        projectId={projectId}
        title="Project conversation overview"
        description="Authoritative conversation counts, breakdowns and newest threads scoped to this project."
      />
      <ConversationFeedPanel
        projectId={projectId}
        title="Project conversations"
        description="Newest-first conversations scoped to this project."
      />
      <WorkspaceConversationBoardPanel
        projectId={projectId}
        title="Project conversation board"
        description="Newest-first conversations in this project with authoritative overview counts and a zero-filled last-message-role breakdown."
      />
      <ConversationCalendarPanel
        projectId={projectId}
        title="Project conversation calendar"
        description="Authoritative conversation days scoped to this project, shown as a UTC heatmap."
      />
      <MessageFeedPanel
        projectId={projectId}
        title="Project messages"
        description="Newest-first messages scoped to this project."
      />
      <WorkspaceMessageBoardPanel
        projectId={projectId}
        title="Project message board"
        description="Newest-first messages in this project with authoritative overview counts and a zero-filled role breakdown."
      />
      <MessageStatsPanel
        projectId={projectId}
        title="Project message stats"
        description="Authoritative message metrics scoped to this project."
      />
      <MessageDomainOverviewPanel
        projectId={projectId}
        title="Project message overview"
        description="Authoritative message counts, role/status breakdowns and newest messages scoped to this project."
      />
      <MessageCalendarPanel
        projectId={projectId}
        title="Project message calendar"
        description="Authoritative message days scoped to this project, shown as a UTC heatmap."
      />
      <CommentFeedPanel
        projectId={projectId}
        title="Project comments"
        description="Newest-first collaboration comments scoped to this project."
      />
      <WorkspaceCommentBoardPanel
        projectId={projectId}
        title="Project comment board"
        description="Newest-first comments in this project with authoritative overview counts and a zero-filled asset/project reference breakdown."
      />
      <CommentStatsPanel
        projectId={projectId}
        title="Project comment stats"
        description="Authoritative comment metrics scoped to this project."
      />
      <CommentCalendarPanel
        projectId={projectId}
        title="Project comment calendar"
        description="Authoritative comment days scoped to this project, shown as a UTC heatmap."
      />
      <CommentOverviewPanel
        projectId={projectId}
        title="Project comment overview"
        description="Select any project comment to inspect its identity, reference and comment activity."
      />
      <CommentDomainOverviewPanel
        projectId={projectId}
        title="Project comment domain overview"
        description="Authoritative comment counts, breakdowns and newest comments scoped to this project."
      />
      <PipelineStatsPanel
        projectId={projectId}
        title="Project pipeline stats"
        description="Authoritative training, shot and splat chain metrics scoped to this project."
      />
      <PipelineFeedPanel
        projectId={projectId}
        title="Project pipeline feed"
        description="Newest-first training, shot and splat chains from the authoritative stores, scoped to this project."
      />
      <WorkspacePipelineBoardPanel
        projectId={projectId}
        title="Project pipeline board"
        description="Bounded newest-first chains in this project with authoritative overview counts and zero-filled breakdowns."
      />
      <PipelineCalendarPanel
        projectId={projectId}
        title="Project pipeline calendar"
        description="Authoritative pipeline days from this project's chain feed, shown as a UTC heatmap with kind filters."
      />
      <PipelineOverviewPanel
        projectId={projectId}
        title="Project pipeline overview"
        description="Authoritative pipeline counts, breakdowns and newest chains scoped to this project."
      />
      <ChainOverviewPanel
        projectId={projectId}
        title="Project chain overview"
        description="Select a chain in this project to inspect its authoritative snapshot and newest linked jobs/assets."
      />
      <CollaborationStatsPanel
        projectId={projectId}
        title="Project collaboration stats"
        description="Authoritative presence and comment metrics scoped to this project."
      />
      <CollaborationFeedPanel
        projectId={projectId}
        title="Project collaboration feed"
        description="Newest-first presence and comment signals scoped to this project."
      />
      <WorkspaceCollaborationBoardPanel
        projectId={projectId}
        title="Project collaboration board"
        description="Newest-first presence and comment signals in this project with authoritative overview counts and a zero-filled presence-state breakdown."
      />
      <CollaborationCalendarPanel
        projectId={projectId}
        title="Project collaboration calendar"
        description="Authoritative collaboration days for this project, shown as a UTC heatmap with per-day composition."
      />
      <CollaborationOverviewPanel
        projectId={projectId}
        title="Project collaboration overview"
        description="Select a presence or comment signal in this project to inspect its authoritative snapshot and newest siblings."
      />
      <CollaborationDomainOverviewPanel
        projectId={projectId}
        title="Project collaboration dashboard"
        description="Authoritative presence/comment counts, zero-filled breakdowns and newest signals scoped to this project."
      />
      <OrchestrationStatsPanel
        projectId={projectId}
        title="Project orchestration stats"
        description="Authoritative plan, run and step metrics scoped to this project."
      />
      <OrchestrationFeedPanel
        projectId={projectId}
        title="Project orchestration feed"
        description="Newest-first plans and runs from the authoritative orchestration stores, scoped to this project."
      />
      <OrchestrationCalendarPanel
        projectId={projectId}
        title="Project orchestration calendar"
        description="Authoritative plan/run days for this project, with kind and day filters."
      />
      <OrchestrationOverviewPanel
        projectId={projectId}
        title="Project orchestration overview"
        description="Authoritative orchestration counts, breakdowns and newest plans/runs scoped to this project."
      />
      <WorkspaceOrchestrationBoardPanel
        projectId={projectId}
        title="Project orchestration board"
        description="Newest-first plans and runs in this project with authoritative overview counts and a zero-filled per-stage breakdown."
      />
      <PlanOverviewPanel
        projectId={projectId}
        title="Project plan overview"
        description="Select a plan in this project to inspect its authoritative snapshot, run-stage distribution and newest runs."
      />
      <RunOverviewPanel
        projectId={projectId}
        title="Project run overview"
        description="Select a run in this project to inspect its authoritative snapshot, resolved-job statuses and newest jobs."
      />
      <EventStatsPanel
        projectId={projectId}
        title="Project event stats"
        description="Authoritative job event metrics scoped to this project."
      />
      <EventDomainOverviewPanel
        projectId={projectId}
        title="Project event dashboard"
        description="Authoritative event counts, zero-filled breakdowns and newest events scoped to this project."
      />
      <EventCalendarPanel
        projectId={projectId}
        title="Project event calendar"
        description="Authoritative event days for this project, with type and day filters."
      />
      <EventFeedPanel
        projectId={projectId}
        title="Project job event feed"
        description="Newest-first job events from the authoritative event stream, scoped to this project."
      />
      <EventOverviewPanel
        projectId={projectId}
        title="Project event overview"
        description="Select an event in this project to inspect its authoritative snapshot, whole-job counts and newest siblings."
      />
      <WorkspaceEventBoardPanel
        projectId={projectId}
        title="Project event board"
        description="Newest-first job events in this project with authoritative whole-job counts and a zero-filled event-type breakdown."
      />
      <RetryStatsPanel
        projectId={projectId}
        title="Project retry stats"
        description="Authoritative job retry metrics scoped to this project."
      />
      <RetryDomainOverviewPanel
        projectId={projectId}
        title="Project retry dashboard"
        description="Authoritative retry counts, zero-filled breakdowns and newest retried jobs scoped to this project."
      />
      <RetryCalendarPanel
        projectId={projectId}
        title="Project retry calendar"
        description="Authoritative retry days for this project, with day filters."
      />
      <RetryFeedPanel
        projectId={projectId}
        title="Project job retry feed"
        description="Newest-first retried jobs from the authoritative retry ledger, scoped to this project."
      />
      <WorkspaceRetryBoardPanel
        projectId={projectId}
        title="Project retry board"
        description="Newest-first retried jobs in this project with canonical overview counts and a zero-filled status breakdown."
      />
      <RetryOverviewPanel
        projectId={projectId}
        title="Project retry overview"
        description="Select a retried job in this project to inspect its authoritative snapshot, whole-scope counts and newest siblings."
      />
      <JobQueuePanel
        projectId={projectId}
        projectNames={{ [projectId]: project.name }}
        title="Project dispatch queue"
        description="Authoritative FIFO queue of queued and running jobs in this project."
      />
      <JobFeedPanel
        projectId={projectId}
        title="Project job feed"
        description="Newest-first jobs from the authoritative job store, scoped to this project."
      />
      <WorkspaceJobBoardPanel
        projectId={projectId}
        title="Project job board"
        description="Newest-first jobs in this project with authoritative overview counts and a zero-filled status breakdown."
      />
      <JobsPanel jobs={jobs} title="Project jobs" description="Task panel for this project." />
      <JobOverviewPanel
        jobs={jobs}
        title="Project job overview"
        description="Select a project job to inspect its authoritative snapshot: identity, counts and newest events."
      />
      <JobLogConsole
        jobs={jobs}
        title="Project job log console"
        description="Select a project job to inspect its authoritative execution events."
      />
      <JobEventStreamPanel
        jobs={jobs}
        title="Project job event stream"
        description="Select a project job to inspect its recoverable event stream and resume from its last sequence cursor."
      />
      <VersionPanel assets={assets} />
      <LineageView assets={assets} />
      <LineageGraph assets={assets} />
      <AuditFeedPanel projectId={projectId} />
      <ExportPanel projectId={projectId} />
    </div>
  );
}

export function ProjectDetailScreen({ projectId }: { readonly projectId: string }) {
  return <ProjectDetailContent projectId={projectId} />;
}
