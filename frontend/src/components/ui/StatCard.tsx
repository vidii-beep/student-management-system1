import React from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: "indigo" | "emerald" | "amber" | "sky" | "rose";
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
}) => {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {value}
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
