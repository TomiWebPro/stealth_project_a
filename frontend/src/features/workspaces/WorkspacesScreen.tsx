import { useAssets, useOrganizations } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import { PageHeader } from "../../layout/AppLayout";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import { ProjectCalendarPanel } from "../projects/ProjectCalendarPanel";
import { ProjectDomainOverviewPanel } from "../projects/ProjectDomainOverviewPanel";
import { ProjectStatsPanel } from "../projects/ProjectStatsPanel";
import { CollaborationCalendarPanel } from "./CollaborationCalendarPanel";
import { CollaborationDomainOverviewPanel } from "./CollaborationDomainOverviewPanel";
import { CollaborationFeedPanel } from "./CollaborationFeedPanel";
import { CollaborationOverviewPanel } from "./CollaborationOverviewPanel";
import { CollaborationPanel } from "./CollaborationPanel";
import { CollaborationStatsPanel } from "./CollaborationStatsPanel";
import { WorkspaceCollaborationBoardPanel } from "./WorkspaceCollaborationBoardPanel";
import { WorkspaceCalendarPanel } from "./WorkspaceCalendarPanel";
import { WorkspaceDomainsPanel } from "./WorkspaceDomainsPanel";
import { WorkspaceFeedsPanel } from "./WorkspaceFeedsPanel";
import { WorkspacePeaksPanel } from "./WorkspacePeaksPanel";
import { WorkspaceStreaksPanel } from "./WorkspaceStreaksPanel";
import { WorkspaceTrendsPanel } from "./WorkspaceTrendsPanel";
import { WorkspaceWeekdaysPanel } from "./WorkspaceWeekdaysPanel";
import { buildWorkflowTemplateCards, templateDescription } from "./helpers";
import { MembershipCalendarPanel } from "./MembershipCalendarPanel";
import { MembershipDomainOverviewPanel } from "./MembershipDomainOverviewPanel";
import { MembershipFeedPanel } from "./MembershipFeedPanel";
import { MembershipOverviewPanel } from "./MembershipOverviewPanel";
import { MembershipStatsPanel } from "./MembershipStatsPanel";
import { OrganizationCalendarPanel } from "./OrganizationCalendarPanel";
import { OrganizationDomainOverviewPanel } from "./OrganizationDomainOverviewPanel";
import { OrganizationFeedPanel } from "./OrganizationFeedPanel";
import { OrganizationOverviewPanel } from "./OrganizationOverviewPanel";
import { OrganizationStatsPanel } from "./OrganizationStatsPanel";
import { UserCalendarPanel } from "./UserCalendarPanel";
import { UserDomainOverviewPanel } from "./UserDomainOverviewPanel";
import { UserFeedPanel } from "./UserFeedPanel";
import { UserOverviewPanel } from "./UserOverviewPanel";
import { UserStatsPanel } from "./UserStatsPanel";
import { WorkspaceMembershipBoardPanel } from "./WorkspaceMembershipBoardPanel";
import { WorkspaceOrganizationBoardPanel } from "./WorkspaceOrganizationBoardPanel";
import { WorkspaceSearchBoardPanel } from "./WorkspaceSearchBoardPanel";
import { WorkspaceStatsPanel } from "./WorkspaceStatsPanel";
import { WorkspaceTagBoardPanel } from "./WorkspaceTagBoardPanel";
import { WorkspaceUserBoardPanel } from "./WorkspaceUserBoardPanel";

export function WorkspacesScreen() {
  const { data, isPending, isError, error, refetch } = useAssets();
  const organizations = useOrganizations().data ?? [];
  const orgId = organizations[0]?.id;
  const templates = buildWorkflowTemplateCards(data ?? []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workspaces"
        description="Collaboration, presence, shared resources, and workflow templates."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        }
      />

      <CollaborationPanel />

      <UserOverviewPanel />

      <UserDomainOverviewPanel
        title="Global user dashboard"
        description="Authoritative workspace-wide community counts, zero-filled breakdowns and the newest accounts."
      />

      <MembershipOverviewPanel />

      <MembershipDomainOverviewPanel
        title="Workspace membership dashboard"
        description="Authoritative workspace-wide membership counts, zero-filled role/per-organization breakdowns and the newest members."
      />

      <MembershipFeedPanel
        orgId={orgId}
        title="Organization membership feed"
        description="Newest-first memberships; scoped to this organization's role feed."
      />

      <WorkspaceMembershipBoardPanel
        title="Workspace membership board"
        description="Authoritative per-membership board with overview counts, role filters and zero-filled role/organization breakdowns."
      />

      <WorkspaceSearchBoardPanel
        title="Workspace search board"
        description="Authoritative per-document board with overview counts, project/kind filters and a zero-filled kind breakdown."
      />

      <WorkspaceTagBoardPanel
        title="Workspace tag board"
        description="Authoritative per-tag board with overview counts, project scoping and a zero-filled per-project breakdown."
      />

      <OrganizationFeedPanel />

      <WorkspaceOrganizationBoardPanel
        title="Workspace organization board"
        description="Authoritative per-organization board with overview counts, role activity and a zero-filled organization-role breakdown."
      />

      <OrganizationCalendarPanel
        title="Workspace organization calendar"
        description="Authoritative organization days derived from the workspace organization feed, shown as a UTC heatmap with adoption composition."
      />

      <OrganizationDomainOverviewPanel
        title="Global organization dashboard"
        description="Authoritative workspace-wide membership counts, zero-filled breakdowns and the newest organizations."
      />

      <OrganizationOverviewPanel organizations={organizations} />

      <ProjectStatsPanel
        orgId={orgId}
        title="Organization project stats"
        description="Authoritative portfolio metrics scoped to this organization."
      />

      <ProjectDomainOverviewPanel
        orgId={orgId}
        title="Organization project overview"
        description="Authoritative portfolio counts, breakdowns and newest projects scoped to this organization."
      />

      <ProjectCalendarPanel
        orgId={orgId}
        title="Organization project calendar"
        description="Authoritative project days derived from this organization's project feed."
      />

      <OrganizationStatsPanel
        orgId={orgId}
        title="Organization membership stats"
        description="Authoritative membership metrics scoped to this organization."
      />

      <OrganizationDomainOverviewPanel
        orgId={orgId}
        title="Organization overview"
        description="Authoritative membership counts, zero-filled breakdowns and the newest organizations scoped to this organization."
      />

      <UserStatsPanel
        orgId={orgId}
        title="Organization user stats"
        description="Authoritative community metrics; membership breakdowns scoped to this organization."
      />

      <UserDomainOverviewPanel
        orgId={orgId}
        title="Organization user overview"
        description="Authoritative community counts, zero-filled breakdowns and the newest accounts scoped to this organization."
      />

      <MembershipStatsPanel
        title="Workspace membership stats"
        description="Authoritative membership metrics across every organization and member."
      />

      <MembershipDomainOverviewPanel
        orgId={orgId}
        title="Organization membership dashboard"
        description="Authoritative membership counts, zero-filled role breakdowns and the newest members scoped to this organization."
      />

      <MembershipCalendarPanel
        title="Workspace membership calendar"
        description="Authoritative membership days derived from the workspace membership feed."
      />

      <UserFeedPanel
        orgId={orgId}
        title="Organization user feed"
        description="Newest-first accounts; membership activity scoped to this organization."
      />

      <WorkspaceUserBoardPanel
        title="Workspace user board"
        description="Authoritative per-account board with overview counts, memberships and a zero-filled organization-role breakdown."
      />

      <UserCalendarPanel
        orgId={orgId}
        title="Organization user calendar"
        description="Authoritative account days derived from this organization's user feed, shown as a UTC heatmap with avatar-coverage composition."
      />

      <CollaborationStatsPanel
        title="Workspace collaboration stats"
        description="Authoritative presence and comment metrics across the workspace."
      />

      <CollaborationFeedPanel
        title="Workspace collaboration feed"
        description="Newest-first presence and comment signals across the workspace."
      />

      <WorkspaceCollaborationBoardPanel
        title="Workspace collaboration board"
        description="Authoritative per-signal board with overview counts, signal filters and a zero-filled presence-state breakdown."
      />

      <CollaborationCalendarPanel
        title="Workspace collaboration calendar"
        description="Authoritative collaboration days from the workspace presence/comment feed, shown as a UTC heatmap with per-day composition."
      />

      <WorkspaceCalendarPanel
        title="Cross-domain workspace calendar"
        description="Authoritative UTC activity days aggregated from all 23 canonical workspace calendars, with domain and day filters."
      />

      <WorkspaceStatsPanel
        title="Cross-domain workspace statistics"
        description="Authoritative zero-filled headline counts aggregated from all 23 canonical workspace stats derivations, with domain and project filters."
      />

      <WorkspaceDomainsPanel
        title="Cross-domain workspace directory"
        description="Authoritative per-domain record and active-day counts from the canonical workspace stats and calendar derivations, with domain and project filters."
      />

      <WorkspaceFeedsPanel
        title="Cross-domain workspace feed directory"
        description="Authoritative per-domain feed item counts and newest active days from the canonical workspace feed and calendar derivations, with domain and project filters."
      />

      <WorkspacePeaksPanel
        title="Cross-domain workspace peak-activity directory"
        description="Authoritative per-domain busiest days and their record counts from the canonical workspace calendar derivations, with domain and project filters."
      />

      <WorkspaceTrendsPanel
        title="Cross-domain workspace activity-trend directory"
        description="Authoritative recent-vs-prior per-domain activity trends from the canonical workspace calendar derivations, with domain, window and project filters."
      />

      <WorkspaceStreaksPanel
        title="Cross-domain workspace activity-streak directory"
        description="Authoritative per-domain current and longest active-day streaks from the canonical workspace calendar derivations, with domain, window and project filters."
      />

      <WorkspaceWeekdaysPanel
        title="Cross-domain workspace weekday-profile directory"
        description="Authoritative Monday-first per-domain weekday record distributions from the canonical workspace calendar derivations, with domain, window and project filters."
      />

      <CollaborationOverviewPanel
        title="Workspace collaboration overview"
        description="Select a presence or comment signal to inspect its authoritative snapshot and newest siblings."
      />

      <CollaborationDomainOverviewPanel
        title="Workspace collaboration dashboard"
        description="Authoritative presence/comment counts, zero-filled breakdowns and the newest collaboration signals across the workspace."
      />

      {isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading templates">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : null}

      {isError ? (
        <Card className="p-6">
          <EmptyState
            title="Could not load workspace resources"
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
        <Card>
          <div className="p-4">
            <SectionHeader
              title="Workflow template gallery"
              description="Resource-type assets rendered as template cards (data only, never embedded node JSON)."
            />
          </div>
          {templates.length === 0 ? (
            <div className="border-t border-line p-4">
              <EmptyState
                title="No workflow templates"
                description="No resource-type assets are available in the mock data."
              />
            </div>
          ) : (
            <ul className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 lg:grid-cols-3">
              {templates.map((template) => (
                <li key={template.id} className="rounded-md border border-line bg-surface-raised p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-content">{template.name}</p>
                    <Badge tone="neutral">resource</Badge>
                  </div>
                  <p className="mt-2 text-xs text-content-muted">{templateDescription(template.asset)}</p>
                  <p className="mt-2 truncate text-2xs text-content-subtle" title={template.storageKey}>
                    {template.storageKey}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {template.tags.length === 0 ? (
                      <Badge tone="neutral">no tags</Badge>
                    ) : (
                      template.tags.map((tag) => (
                        <Badge key={tag} tone="info">
                          {tag}
                        </Badge>
                      ))
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}
    </div>
  );
}
