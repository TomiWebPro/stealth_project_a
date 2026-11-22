import { useState } from "react";
import { useExtensionCalendar } from "../../hooks/useQueries";
import { errorMessage } from "../../lib/errors";
import type { ExtensionCalendar, ExtensionStatus, ExtensionType } from "../../lib/types";
import { Badge } from "../../ui/Badge";
import { Button } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/Card";
import { EmptyState, Skeleton } from "../../ui/Feedback";
import {
  CALENDAR_WEEKDAY_LABELS,
  EXTENSION_CALENDAR_LIMITS,
  EXTENSION_CALENDAR_STATUS_FILTERS,
  EXTENSION_CALENDAR_TYPE_FILTERS,
  SEGMENT_TONE_INTENSITY,
  buildExtensionCalendarOptions,
  calendarCellColor,
  extensionCalendarDayRows,
  extensionCalendarGeneratedAtLabel,
  extensionCalendarHeadlineCards,
  extensionCalendarHeatmapWeeks,
  extensionCalendarStatusFilterLabel,
  extensionCalendarTypeFilterLabel,
  extensionCalendarTypeRows,
  hasExtensionCalendarData,
  type ExtensionCalendarCell,
  type ExtensionCalendarDayRow,
  type ExtensionCalendarTypeRow,
} from "./extensionCalendarHelpers";

function StatGrid({ calendar }: { readonly calendar: ExtensionCalendar }) {
  const cards = extensionCalendarHeadlineCards(calendar);
  return (
    <section aria-label="Extension calendar totals" className="grid grid-cols-2 gap-3 md:grid-cols-4">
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

function HeatmapCell({ cell }: { readonly cell: ExtensionCalendarCell }) {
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

function Heatmap({ calendar }: { readonly calendar: ExtensionCalendar }) {
  const weeks = extensionCalendarHeatmapWeeks(calendar);
  return (
    <section aria-label="Installation heatmap" className="rounded-md border border-line p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium text-content">Installation heatmap</h3>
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

function TypeLegend({ rows }: { readonly rows: readonly ExtensionCalendarTypeRow[] }) {
  return (
    <section aria-label="Installations by type" className="rounded-md border border-line p-4">
      <h3 className="mb-3 text-sm font-medium text-content">Installations by type</h3>
      <ul className="flex flex-wrap gap-2">
        {rows.map((row) => (
          <li key={row.type} className="flex items-center gap-1.5">
            <Badge tone={row.tone}>{row.label}</Badge>
            <span className="text-xs tabular-nums text-content-muted">{row.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ActiveDayRow({ row }: { readonly row: ExtensionCalendarDayRow }) {
  return (
    <li className="flex items-center gap-3">
      <span className="w-28 shrink-0 truncate text-xs text-content" title={row.date}>
        {row.dateLabel || row.date}
      </span>
      <span className="w-20 shrink-0 text-2xs text-content-muted">{row.relativeTime}</span>
      <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-surface-overlay" aria-hidden="true">
        {row.segments.map((segment) => (
          <span
            key={segment.type}
            title={`${segment.label}: ${segment.count}`}
            style={{
              width: `${Math.round(segment.fraction * 100)}%`,
              backgroundColor: calendarCellColor(SEGMENT_TONE_INTENSITY[segment.tone] ?? 1),
            }}
          />
        ))}
      </div>
      <span className="w-24 shrink-0 text-right text-xs tabular-nums text-content">
        {row.count} {row.count === 1 ? "install" : "installs"}
      </span>
    </li>
  );
}

function ActiveDays({ calendar }: { readonly calendar: ExtensionCalendar }) {
  const rows = extensionCalendarDayRows(calendar);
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

function CalendarContent({ calendar }: { readonly calendar: ExtensionCalendar }) {
  const generatedAt = extensionCalendarGeneratedAtLabel(calendar);
  return (
    <div className="space-y-6">
      <StatGrid calendar={calendar} />
      {!hasExtensionCalendarData(calendar) ? (
        <EmptyState
          title="No installations in this period"
          description="Extensions will light up days on the calendar as they are installed in the studio."
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Heatmap calendar={calendar} />
            <div className="space-y-6">
              <TypeLegend rows={extensionCalendarTypeRows(calendar)} />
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

export interface ExtensionCalendarPanelProps {
  readonly title?: string;
  readonly description?: string;
}

/**
 * Authoritative extension-installation calendar from the `useExtensionCalendar`
 * query hook (C442/C444/C445 follow-up). Backed by the same hook in mock and live
 * mode; renders explicit loading, error, missing-data, empty and populated states.
 * Type/status filters and active-day page size are wired to the endpoint's
 * `type`, `status` and `limit` params. Every display value comes from
 * `extensionCalendarHelpers` so JSX stays free of inline derivation and both
 * transports render identically. Read-only: a calendar day has no detail route.
 */
export function ExtensionCalendarPanel({
  title = "Extension calendar",
  description = "Authoritative installation days derived from the extension installation feed.",
}: ExtensionCalendarPanelProps) {
  const [limit, setLimit] = useState(30);
  const [type, setType] = useState<ExtensionType | undefined>(undefined);
  const [status, setStatus] = useState<ExtensionStatus | undefined>(undefined);
  const { data, isPending, isError, error, refetch } = useExtensionCalendar(
    buildExtensionCalendarOptions(type, status, limit),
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
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Extension type filter">
          <span className="text-2xs text-content-subtle">Type</span>
          {EXTENSION_CALENDAR_TYPE_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={type === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={type === value}
              onClick={() => setType(value)}
            >
              {extensionCalendarTypeFilterLabel(value)}
            </Button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Extension status filter">
          <span className="text-2xs text-content-subtle">Status</span>
          {EXTENSION_CALENDAR_STATUS_FILTERS.map((value) => (
            <Button
              key={value ?? "all"}
              variant={status === value ? "primary" : "secondary"}
              size="sm"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
            >
              {extensionCalendarStatusFilterLabel(value)}
            </Button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Active-day page size">
          <span className="mr-1 text-2xs text-content-subtle">Days</span>
          {EXTENSION_CALENDAR_LIMITS.map((value) => (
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
          <div className="space-y-6" aria-busy="true" aria-label="Loading extension calendar">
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
            title="Could not load extension calendar"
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
            description="Installation days are not available right now."
          />
        ) : (
          <CalendarContent calendar={data} />
        )}
      </div>
    </Card>
  );
}
