import { useHomeSummary } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { ProjectListItem, ProviderListItem } from "../../lib/homeSummary";
import type { Asset, Job } from "../../lib/types";
import { PageHeader } from "../../layout/AppLayout";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProgressBar } from "../../ui/ProgressBar";
import { ActivityCalendarPanel } from "../activity/ActivityCalendarPanel";
import { ActivityDomainOverviewPanel } from "../activity/ActivityDomainOverviewPanel";
import { ActivityFeedPanel } from "../activity/ActivityFeedPanel";
import { ActivityOverviewPanel } from "../activity/ActivityOverviewPanel";
import { ActivityStatsPanel } from "../activity/ActivityStatsPanel";
import { WorkspaceActivityBoardPanel } from "../activity/WorkspaceActivityBoardPanel";
import { CommentCalendarPanel } from "../comments/CommentCalendarPanel";
import { CommentDomainOverviewPanel } from "../comments/CommentDomainOverviewPanel";
import { CommentFeedPanel } from "../comments/CommentFeedPanel";
import { CommentOverviewPanel } from "../comments/CommentOverviewPanel";
import { CommentStatsPanel } from "../comments/CommentStatsPanel";
import { WorkspaceCommentBoardPanel } from "../comments/WorkspaceCommentBoardPanel";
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
import { ConversationCalendarPanel } from "../chat/ConversationCalendarPanel";
import { ConversationDomainOverviewPanel } from "../chat/ConversationDomainOverviewPanel";
import { ConversationFeedPanel } from "../chat/ConversationFeedPanel";
import { ConversationStatsPanel } from "../chat/ConversationStatsPanel";
import { MessageCalendarPanel } from "../chat/MessageCalendarPanel";
import { MessageDomainOverviewPanel } from "../chat/MessageDomainOverviewPanel";
import { MessageFeedPanel } from "../chat/MessageFeedPanel";
import { MessageStatsPanel } from "../chat/MessageStatsPanel";
import { WorkspaceMessageBoardPanel } from "../chat/WorkspaceMessageBoardPanel";
import { ProjectStatsPanel } from "../projects/ProjectStatsPanel";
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
import { OrganizationStatsPanel } from "../workspaces/OrganizationStatsPanel";
import { UserFeedPanel } from "../workspaces/UserFeedPanel";
import { UserStatsPanel } from "../workspaces/UserStatsPanel";
import { WorkspaceAssetBoardPanel } from "../workspaces/WorkspaceAssetBoardPanel";
import { WorkspaceHealthPanel } from "../workspaces/WorkspaceHealthPanel";
import { WorkspaceOverviewPanel } from "../workspaces/WorkspaceOverviewPanel";
import { WorkspaceProjectBoardPanel } from "../workspaces/WorkspaceProjectBoardPanel";
import { DashboardPanel } from "./DashboardPanel";
import {
  assetTypeTone,
  formatRelative,
  jobStatusTone,
  providerStatusTone,
} from "./format";

function StatCard({ label, value }: { readonly label: string; readonly value: number }) {
  return (
    <Card className="p-4">
      <p className="text-2xs font-semibold uppercase tracking-wider text-content-subtle">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-content">{value}</p>
    </Card>
  );
}

function ProjectRow({ project }: { readonly project: ProjectListItem }) {
  return (
    <li className="flex items-center justify-between gap-4 px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-content">{project.name}</p>
        <p className="truncate text-xs text-content-muted">{project.description}</p>
      </div>
      <div className="flex shrink-0 items-center gap-3 text-xs text-content-muted">
        <span className="tabular-nums">{project.assetCount} assets</span>
        <span aria-hidden="true">·</span>
        <time dateTime={project.updatedAt}>{formatRelative(project.updatedAt)}</time>
      </div>
    </li>
  );
}

function AssetTile({ asset }: { readonly asset: Asset }) {
  const previewUrl = asset.preview_url ?? asset.thumbnail_url;
  // `props` is optional in the contract; narrow once here so the markup stays
  // free of repeated optional-chaining.
  const width = asset.props?.width ?? undefined;
  const height = asset.props?.height ?? undefined;

  return (
    <li className="overflow-hidden rounded-md border border-line bg-surface-raised">
      <div className="aspect-4/3 w-full bg-surface-overlay">
        {previewUrl ? (
          <img
            src={previewUrl}
            alt={asset.name}
            width={width}
            height={height}
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <div className="grid size-full place-items-center text-2xs uppercase tracking-wider text-content-subtle">
            {asset.type}
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 p-2">
        <p className="truncate text-xs text-content" title={asset.name}>
          {asset.name}
        </p>
        <Badge tone={assetTypeTone(asset.type)}>{asset.type}</Badge>
      </div>
    </li>
  );
}

function JobRow({ job }: { readonly job: Job }) {
  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-content">{job.operation_id}</p>
        <Badge tone={jobStatusTone(job.status)}>{job.status}</Badge>
      </div>
      <ProgressBar
        value={job.progress ?? 0}
        label={`${job.operation_id} progress`}
      />
    </li>
  );
}

function ProviderRow({ provider }: { readonly provider: ProviderListItem }) {
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <div>
        <p className="text-sm font-medium text-content">{provider.name}</p>
        <p className="text-xs text-content-muted">
          {provider.operations.join(" · ")}
        </p>
      </div>
      <Badge tone={providerStatusTone(provider.status)}>{provider.status}</Badge>
    </li>
  );
}

function HomeSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading home summary">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-64" />
      <Skeleton className="h-48" />
    </div>
  );
}

export function HomeScreen() {
  const { data, isPending, isError, error, refetch } = useHomeSummary();

  return (
    <div>
      <PageHeader
        title="Home"
        description="Your studio at a glance — projects, recent assets, active jobs, and provider health."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        }
      />

      <div className="space-y-6">
        <DashboardPanel />
        <WorkspaceHealthPanel
          title="Workspace health"
          description="Authoritative provider, job, storage and extension readiness derived from the studio stores."
        />
        <WorkspaceOverviewPanel
          title="Workspace command center"
          description="Authoritative entity counts, readiness and recent activity from a single command-center snapshot."
        />
        <WorkspaceProjectBoardPanel
          title="Workspace project board"
          description="Newest-first projects with authoritative cross-domain counts and readiness signals."
        />
        <WorkspaceAssetBoardPanel
          title="Workspace asset board"
          description="Newest-first live assets with authoritative overview counts and type/status breakdowns."
        />
        <TimelinePanel
          title="Workspace timeline"
          description="A unified, newest-first stream of projects, assets, jobs, conversations, messages, comments and uploads across the workspace."
        />
        <TimelineStatsPanel
          title="Workspace timeline stats"
          description="Authoritative cross-domain metrics derived from the unified workspace timeline."
        />
        <TimelineCalendarPanel
          title="Workspace timeline calendar"
          description="Authoritative activity days from the unified timeline, shown as a UTC heatmap with per-day composition."
        />
        <TimelineOverviewPanel
          title="Workspace timeline overview"
          description="Select any timeline entry to inspect its identity, project activity and newest siblings."
        />
        <TimelineDomainOverviewPanel
          title="Workspace timeline domain overview"
          description="Authoritative entry counts, breakdowns and newest events across the unified workspace timeline."
        />
        <WorkspaceTimelineBoardPanel
          title="Workspace timeline board"
          description="Authoritative per-entry board with overview counts, kind filters and a zero-filled per-kind breakdown."
        />
        <ActivityFeedPanel />
        <WorkspaceActivityBoardPanel
          title="Workspace activity board"
          description="Newest-first activity events across every project with authoritative overview counts and a zero-filled asset/publish/job/comment breakdown."
        />
        <ActivityStatsPanel
          title="Workspace activity stats"
          description="Authoritative event metrics across every project in the workspace."
        />
        <ActivityCalendarPanel
          title="Workspace activity calendar"
          description="Authoritative activity days from the workspace event stream, shown as a UTC heatmap with per-day composition."
        />
        <ActivityOverviewPanel
          title="Workspace activity overview"
          description="Select any activity event to inspect its identity, project activity and newest siblings."
        />
        <ActivityDomainOverviewPanel
          title="Workspace activity domain overview"
          description="Authoritative event counts, breakdowns and newest events across every project in the workspace."
        />
        <ProjectStatsPanel
          title="Workspace project stats"
          description="Authoritative portfolio metrics across every project in the workspace."
        />
        <OrganizationStatsPanel
          title="Workspace organization stats"
          description="Authoritative membership metrics across every organization in the workspace."
        />
        <UserStatsPanel
          title="Workspace user stats"
          description="Authoritative account and membership metrics across the whole workspace."
        />
        <UserFeedPanel
          title="Workspace user feed"
          description="Newest-first registered accounts across the whole workspace."
        />
        <ConversationStatsPanel
          title="Workspace conversation stats"
          description="Authoritative message metrics across every project in the workspace."
        />
        <ConversationDomainOverviewPanel
          title="Workspace conversation overview"
          description="Authoritative conversation counts, breakdowns and newest threads across every project in the workspace."
        />
        <ConversationFeedPanel
          title="Workspace conversations"
          description="Newest-first conversations across every project in the workspace."
        />
        <ConversationCalendarPanel
          title="Workspace conversation calendar"
          description="Authoritative conversation days across every project, shown as a UTC heatmap."
        />
        <MessageFeedPanel
          title="Workspace messages"
          description="Newest-first messages across every conversation in the workspace."
        />
        <WorkspaceMessageBoardPanel
          title="Workspace message board"
          description="Newest-first messages across every conversation with authoritative overview counts and a zero-filled role breakdown."
        />
        <MessageStatsPanel
          title="Workspace message stats"
          description="Authoritative message metrics across every project in the workspace."
        />
        <MessageDomainOverviewPanel
          title="Workspace message overview"
          description="Authoritative message counts, role/status breakdowns and newest messages across every project in the workspace."
        />
        <MessageCalendarPanel
          title="Workspace message calendar"
          description="Authoritative message days across every conversation in the workspace."
        />
        <CommentFeedPanel
          title="Workspace comments"
          description="Newest-first collaboration comments across every project in the workspace."
        />
        <WorkspaceCommentBoardPanel
          title="Workspace comment board"
          description="Newest-first comments across every project with authoritative overview counts and a zero-filled asset/project reference breakdown."
        />
        <CommentStatsPanel
          title="Workspace comment stats"
          description="Authoritative comment metrics across every project in the workspace."
        />
        <CommentCalendarPanel
          title="Workspace comment calendar"
          description="Authoritative comment days across every project, shown as a UTC heatmap."
        />
        <CommentOverviewPanel
          title="Workspace comment overview"
          description="Select any comment to inspect its identity, reference and whole-project comment activity."
        />
        <CommentDomainOverviewPanel
          title="Workspace comment domain overview"
          description="Authoritative comment counts, breakdowns and newest comments across every project in the workspace."
        />
        <AssetStatsPanel
          title="Workspace asset stats"
          description="Authoritative inventory metrics across every project in the workspace."
        />
        <AssetDomainOverviewPanel
          title="Workspace asset overview"
          description="Authoritative inventory counts, breakdowns and newest assets across every project in the workspace."
        />
        <AssetFeedPanel
          title="Workspace assets"
          description="Newest-first live assets across every project in the workspace."
        />
        <AssetCalendarPanel
          title="Workspace asset calendar"
          description="Authoritative asset days across every project in the workspace, shown as a UTC heatmap."
        />
        <TagFeedPanel
          title="Workspace tag feed"
          description="Newest-first distinct tags across every project in the workspace."
        />
        <TagCalendarPanel
          title="Workspace tag calendar"
          description="Authoritative tag-application days across every project in the workspace, shown as a UTC heatmap."
        />
        <TagOverviewPanel
          title="Workspace tag overview"
          description="Select any tag to inspect its usage and newest tagged assets across the workspace."
        />
        <TagStatsPanel
          title="Workspace tag stats"
          description="Authoritative tag-index metrics across every project in the workspace."
        />
        <TagDomainOverviewPanel
          title="Workspace tag domain overview"
          description="Authoritative tag counts, breakdowns and newest tags across every project in the workspace."
        />
        <VersionStatsPanel
          title="Workspace version stats"
          description="Authoritative asset version metrics across every project in the workspace."
        />
        <VersionDomainOverviewPanel
          title="Workspace version overview"
          description="Authoritative version counts, breakdowns and newest records across every project in the workspace."
        />
        <VersionFeedPanel
          title="Workspace asset versions"
          description="Newest-first asset version records across every project in the workspace."
        />
        <WorkspaceVersionBoardPanel
          title="Workspace version board"
          description="Newest-first asset versions across every project with authoritative overview counts and an ascending version-number breakdown."
        />
        <VersionCalendarPanel
          title="Workspace version calendar"
          description="Authoritative asset version days across every project, shown as a UTC heatmap."
        />
        <VersionOverviewPanel
          title="Workspace asset version overview"
          description="Select any version to inspect its identity, storage and whole-asset version activity."
        />
        <PublishFeedPanel
          title="Workspace published deliverables"
          description="Newest-first published assets across every project in the workspace."
        />
        <WorkspacePublishBoardPanel
          title="Workspace publish board"
          description="Newest-first published assets across every project with authoritative overview counts and a zero-filled asset-type breakdown."
        />
        <PublishOverviewPanel
          title="Workspace publication overview"
          description="Select any publication to inspect its receipt identity and whole-project publish activity."
        />
        <PublishStatsPanel
          title="Workspace publish stats"
          description="Authoritative publish metrics across every project in the workspace."
        />
        <PublishDomainOverviewPanel
          title="Workspace publish overview"
          description="Authoritative publish counts, breakdowns and newest publications across every project in the workspace."
        />
        <PublishCalendarPanel
          title="Workspace publish calendar"
          description="Authoritative publication days across every project, shown as a UTC heatmap."
        />
        <SearchDomainOverviewPanel
          title="Workspace search overview"
          description="Authoritative searchable-document counts, breakdowns and newest documents across every project in the workspace."
        />
        <SearchFeedPanel
          title="Workspace search documents"
          description="Newest-first project, asset and conversation documents derived from the authoritative search index."
        />
        <SearchOverviewPanel
          title="Workspace search document overview"
          description="Select any indexed document to inspect its identity, project index and newest siblings."
        />
        <SearchStatsPanel
          title="Workspace search stats"
          description="Authoritative index metrics for projects, assets and conversations in the workspace."
        />
        <SearchCalendarPanel
          title="Workspace search calendar"
          description="Authoritative search days from the workspace document feed, shown as a UTC heatmap with per-day composition."
        />
        <UploadFeedPanel
          title="Workspace upload tickets"
          description="Newest-first upload tickets across every project in the workspace."
        />
        <WorkspaceUploadBoardPanel
          title="Workspace upload board"
          description="Newest-first upload tickets across every project with authoritative overview counts and a zero-filled status breakdown."
        />
        <UploadStatsPanel
          title="Workspace upload stats"
          description="Authoritative upload-ticket metrics across every project in the workspace."
        />
        <UploadOverviewPanel
          title="Workspace upload overview"
          description="Select an upload ticket to inspect its byte accounting and whole-project activity."
        />
        <UploadDomainOverviewPanel
          title="Workspace upload domain overview"
          description="Authoritative upload counts, breakdowns and newest tickets across every project in the workspace."
        />
        <UploadCalendarPanel
          title="Workspace upload calendar"
          description="Authoritative upload-ticket days across every project, shown as a UTC heatmap."
        />

        {isPending ? <HomeSkeleton /> : null}

        {isError ? (
          <Card className="p-6">
            <EmptyState
              title="Could not load your studio"
              description={errorMessage(error)}
              action={
                <Button variant="primary" size="sm" onClick={() => void refetch()}>
                  Try again
                </Button>
              }
            />
          </Card>
        ) : null}

      {data ? (
        <div className="space-y-6">
          <section aria-label="Studio metrics" className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard label="Active projects" value={data.projects.length} />
            <StatCard label="Recent assets" value={data.recentAssets.length} />
            <StatCard label="Active jobs" value={data.activeJobs.length} />
            <StatCard label="Providers" value={data.providers.length} />
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <div className="p-4">
                <SectionHeader
                  title="Active projects"
                  description="Production work currently in progress."
                />
              </div>
              {data.projects.length === 0 ? (
                <div className="border-t border-line p-4">
                  <EmptyState title="No projects" description="Create a project to start organizing production work." />
                </div>
              ) : (
                <ul className="divide-y divide-line border-t border-line">
                  {data.projects.map((project) => (
                    <ProjectRow key={project.id} project={project} />
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <div className="p-4">
                <SectionHeader
                  title="Active jobs"
                  description="Operations running or queued on the backend."
                />
              </div>
              {data.activeJobs.length > 0 ? (
                <ul className="divide-y divide-line border-t border-line">
                  {data.activeJobs.map((job) => (
                    <JobRow key={job.id} job={job} />
                  ))}
                </ul>
              ) : (
                <div className="border-t border-line p-4">
                  <EmptyState title="No active jobs" description="Submit an operation to see progress here." />
                </div>
              )}
            </Card>
          </div>

          <Card>
            <div className="p-4">
              <SectionHeader
                title="Recent assets"
                description="Latest generated and imported items across projects."
              />
            </div>
            {data.recentAssets.length === 0 ? (
              <div className="border-t border-line p-4">
                <EmptyState title="No recent assets" description="Generated and imported assets will appear here." />
              </div>
            ) : (
              <ul className="grid grid-cols-2 gap-3 border-t border-line p-4 sm:grid-cols-3 md:grid-cols-6">
                {data.recentAssets.map((asset) => (
                  <AssetTile key={asset.id} asset={asset} />
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <div className="p-4">
              <SectionHeader
                title="Providers & capabilities"
                description="Execution backends available to your studio."
              />
            </div>
            {data.providers.length === 0 ? (
              <div className="border-t border-line p-4">
                <EmptyState title="No providers" description="Connect a local or cloud provider to enable generation." />
              </div>
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {data.providers.map((provider) => (
                  <ProviderRow key={provider.id} provider={provider} />
                ))}
              </ul>
            )}
          </Card>
        </div>
      ) : null}
      </div>
    </div>
  );
}
