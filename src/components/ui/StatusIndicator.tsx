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
    dotClass: "bg-[#C7F36B]",
    textClass: "text-[#C7F36B]",
  },
  zero: {
    label: "Verified zero",
    dotClass: "bg-[#929CAA]",
    textClass: "text-[#B4BECC]",
  },
  incomplete: {
    label: "Partial data",
    dotClass: "bg-[#FBBE24]",
    textClass: "text-[#FBBE24]",
  },
  unavailable: {
    label: "Unavailable",
    dotClass: "bg-[#7C8798]",
    textClass: "text-[#929CAA]",
  },
  rate_limited: {
    label: "Rate limited",
    dotClass: "bg-[#FF927D]",
    textClass: "text-[#FF927D]",
  },
  pending: {
    label: "Pending",
    dotClass: "bg-[#67E8F9]",
    textClass: "text-[#67E8F9]",
  },
};

export function StatusIndicator({ status, customLabel }: StatusIndicatorProps) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tracking-wide ${meta.textClass}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
      />
      <span>{customLabel ?? meta.label}</span>
    </span>
  );
}
