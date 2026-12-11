import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ColumnDef, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import { AcademicYear, Semester } from "../types/models";

export const AcademicCalendarPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === "Admin";

  const [tab, setTab] = useState<"years" | "semesters">("years");
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(true);

  const [yearModal, setYearModal] = useState(false);
  const [editingYear, setEditingYear] = useState<AcademicYear | null>(null);
  const [yearForm, setYearForm] = useState({ year_name: "", start_date: "", end_date: "" });

  const [semModal, setSemModal] = useState(false);
  const [editingSem, setEditingSem] = useState<Semester | null>(null);
  const [semForm, setSemForm] = useState({ semester_number: "1", academic_year: "" });

  const [deleting, setDeleting] = useState<{ type: "academic-years" | "semesters"; id: number; name: string } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [yRes, sRes] = await Promise.all([
        apiClient.list<AcademicYear>("academic-years", { page_size: 100 }),
        apiClient.list<Semester>("semesters", { page_size: 100 }),
      ]);
      setYears(yRes.results);
      setSemesters(sRes.results);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load academic calendar.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const saveYear = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingYear) {
        await apiClient.update("academic-years", editingYear.academic_year_id, yearForm);
        showToast("Academic year updated.", "success");
      } else {
        await apiClient.create("academic-years", yearForm);
        showToast("Academic year created.", "success");
      }
      setYearModal(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save academic year.", "error");
    }
  };

  const saveSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        semester_number: Number(semForm.semester_number),
        academic_year: semForm.academic_year ? Number(semForm.academic_year) : null,
      };
      if (editingSem) {
        await apiClient.update("semesters", editingSem.semester_id, payload);
        showToast("Semester updated.", "success");
      } else {
        await apiClient.create("semesters", payload);
        showToast("Semester created.", "success");
      }
      setSemModal(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save semester.", "error");
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await apiClient.remove(deleting.type, deleting.id);
      showToast("Record deleted.", "success");
      setDeleting(null);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cannot delete record.", "error");
    }
  };

  const yearCols: ColumnDef<AcademicYear>[] = [
    { key: "year_name", header: "Academic Year", render: (y) => <span className="font-semibold">{y.year_name}</span> },
    { key: "start_date", header: "Start Date", render: (y) => <span className="tabular-nums text-xs">{y.start_date}</span> },
    { key: "end_date", header: "End Date", render: (y) => <span className="tabular-nums text-xs">{y.end_date}</span> },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (y: AcademicYear) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingYear(y);
                    setYearForm({ year_name: y.year_name, start_date: y.start_date, end_date: y.end_date });
                    setYearModal(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting({ type: "academic-years", id: y.academic_year_id, name: y.year_name })}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  const semCols: ColumnDef<Semester>[] = [
    { key: "semester_number", header: "Semester", render: (s) => <span className="font-semibold">Semester {s.semester_number}</span> },
    { key: "year_name", header: "Academic Year", render: (s) => <span className="text-xs font-medium">{s.year_name || "—"}</span> },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (s: Semester) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingSem(s);
                    setSemForm({ semester_number: String(s.semester_number), academic_year: s.academic_year ? String(s.academic_year) : "" });
                    setSemModal(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting({ type: "semesters", id: s.semester_id, name: `Semester ${s.semester_number}` })}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Academic Years &amp; Semesters</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Configure academic sessions and semester terms</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
            <button type="button" onClick={() => setTab("years")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "years" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
              Academic Years ({years.length})
            </button>
            <button type="button" onClick={() => setTab("semesters")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "semesters" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
              Semesters ({semesters.length})
            </button>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                if (tab === "years") {
                  setEditingYear(null);
                  setYearForm({ year_name: "", start_date: "", end_date: "" });
                  setYearModal(true);
                } else {
                  setEditingSem(null);
                  setSemForm({ semester_number: "1", academic_year: years[0]?.academic_year_id ? String(years[0].academic_year_id) : "" });
                  setSemModal(true);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              {tab === "years" ? "Add Year" : "Add Semester"}
            </button>
          )}
        </div>
      </div>

      {tab === "years" ? (
        <DataTable columns={yearCols} data={years} loading={loading} getRowKey={(y) => y.academic_year_id} />
      ) : (
        <DataTable columns={semCols} data={semesters} loading={loading} getRowKey={(s) => s.semester_id} />
      )}

      <Modal open={yearModal} onClose={() => setYearModal(false)} title={editingYear ? "Edit Academic Year" : "Add Academic Year"}>
        <form onSubmit={saveYear} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Year Name (e.g. 2026-27) *</label>
            <input required value={yearForm.year_name} onChange={(e) => setYearForm({ ...yearForm, year_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Start Date *</label>
              <input type="date" required value={yearForm.start_date} onChange={(e) => setYearForm({ ...yearForm, start_date: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">End Date *</label>
              <input type="date" required value={yearForm.end_date} onChange={(e) => setYearForm({ ...yearForm, end_date: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setYearModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Save</button>
          </div>
        </form>
      </Modal>

      <Modal open={semModal} onClose={() => setSemModal(false)} title={editingSem ? "Edit Semester" : "Add Semester"}>
        <form onSubmit={saveSemester} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Semester Number (1–12) *</label>
            <input type="number" min={1} max={12} required value={semForm.semester_number} onChange={(e) => setSemForm({ ...semForm, semester_number: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Academic Year *</label>
            <select required value={semForm.academic_year} onChange={(e) => setSemForm({ ...semForm, academic_year: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Year</option>
              {years.map((y) => <option key={y.academic_year_id} value={y.academic_year_id}>{y.year_name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSemModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Save</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={confirmDelete} message={deleting ? `Delete ${deleting.name}?` : ""} />
    </div>
  );
};
