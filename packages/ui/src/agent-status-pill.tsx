import * as React from "react";

export type AgentExecutionState =
  | "idle"
  | "queued"
  | "running"
  | "active"
  | "completed"
  | "error";

export interface AgentStatusPillProps {
  status: AgentExecutionState | string;
  label?: string;
  className?: string;
}

const DEFAULT_LABELS: Record<string, string> = {
  idle: "待命",
  queued: "排队中",
  running: "推演中",
  active: "运行中",
  completed: "已完成",
  ready: "已就绪",
  error: "异常",
};

function resolveVisualState(status: string): {
  pillClass: string;
  dotClass: string;
  pulse: boolean;
} {
  const key = status.toLowerCase();
  if (key === "running" || key === "active" || key === "推演中" || key === "运行中") {
    return {
      pillClass: "border-cyan-300/30 bg-cyan-300/12 text-cyan-100",
      dotClass: "bg-cyan-300",
      pulse: true,
    };
  }
  if (key === "completed" || key === "ready" || key === "已完成" || key === "已就绪") {
    return {
      pillClass: "border-emerald-400/28 bg-emerald-400/12 text-emerald-200",
      dotClass: "bg-emerald-300",
      pulse: false,
    };
  }
  if (key === "error" || key === "异常") {
    return {
      pillClass: "border-rose-400/30 bg-rose-400/12 text-rose-100",
      dotClass: "bg-rose-300",
      pulse: false,
    };
  }
  return {
    pillClass: "border-white/12 bg-white/6 text-white/60",
    dotClass: "bg-white/40",
    pulse: false,
  };
}

export function AgentStatusPill({
  status,
  label,
  className = "",
}: AgentStatusPillProps) {
  const visual = resolveVisualState(status);
  const displayLabel = label ?? DEFAULT_LABELS[status.toLowerCase()] ?? status;

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-[0.16em]",
        visual.pillClass,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span
        className={[
          "h-1.5 w-1.5 rounded-full",
          visual.dotClass,
          visual.pulse ? "animate-ping" : "",
        ]
          .filter(Boolean)
          .join(" ")}
      />
      {displayLabel}
    </span>
  );
}
