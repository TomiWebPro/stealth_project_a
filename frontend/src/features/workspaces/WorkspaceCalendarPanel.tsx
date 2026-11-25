import { useState } from "react";
import { useWorkspaceCalendar } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { WorkspaceCalendar, WorkspaceCalendarDomain } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  buildWorkspaceCalendarOptions,
  hasWorkspaceCalendarData,
  WORKSPACE_CALENDAR_DAY_LIMITS,
  WORKSPACE_CALENDAR_DEFAULT_DAYS,
  WORKSPACE_CALENDAR_DOMAIN_FILTERS,
  WORKSPACE_CALENDAR_WEEKDAY_LABELS,
  workspaceCalendarCards,
  workspaceCalendarCellColor,
  workspaceCalendarDayRows,
  workspaceCalendarDomainChipLabel,
  workspaceCalendarDomainRows,
  workspaceCalendarEmptyDescription,
  workspaceCalendarGeneratedAtLabel,
  workspaceCalendarHeatmapWeeks,
  type WorkspaceCalendarCell,
  type WorkspaceCalendarDayRow,
  type WorkspaceCalendarDomainRow,
} from "./workspaceCalendarHelpers";

function StatGrid({ calendar }: { readonly calendar: WorkspaceCalendar }) {
  const cards = workspaceCalendarCards(calendar);
  return (
    <section aria-label="Workspace calendar totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map((card) => (
        <div key={card.key} className="rounded-md border border-line bg-surface-raised p-3">
          <p className="text-2xs font-semibold uppercase tracking-wider text-content-subtle">{card.label}</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-content">{card.value}</p>
          <p className="mt-0.5 text-2xs text-content-muted">{card.hint}</p>
        </div>
      ))}
    </section>
  );
}

function HeatmapCell({ cell }: { readonly cell: WorkspaceCalendarCell }) {
  return (
    <div
      role="img"
      aria-label={cell.ariaLabel}
      title={cell.ariaLabel}
      className={`h-3 w-3 rounded-sm border ${
        cell.isToday ? "ring-1 ring-accent" : ""
      } ${cell.isFuture ? "opacity-30" : ""}`}
      style={{ backgroundColor: workspaceCalendarCellColor(cell.intensity) }}
    />
  );
}

function Heatmap({ calendar }: { readonly calendar: WorkspaceCalendar }) {
  const weeks = workspaceCalendarHeatmapWeeks(calendar);
  return (
    <section aria-label="Workspace activity heatmap" className="rounded-md border border-line p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium text-content">Workspace heatmap</h3>
        <div className="flex items-center gap-1 text-2xs text-content-muted">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span
              key={level}
              className="h-3 w-3 rounded-sm border border-line"
              style={{ backgroundColor: workspaceCalendarCellColor(level) }}
            />
          ))}
          <span>More</span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <div className="flex gap-2">
          <div className="flex flex-col justify-between gap-1 pt-4 text-2xs text-content-subtle">
            {WORKSPACE_CALENDAR_WEEKDAY_LABELS.map((label) => (
              <span key={label} className="h-3 leading-3">
                {label}
              </span>
            ))}
          </div>
          <div className="flex gap-1">
            {weeks.map((week) => (
              <div key={week.key} className="flex flex-col gap-1">
                <span className="h-4 text-2xs text-content-subtle">{week.cells[0]?.monthLabel ?? ""}</span>
                {week.cells.map((cell) => (
                  <HeatmapCell key={cell.date} cell={cell} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function DomainLegend({ rows }: { readonly rows: readonly WorkspaceCalendarDomainRow[] }) {
  return (
    <section aria-label="Activity by domain" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">By domain</h3>
      <ul className="flex flex-wrap gap-2">
        {rows.map((row) => (
          <li key={row.domain} className="flex items-center gap-1.5">
            <Badge tone={row.tone}>{row.label}</Badge>
            <span className="text-xs tabular-nums text-content-muted">{row.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ActiveDayRow({ row }: { readonly row: WorkspaceCalendarDayRow }) {
  return (
    <li className="flex items-center gap-3">
      <span className="w-28 shrink-0 truncate text-xs text-content" title={row.date}>
        {row.dateLabel || row.date}
      </span>
      <span className="w-20 shrink-0 text-2xs text-content-muted">{row.relativeTime}</span>
      <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-surface-overlay" aria-hidden="true">
        {row.segments.map((segment) => (
          <span
            key={segment.domain}
            title={`${segment.label}: ${segment.count}`}
            style={{
              width: `${Math.round(segment.fraction * 100)}%`,
              backgroundColor: segment.color,
            }}
          />
        ))}
      </div>
      <span className="w-16 shrink-0 text-right text-xs tabular-nums text-content">
        {row.count} {row.count === 1 ? "event" : "events"}
      </span>
    </li>
  );
}

function ActiveDays({ calendar }: { readonly calendar: WorkspaceCalendar }) {
  const rows = workspaceCalendarDayRows(calendar);
  return (
    <section aria-label="Workspace active days" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Active days</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-content-muted">No active days in this period.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <ActiveDayRow key={row.date} row={row} />
          ))}
        </ul>
      )}
    </section>
  );
}

function CalendarContent({ calendar, domain, projectScoped }: {
  readonly calendar: WorkspaceCalendar;
  readonly domain: WorkspaceCalendarDomain | undefined;
  readonly projectScoped: boolean;
}) {
  const generatedAt = workspaceCalendarGeneratedAtLabel(calendar);
  return (
    <div className="space-y-6">
      <StatGrid calendar={calendar} />
      {!hasWorkspaceCalendarData(calendar) ? (
        <EmptyState
          title="No workspace activity in this period"
          description={workspaceCalendarEmptyDescription(domain, projectScoped)}
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Heatmap calendar={calendar} />
            <div className="space-y-6">
              <DomainLegend rows={workspaceCalendarDomainRows(calendar)} />
              <ActiveDays calendar={calendar} />
            </div>
          </div>
          {generatedAt ? (
            <p className="text-2xs text-content-subtle">Calendar generated {generatedAt}.</p>
          ) : null}
        </>
      )}
    </div>
  );
}

export interface WorkspaceCalendarPanelProps {
  /** Optional project scope; omitted renders the workspace-wide calendar. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative cross-domain workspace calendar (C690 backend / C692 mocks /
 * C694 CI follow-up), backed by the `useWorkspaceCalendar` query hook so the
 * same view works in mock and live mode. A domain select and active-day page
 * chips drive the query; every display value is derived in
 * `workspaceCalendarHelpers`. Renders explicit loading, error, missing-data,
 * empty and populated states. Read-only: a UTC day has no detail route, so
 * cells and rows are non-interactive.
 */
export function WorkspaceCalendarPanel({
  projectId,
  title = "Workspace calendar",
  description = "Authoritative UTC activity days aggregated from all 23 canonical workspace calendars.",
}: WorkspaceCalendarPanelProps) {
  const [domain, setDomain] = useState<WorkspaceCalendarDomain | undefined>(undefined);
  const [days, setDays] = useState(WORKSPACE_CALENDAR_DEFAULT_DAYS);
  const { data, isPending, isError, error, refetch } = useWorkspaceCalendar(
    buildWorkspaceCalendarOptions(domain, projectId, days),
  );

  return (
    <Card>
      <div className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionHeader title={title} description={description} />
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-2xs text-content-subtle">
            Domain
            <select
              aria-label="Filter workspace calendar by domain"
              className="h-8 max-w-56 rounded-md border border-line-strong bg-surface-raised px-2 text-xs text-content"
              value={domain ?? ""}
              onChange={(event) =>
                setDomain((event.target.value || undefined) as WorkspaceCalendarDomain | undefined)
              }
            >
              {WORKSPACE_CALENDAR_DOMAIN_FILTERS.map((value) => (
                <option key={value ?? "all"} value={value ?? ""}>
                  {workspaceCalendarDomainChipLabel(value)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Active-day page size">
            <span className="mr-1 text-2xs text-content-subtle">Days</span>
            {WORKSPACE_CALENDAR_DAY_LIMITS.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={days === value}
                onClick={() => setDays(value)}
                className={`rounded-full border px-2 py-0.5 text-2xs transition-colors ${
                  days === value
                    ? "border-accent/50 bg-accent-muted text-accent"
                    : "border-line bg-surface-raised text-content-muted hover:text-content"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading workspace calendar">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-20" />
              ))}
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <Skeleton className="h-48" />
              <Skeleton className="h-48" />
            </div>
          </div>
        ) : isError ? (
          <EmptyState
            title="Could not load workspace calendar"
            description={errorMessage(error)}
            action={
              <Button variant="primary" size="sm" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data ? (
          <EmptyState
            title="Calendar unavailable"
            description="Workspace activity days are not available right now."
          />
        ) : (
          <CalendarContent calendar={data} domain={domain} projectScoped={Boolean(projectId)} />
        )}
      </div>
    </Card>
  );
}
