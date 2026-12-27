import { STATUS_LABELS, type Status } from "../../shared/schema";

interface StatusBadgeProps {
  status: Status;
}

const STATUS_STYLES: Record<Status, string> = {
  confirmed: "bg-[#e7f3ec] text-green-ok border-green-ok",
  unclear: "bg-[#fff4d1] text-amber-warn border-amber-warn",
  missing: "bg-[#fbe9e6] text-red-pen border-red-pen",
};

const STATUS_DOT: Record<Status, string> = {
  confirmed: "bg-green-ok",
  unclear: "bg-amber-warn",
  missing: "bg-red-pen",
};

/**
 * Always prints the status in words alongside colour so meaning
 * never depends on colour alone.
 */
export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border-2 px-2.5 py-0.5 text-xs font-semibold tracking-wide ${STATUS_STYLES[status]}`}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${STATUS_DOT[status]}`}
      />
      {STATUS_LABELS[status]}
    </span>
  );
}
