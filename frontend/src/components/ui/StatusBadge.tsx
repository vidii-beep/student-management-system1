import React from "react";

type Variant = "emerald" | "amber" | "rose" | "indigo" | "slate" | "sky";

const VARIANT_MAP: Record<Variant, string> = {
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-500/30",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-500/30",
  rose: "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-500/30",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-600/20 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-500/30",
  sky: "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-500/30",
  slate: "bg-slate-100 text-slate-700 ring-slate-600/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-500/30",
};

const AUTO_STATUS: Record<string, Variant> = {
  Present: "emerald",
  Paid: "emerald",
  Active: "emerald",
  Returned: "emerald",
  "A+": "emerald",
  A: "emerald",
  "B+": "sky",
  B: "sky",
  Late: "amber",
  Partial: "amber",
  Issued: "amber",
  C: "amber",
  D: "amber",
  Absent: "rose",
  Unpaid: "rose",
  Overdue: "rose",
  Inactive: "rose",
  F: "rose",
  Admin: "indigo",
  Faculty: "sky",
  Student: "emerald",
};

export const StatusBadge: React.FC<{ label: string; variant?: Variant }> = ({ label, variant }) => {
  const v = variant || AUTO_STATUS[label] || "slate";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${VARIANT_MAP[v]}`}
    >
      {label}
    </span>
  );
};
