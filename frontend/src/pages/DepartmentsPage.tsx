import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ColumnDef, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import { Department } from "../types/models";
import campusHeroImg from "../assets/images/campus-hero.jpg";

export const DepartmentsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === "Admin";

  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [form, setForm] = useState({ department_name: "", department_code: "", description: "" });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Department | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiClient.list<Department>("departments", { search, page_size: 100 });
      setDepartments(res.results);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load departments.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        department_name: form.department_name.trim(),
        department_code: form.department_code.trim() || null,
        description: form.description.trim() || null,
      };
      if (editing) {
        await apiClient.update("departments", editing.department_id, payload);
        showToast("Department updated.", "success");
      } else {
        await apiClient.create("departments", payload);
        showToast("Department created.", "success");
      }
      setFormOpen(false);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save department.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await apiClient.remove("departments", deleting.department_id);
      showToast("Department deleted.", "success");
      setDeleting(null);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cannot delete department.", "error");
    }
  };

  const columns: ColumnDef<Department>[] = [
    {
      key: "department_code",
      header: "Code",
      render: (d) => <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">{d.department_code || "—"}</span>,
    },
    {
      key: "department_name",
      header: "Department Name",
      render: (d) => <span className="font-semibold text-slate-900 dark:text-slate-100">{d.department_name}</span>,
    },
    {
      key: "description",
      header: "Description",
      render: (d) => <span className="text-xs text-slate-500 dark:text-slate-400">{d.description || "—"}</span>,
    },
    {
      key: "counts",
      header: "Size",
      render: (d) => (
        <span className="text-xs text-slate-600 dark:text-slate-300">
          {d.student_count ?? 0} students · {d.faculty_count ?? 0} faculty · {d.course_count ?? 0} courses
        </span>
      ),
    },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (d: Department) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(d);
                    setForm({
                      department_name: d.department_name,
                      department_code: d.department_code || "",
                      description: d.description || "",
                    });
                    setFormOpen(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(d)}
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Departments</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Academic departments and structural units</p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({ department_name: "", department_code: "", description: "" });
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Department
          </button>
        )}
      </div>

      {!loading && departments.length > 0 && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {departments.slice(0, 3).map((department) => (
          <article key={department.department_id} className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="relative h-24 overflow-hidden"><img src={campusHeroImg} alt="University campus" className="h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#17110f]/90 via-[#17110f]/35 to-transparent" />
              <span className="absolute bottom-3 left-4 rounded-full border border-white/15 bg-black/25 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-widest text-amber-100 backdrop-blur">{department.department_code || "ACADEMIC UNIT"}</span>
            </div>
            <div className="p-4"><h2 className="text-base font-bold text-slate-900 dark:text-white">{department.department_name}</h2>
              <p className="mt-1 line-clamp-2 min-h-9 text-xs leading-relaxed text-slate-500">{department.description || "Academic department and learning community."}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div><p className="text-base font-bold text-amber-100">{department.student_count ?? 0}</p><p className="text-[10px] uppercase tracking-wider text-slate-500">Students</p></div>
                <div><p className="text-base font-bold text-amber-100">{department.faculty_count ?? 0}</p><p className="text-[10px] uppercase tracking-wider text-slate-500">Faculty</p></div>
                <div><p className="text-base font-bold text-amber-100">{department.course_count ?? 0}</p><p className="text-[10px] uppercase tracking-wider text-slate-500">Courses</p></div>
              </div>
            </div>
          </article>
        ))}
      </div>}

      <DataTable
        columns={columns}
        data={departments}
        loading={loading}
        getRowKey={(d) => d.department_id}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search departments..."
      />

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? "Edit Department" : "Add Department"}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Department Name *</label>
            <input required value={form.department_name} onChange={(e) => setForm({ ...form, department_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Department Code</label>
            <input value={form.department_code} onChange={(e) => setForm({ ...form, department_code: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        message={deleting ? `Delete department "${deleting.department_name}"?` : ""}
      />
    </div>
  );
};
