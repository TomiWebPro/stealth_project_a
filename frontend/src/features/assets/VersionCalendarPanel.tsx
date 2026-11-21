import { useState } from "react";
import { useVersionCalendar } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { VersionCalendar } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  VERSION_CALENDAR_LIMITS,
  CALENDAR_WEEKDAY_LABELS,
  buildVersionCalendarOptions,
  calendarCellColor,
  hasVersionCalendarData,
  SEGMENT_TONE_INTENSITY,
  versionCalendarDayRows,
  versionCalendarGeneratedAtLabel,
  versionCalendarHeadlineCards,
  versionCalendarHeatmapWeeks,
  versionCalendarVersionRows,
  type VersionCalendarCell,
  type VersionCalendarDayRow,
  type VersionCalendarVersionRow,
} from "./versionCalendarHelpers";

function StatGrid({ calendar }: { readonly calendar: VersionCalendar }) {
  const cards = versionCalendarHeadlineCards(calendar);
  return (
    <section aria-label="Version calendar totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map((card) => (
        <div key={card.key} className="rounded-md border border-line bg-surface-raised p-3">
          <p className="text-2xs font-semibold uppercase tracking-wider text-content-subtle">
            {card.label}
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-content">{card.value}</p>
          <p className="mt-0.5 text-2xs text-content-muted">{card.hint}</p>
        </div>
      ))}
    </section>
  );
}

function HeatmapCell({ cell }: { readonly cell: VersionCalendarCell }) {
  return (
    <div
      role="img"
      aria-label={cell.ariaLabel}
      title={cell.ariaLabel}
      className={`h-3 w-3 rounded-sm border ${
        cell.isToday ? "ring-1 ring-accent" : ""
      } ${cell.isFuture ? "opacity-30" : ""}`}
      style={{ backgroundColor: calendarCellColor(cell.intensity) }}
    />
  );
}

function Heatmap({ calendar }: { readonly calendar: VersionCalendar }) {
  const weeks = versionCalendarHeatmapWeeks(calendar);
  return (
    <section aria-label="Version heatmap" className="rounded-md border border-line p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium text-content">Version heatmap</h3>
        <div className="flex items-center gap-1 text-2xs text-content-muted">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span
              key={level}
              className="h-3 w-3 rounded-sm border border-line"
              style={{ backgroundColor: calendarCellColor(level) }}
            />
          ))}
          <span>More</span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <div className="flex gap-2">
          <div className="flex flex-col justify-between gap-1 pt-4 text-2xs text-content-subtle">
            {CALENDAR_WEEKDAY_LABELS.map((label) => (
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

function VersionLegend({ rows }: { readonly rows: readonly VersionCalendarVersionRow[] }) {
  return (
    <section aria-label="Versions by number" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Versions by number</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-content-muted">No version numbers in this period.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {rows.map((row) => (
            <li key={row.version} className="flex items-center gap-1.5">
              <Badge tone={row.tone}>{row.label}</Badge>
              <span className="text-xs tabular-nums text-content-muted">{row.count}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ActiveDayRow({ row }: { readonly row: VersionCalendarDayRow }) {
  return (
    <li className="flex items-center gap-3">
      <span className="w-28 shrink-0 truncate text-xs text-content" title={row.date}>
        {row.dateLabel || row.date}
      </span>
      <span className="w-20 shrink-0 text-2xs text-content-muted">{row.relativeTime}</span>
      <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-surface-overlay" aria-hidden="true">
        {row.segments.map((segment) => (
          <span
            key={segment.version}
            title={`${segment.label}: ${segment.count}`}
            style={{
              width: `${Math.round(segment.fraction * 100)}%`,
              backgroundColor: calendarCellColor(SEGMENT_TONE_INTENSITY[segment.tone] ?? 1),
            }}
          />
        ))}
      </div>
      <span className="w-20 shrink-0 text-right text-xs tabular-nums text-content">
        {row.count} {row.count === 1 ? "version" : "versions"}
      </span>
    </li>
  );
}

function ActiveDays({ calendar }: { readonly calendar: VersionCalendar }) {
  const rows = versionCalendarDayRows(calendar);
  return (
    <section aria-label="Active days" className="rounded-md border border-line p-4">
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

function CalendarContent({ calendar }: { readonly calendar: VersionCalendar }) {
  const generatedAt = versionCalendarGeneratedAtLabel(calendar);
  return (
    <div className="space-y-6">
      <StatGrid calendar={calendar} />
      {!hasVersionCalendarData(calendar) ? (
        <EmptyState
          title="No versions in this period"
          description="Registered asset versions will light up days on the calendar as the studio revises work."
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Heatmap calendar={calendar} />
            <div className="space-y-6">
              <VersionLegend rows={versionCalendarVersionRows(calendar)} />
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

export interface VersionCalendarPanelProps {
  /** Optional project scope; omitted renders the workspace-wide calendar. */
  readonly projectId?: string;
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative asset version calendar from the `useVersionCalendar` query hook
 * (C394/C396/C397 follow-up). Backed by the same hook in mock and live mode;
 * renders explicit loading, error, missing-data, empty and populated states.
 * The active-day page-size filter is wired to the endpoint's `limit` param. Every
 * display value comes from `versionCalendarHelpers` so JSX stays free of inline
 * derivation and both transports render identically. Read-only: a day has no
 * detail route, so cells and rows are non-interactive.
 */
export function VersionCalendarPanel({
  projectId,
  title = "Version calendar",
  description = "Authoritative asset version days derived from the workspace version feed.",
}: VersionCalendarPanelProps) {
  const [limit, setLimit] = useState(30);
  const { data, isPending, isError, error, refetch } = useVersionCalendar(
    buildVersionCalendarOptions(projectId, limit),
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
        <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Active-day page size">
          <span className="mr-1 text-2xs text-content-subtle">Days</span>
          {VERSION_CALENDAR_LIMITS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={limit === value}
              onClick={() => setLimit(value)}
              className={`rounded-full border px-2 py-0.5 text-2xs transition-colors ${
                limit === value
                  ? "border-accent/50 bg-accent-muted text-accent"
                  : "border-line bg-surface-raised text-content-muted hover:text-content"
              }`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      <div className="border-t border-line p-4">
        {isPending ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading version calendar">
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
            title="Could not load version calendar"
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
            description="Version days are not available right now."
          />
        ) : (
          <CalendarContent calendar={data} />
        )}
      </div>
    </Card>
  );
}
