import { computeReadiness } from "../../shared/priority";
import type { Item } from "../../shared/schema";

interface ReadinessBarProps {
  items: readonly Item[];
}

export function ReadinessBar({ items }: ReadinessBarProps) {
  const stats = computeReadiness(items);
  const confirmedWidth = stats.total ? (stats.confirmed / stats.total) * 100 : 0;
  const unclearWidth = stats.total ? (stats.unclear / stats.total) * 100 : 0;
  const missingWidth = stats.total ? (stats.missing / stats.total) * 100 : 0;

  return (
    <section
      aria-label="Brief readiness"
      className="paper-card p-4 sm:px-5 sm:py-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-display text-lg font-bold text-ink">
          {stats.confirmed} of {stats.total} items confirmed
        </p>

        <p className="text-sm font-medium text-ink-muted" aria-live="polite">
          <strong className="text-green-ok">{stats.confirmed} confirmed</strong>
          {" · "}
          <strong className="text-amber-warn">{stats.unclear} unclear</strong>
          {" · "}
          <strong className="text-red-pen">{stats.missing} missing</strong>
        </p>
      </div>

      <div
        role="progressbar"
        aria-valuenow={stats.confirmed}
        aria-valuemin={0}
        aria-valuemax={stats.total}
        aria-label={`${stats.confirmed} of ${stats.total} items confirmed`}
        className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-paper"
      >
        {stats.confirmed > 0 && (
          <span
            style={{ width: `${confirmedWidth}%` }}
            className="h-full bg-green-ok transition-all duration-300"
          />
        )}
        {stats.unclear > 0 && (
          <span
            style={{ width: `${unclearWidth}%` }}
            className="h-full bg-highlighter transition-all duration-300"
          />
        )}
        {stats.missing > 0 && (
          <span
            style={{ width: `${missingWidth}%` }}
            className="h-full bg-[#df9d92] transition-all duration-300"
          />
        )}
      </div>
    </section>
  );
}
