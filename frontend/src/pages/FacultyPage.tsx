import React, { useEffect, useState } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ColumnDef, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import { Department, Faculty } from "../types/models";

const EMPTY_FORM = {
  faculty_name: "",
  email: "",
  phone: "",
  designation: "Assistant Professor",
  department: "",
  joining_date: "",
};

export const FacultyPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === "Admin";

  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Faculty | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState<Faculty | null>(null);
  const [deleting, setDeleting] = useState<Faculty | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [fRes, dRes] = await Promise.all([
        apiClient.list<Faculty>("faculty", { search, department: deptFilter, page_size: 100 }),
        apiClient.list<Department>("departments", { page_size: 100 }),
      ]);
      setFacultyList(fRes.results);
      setDepartments(dRes.results);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load faculty.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, deptFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (f: Faculty) => {
    setEditing(f);
    setForm({
      faculty_name: f.faculty_name,
      email: f.email || "",
      phone: f.phone || "",
      designation: f.designation || "",
      department: f.department ? String(f.department) : "",
      joining_date: f.joining_date || "",
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      faculty_name: form.faculty_name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      designation: form.designation.trim() || null,
      department: form.department ? Number(form.department) : null,
      joining_date: form.joining_date || null,
    };
    try {
      if (editing) {
        await apiClient.update("faculty", editing.faculty_id, payload);
        showToast("Faculty updated.", "success");
      } else {
        await apiClient.create("faculty", payload);
        showToast("Faculty member added.", "success");
      }
      setFormOpen(false);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save faculty.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await apiClient.remove("faculty", deleting.faculty_id);
      showToast("Faculty removed.", "success");
      setDeleting(null);
      loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cannot remove faculty.", "error");
    }
  };

  const columns: ColumnDef<Faculty>[] = [
    {
      key: "faculty_name",
      header: "Faculty Member",
      render: (f) => (
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-sky-200/15 bg-gradient-to-br from-sky-200/15 to-rose-200/10 text-xs font-bold text-sky-100">{f.faculty_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
          <div className="min-w-0"><p className="font-semibold text-slate-900 dark:text-slate-100">{f.faculty_name}</p>
          <p className="text-xs text-slate-500">{f.email || "No email"}</p></div>
        </div>
      ),
    },
    {
      key: "designation",
      header: "Designation",
      render: (f) => <StatusBadge label={f.designation || "Faculty"} variant="sky" />,
    },
    {
      key: "department",
      header: "Department",
      render: (f) => <span className="text-xs font-medium">{f.department_name || "—"}</span>,
    },
    {
      key: "assigned_subjects",
      header: "Assigned Subjects",
      render: (f) => (
        <div className="flex flex-wrap gap-1">
          {(f.assigned_subjects_summary || []).length === 0 ? (
            <span className="text-xs text-slate-400">None</span>
          ) : (
            f.assigned_subjects_summary?.map((sub) => (
              <span key={sub.faculty_subject_id} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {sub.subject_code || sub.subject_name}
              </span>
            ))
          )}
        </div>
      ),
    },
    {
      key: "joining_date",
      header: "Joining Date",
      render: (f) => <span className="text-xs">{f.joining_date || "—"}</span>,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (f) => (
        <div className="flex justify-end gap-1">
          <button type="button" onClick={() => setViewing(f)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800" title="View Profile">
            <Eye className="h-4 w-4" />
          </button>
          {isAdmin && (
            <>
              <button type="button" onClick={() => openEdit(f)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800" title="Edit">
                <Pencil className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setDeleting(f)} className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50" title="Delete">
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Faculty Directory</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Academic staff, designations, department memberships, and subject allocations
          </p>
        </div>
        {isAdmin && (
          <button type="button" onClick={openCreate} className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700">
            <Plus className="h-4 w-4" />
            Add Faculty
          </button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={facultyList}
        loading={loading}
        getRowKey={(f) => f.faculty_id}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search faculty by name, email, or designation..."
        filters={
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
            ))}
          </select>
        }
      />

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.faculty_name || ""} subtitle={viewing?.designation || ""}>
        {viewing && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Email</p>
                <p className="text-sm font-medium">{viewing.email || "—"}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Phone</p>
                <p className="text-sm font-medium">{viewing.phone || "—"}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Department</p>
                <p className="text-sm font-medium">{viewing.department_name || "—"}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Joining Date</p>
                <p className="text-sm font-medium">{viewing.joining_date || "—"}</p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Assigned Subjects</p>
              <div className="space-y-2">
                {(viewing.assigned_subjects_summary || []).length === 0 && <p className="text-xs text-slate-500">No subjects assigned.</p>}
                {viewing.assigned_subjects_summary?.map((sub) => (
                  <div key={sub.faculty_subject_id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-sm dark:border-slate-800">
                    <span className="font-medium">{sub.subject_name} ({sub.subject_code})</span>
                    <span className="text-xs text-slate-500">Sem {sub.semester_number} · {sub.year_name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? "Edit Faculty Profile" : "Add Faculty Member"}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Faculty Name *</label>
            <input required value={form.faculty_name} onChange={(e) => setForm({ ...form, faculty_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Designation</label>
              <input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Department</label>
              <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Joining Date</label>
              <input type="date" value={form.joining_date} onChange={(e) => setForm({ ...form, joining_date: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              {saving ? "Saving..." : editing ? "Update Faculty" : "Create Faculty"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        message={deleting ? `Delete faculty profile for ${deleting.faculty_name}?` : ""}
      />
    </div>
  );
};
