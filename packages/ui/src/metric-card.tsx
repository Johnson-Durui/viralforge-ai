import * as React from "react";

export type MetricAccent = "cyan" | "emerald" | "amber" | "coral";

export interface MetricCardProps {
  label: string;
  value: string;
  subvalue?: string;
  accent?: MetricAccent;
  badge?: React.ReactNode;
  className?: string;
}

const ACCENT_TOP_BORDER: Record<MetricAccent, string> = {
  cyan: "from-cyan-300/40 via-cyan-300/10 to-transparent",
  emerald: "from-emerald-400/40 via-emerald-400/10 to-transparent",
  amber: "from-amber-300/40 via-amber-300/10 to-transparent",
  coral: "from-rose-400/40 via-rose-400/10 to-transparent",
};

export function MetricCard({
  label,
  value,
  subvalue,
  accent = "cyan",
  badge,
  className = "",
}: MetricCardProps) {
  return (
    <div
      className={[
        "glass-panel relative overflow-hidden rounded-[1.5rem] p-5",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${ACCENT_TOP_BORDER[accent]}`}
      />
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/54">
          {label}
        </p>
        {badge ? <div className="shrink-0">{badge}</div> : null}
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        {value}
      </p>
      {subvalue ? (
        <p className="mt-1.5 text-xs leading-5 text-white/56">{subvalue}</p>
      ) : null}
    </div>
  );
}
