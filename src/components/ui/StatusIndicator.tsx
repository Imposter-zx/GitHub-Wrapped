import type { DataStatus } from "@/lib/github/completeness";

interface StatusIndicatorProps {
  status: DataStatus;
  customLabel?: string;
}

const STATUS_META: Record<
  DataStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  verified: {
    label: "Verified",
    dotClass: "bg-emerald-400",
    textClass: "text-emerald-300/90",
  },
  zero: {
    label: "Verified zero",
    dotClass: "bg-zinc-400",
    textClass: "text-zinc-300",
  },
  incomplete: {
    label: "Partial data",
    dotClass: "bg-amber-400",
    textClass: "text-amber-300",
  },
  unavailable: {
    label: "Unavailable",
    dotClass: "bg-zinc-500",
    textClass: "text-zinc-400",
  },
  rate_limited: {
    label: "Rate limited",
    dotClass: "bg-rose-400",
    textClass: "text-rose-300",
  },
  pending: {
    label: "Pending",
    dotClass: "bg-cyan-400",
    textClass: "text-cyan-300",
  },
};

export function StatusIndicator({ status, customLabel }: StatusIndicatorProps) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.textClass}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
      />
      <span>{customLabel ?? meta.label}</span>
    </span>
  );
}
