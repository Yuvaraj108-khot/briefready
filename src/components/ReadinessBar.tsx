import {
  computeAdvisoryReadiness,
  computeReadiness,
  type ReadinessLevel,
} from "../../shared/priority";
import type { Item } from "../../shared/schema";

interface ReadinessBarProps {
  items: readonly Item[];
}

const ADVISORY_BADGE_STYLES: Record<ReadinessLevel, string> = {
  ready: "bg-[#e7f3ec] text-green-ok border-green-ok",
  needs_attention: "bg-[#fff4d1] text-amber-warn border-amber-warn",
  blocked: "bg-[#fbe9e6] text-red-pen border-red-pen",
};

export function ReadinessBar({ items }: ReadinessBarProps) {
  const stats = computeReadiness(items);
  const advisory = computeAdvisoryReadiness(items);
  const confirmedWidth = stats.total ? (stats.confirmed / stats.total) * 100 : 0;
  const unclearWidth = stats.total ? (stats.unclear / stats.total) * 100 : 0;
  const missingWidth = stats.total ? (stats.missing / stats.total) * 100 : 0;

  return (
    <section
      aria-label="Brief readiness"
      data-tour="readiness-bar"
      className="paper-card p-4 sm:px-5 sm:py-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center rounded-full border-2 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${ADVISORY_BADGE_STYLES[advisory.level]}`}
          >
            {advisory.label}
          </span>
          <p className="font-display text-lg font-bold text-ink">
            {stats.confirmed} of {stats.total} items confirmed
          </p>
        </div>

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

      {advisory.reasons.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2 text-xs text-ink-muted">
          <ul className="list-disc space-y-0.5 pl-4">
            {advisory.reasons.map((reason, idx) => (
              <li key={idx} className="text-ink">
                {reason}
              </li>
            ))}
          </ul>
          <span className="italic">{advisory.disclaimer}</span>
        </div>
      )}
    </section>
  );
}
