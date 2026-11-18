import * as React from "react";

export type BadgeVariant =
  | "cyan"
  | "emerald"
  | "amber"
  | "coral"
  | "violet"
  | "neutral";

export type BadgeSize = "sm" | "md";

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  className?: string;
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  cyan: "border-cyan-300/25 bg-cyan-300/10 text-cyan-100",
  emerald: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
  amber: "border-amber-300/25 bg-amber-300/10 text-amber-100",
  coral: "border-rose-400/25 bg-rose-400/10 text-rose-100",
  violet: "border-violet-400/25 bg-violet-400/10 text-violet-100",
  neutral: "border-white/12 bg-white/6 text-white/72",
};

const SIZE_STYLES: Record<BadgeSize, string> = {
  sm: "px-2.5 py-0.5 text-[11px] tracking-[0.18em]",
  md: "px-3 py-1 text-xs tracking-[0.22em]",
};

export function Badge({
  children,
  variant = "neutral",
  size = "md",
  className = "",
}: BadgeProps) {
  const classes = [
    "inline-flex items-center gap-1.5 rounded-full border font-medium uppercase",
    VARIANT_STYLES[variant],
    SIZE_STYLES[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return <span className={classes}>{children}</span>;
}
