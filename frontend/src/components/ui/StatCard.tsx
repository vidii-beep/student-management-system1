import React from "react";
import CountUp from "./CountUp";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: "indigo" | "emerald" | "amber" | "sky" | "rose";
  prefix?: string;
  suffix?: string;
  valueSize?: "default" | "large";
}

const ACCENT_BG: Record<NonNullable<StatCardProps["accent"]>, string> = {
  indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400",
  emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400",
  amber: "bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400",
  sky: "bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400",
  rose: "bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400",
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  accent = "indigo",
  prefix = "",
  suffix = "",
  valueSize = "default",
}) => {
  const numericValue = typeof value === "number"
    ? value
    : value.trim() !== "" && Number.isFinite(Number(value))
      ? Number(value)
      : null;

  return (
    <div className="stat-card group relative isolate overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition duration-300 hover:-translate-y-0.5 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <span aria-hidden="true" className="stat-card-glow pointer-events-none absolute -right-12 -top-14 h-36 w-36 rounded-full bg-gradient-to-br from-amber-200/20 via-rose-200/10 to-transparent opacity-0 blur-2xl transition duration-500 group-hover:scale-125 group-hover:opacity-100" />
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className={`tabular-nums mt-2 ${valueSize === "large" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl"} font-extrabold text-slate-900 dark:text-white`}>
            {numericValue !== null ? <CountUp from={0} to={numericValue} duration={1.4} trigger="load" easing="easeOut" separator="," prefix={prefix} suffix={suffix} /> : value}
          </p>
          {subtitle && (
            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ACCENT_BG[accent]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
};
