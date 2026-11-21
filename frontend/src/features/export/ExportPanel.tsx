import { useState } from "react";
import { useAssetExports, useProjectExports } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { ExportRow } from "../../lib/exports";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  EXPORT_TARGET_FILTERS,
  type ExportDisplayRow,
  type ExportTargetFilter,
  exportDisplayRows,
  exportSummaryLabel,
  hasExportRows,
  targetTone,
} from "./exportHelpers";

/** Minimal query surface shared by the project- and asset-scoped hooks. */
interface ExportQueryState {
  readonly data: readonly ExportRow[] | undefined;
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly error: unknown;
  readonly refetch: () => unknown;
}

function TargetRows({ row }: { readonly row: ExportDisplayRow }) {
  return (
    <ul className="space-y-1">
      {row.targets.map((target) => (
        <li key={target.target} className="flex items-center gap-2">
          <Badge tone={targetTone(target.ready, target.sourceExists)}>{target.statusLabel}</Badge>
          <span className="w-24 shrink-0 text-xs text-content-muted">{target.label}</span>
          <code className="truncate text-2xs text-content" title={target.path}>
            {target.path}
          </code>
        </li>
      ))}
    </ul>
  );
}

function ExportRows({ rows }: { readonly rows: readonly ExportDisplayRow[] }) {
  return (
    <ul className="divide-y divide-line border-t border-line">
      {rows.map((row) => (
        <li key={row.assetId} className="space-y-2 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-medium text-content" title={row.assetName}>
              {row.assetName}
            </p>
            <div className="flex shrink-0 items-center gap-1">
              <Badge tone="neutral">{row.assetTypeLabel}</Badge>
              {row.readyCount > 0 ? (
                <Badge tone="success">{`${row.readyCount} ready`}</Badge>
              ) : null}
            </div>
          </div>
          <p className="text-2xs text-content-subtle" title={row.assetId}>
            asset {row.assetIdLabel}
          </p>
          <p className="truncate font-mono text-2xs text-content-subtle" title={row.sourceKey}>
            source: {row.sourceKey}
          </p>
          <TargetRows row={row} />
        </li>
      ))}
    </ul>
  );
}

interface ExportPanelViewProps {
  readonly query: ExportQueryState;
  readonly title: string;
  readonly description: string;
}

/** Shared rendering for both query modes, with all five UI states. */
function ExportPanelView({ query, title, description }: ExportPanelViewProps) {
  const [filter, setFilter] = useState<ExportTargetFilter>("all");
  const rows = exportDisplayRows(query.data, filter);
  const summary = exportSummaryLabel(query.data);

  return (
    <Card>
      <div className="p-4">
        <SectionHeader
          title={title}
          description={`${summary}. Paths come from the authoritative export endpoint.`}
          action={
            <div className="flex gap-1">
              {EXPORT_TARGET_FILTERS.map((item) => (
                <Button
                  key={item.id}
                  variant={filter === item.id ? "primary" : "ghost"}
                  size="sm"
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          }
        />
      </div>
      {query.isPending ? (
        <div className="space-y-3 border-t border-line p-4" aria-busy="true" aria-label={description}>
          <Skeleton className="h-8" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : query.isError ? (
        <div className="border-t border-line p-4">
          <EmptyState
            title="Could not load export paths"
            description={errorMessage(query.error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void query.refetch()}>
                Try again
              </Button>
            }
          />
        </div>
      ) : query.data === undefined ? (
        <div className="border-t border-line p-4">
          <EmptyState
            title="Export paths unavailable"
            description="This asset no longer exists or cannot be resolved right now."
          />
        </div>
      ) : !hasExportRows(query.data) ? (
        <div className="border-t border-line p-4">
          <EmptyState
            title="Nothing to export yet"
            description="Publish an asset first; published deliverables are the export source."
          />
        </div>
      ) : (
        <ExportRows rows={rows} />
      )}
    </Card>
  );
}

export interface ExportPanelProps {
  /** Project scope: reads `/projects/{id}/exports`. */
  readonly projectId?: string;
  /** Asset scope: reads `/assets/{id}/exports`; an unknown asset shows the missing state. */
  readonly assetId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative engine export paths (C14/C323/C324 follow-up) from the
 * `useProjectExports` / `useAssetExports` query hooks. Both modes render explicit
 * loading, error, missing, empty and populated states; every display value is
 * derived in `exportHelpers` so JSX stays free of inline derivation and the two
 * transports render identically.
 */
export function ExportPanel({
  projectId,
  assetId,
  title = "Engine export paths",
  description = "Authoritative Unreal and Blender paths for published deliverables.",
}: ExportPanelProps) {
  if (assetId) {
    return <AssetExportQuery assetId={assetId} title={title} description={description} />;
  }
  if (projectId) {
    return <ProjectExportQuery projectId={projectId} title={title} description={description} />;
  }
  return (
    <Card>
      <div className="p-4">
        <EmptyState title="No export scope" description="Select a project or asset to view its export paths." />
      </div>
    </Card>
  );
}

function ProjectExportQuery({
  projectId,
  title,
  description,
}: {
  readonly projectId: string;
  readonly title: string;
  readonly description: string;
}) {
  const query = useProjectExports(projectId);
  return <ExportPanelView query={query} title={title} description={description} />;
}

function AssetExportQuery({
  assetId,
  title,
  description,
}: {
  readonly assetId: string;
  readonly title: string;
  readonly description: string;
}) {
  const query = useAssetExports(assetId);
  return <ExportPanelView query={query} title={title} description={description} />;
}
