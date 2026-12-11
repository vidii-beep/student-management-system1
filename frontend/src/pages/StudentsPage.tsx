import React, { useEffect, useState } from "react";
import { Download, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ColumnDef, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import { Course, Department, Student } from "../types/models";

const EMPTY_FORM = {
  roll_number: "",
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  date_of_birth: "",
  gender: "Male",
  address: "",
  department: "",
  course: "",
  admission_date: "",
  admission_year: String(new Date().getFullYear()),
};

export const StudentsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === "Admin";

  const [students, setStudents] = useState<Student[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [ordering, setOrdering] = useState("student_id");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [viewing, setViewing] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  const loadLookups = async () => {
    try {
      const [dRes, cRes] = await Promise.all([
        apiClient.list<Department>("departments", { page_size: 100 }),
        apiClient.list<Course>("courses", { page_size: 100 }),
      ]);
      setDepartments(dRes.results);
      setCourses(cRes.results);
    } catch {
      // handled on main load
    }
  };

  const loadStudents = async () => {
    setLoading(true);
    try {
      const res = await apiClient.list<Student>("students", {
        search,
        department: deptFilter,
        course: courseFilter,
        admission_year: yearFilter,
        ordering,
        page,
        page_size: 15,
      });
      setStudents(res.results);
      setTotalCount(res.count);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to fetch students.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLookups();
  }, []);

  useEffect(() => {
    loadStudents();
  }, [search, deptFilter, courseFilter, yearFilter, ordering, page]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (stu: Student) => {
    setEditing(stu);
    setForm({
      roll_number: stu.roll_number,
      first_name: stu.first_name,
      last_name: stu.last_name,
      email: stu.email || "",
      phone: stu.phone || "",
      date_of_birth: stu.date_of_birth || "",
      gender: stu.gender || "Male",
      address: stu.address || "",
      department: stu.department ? String(stu.department) : "",
      course: stu.course ? String(stu.course) : "",
      admission_date: stu.admission_date || "",
      admission_year: stu.admission_year ? String(stu.admission_year) : "",
    });
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload: Record<string, unknown> = {
      roll_number: form.roll_number.trim(),
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      date_of_birth: form.date_of_birth || null,
      gender: form.gender || null,
      address: form.address.trim() || null,
      department: form.department ? Number(form.department) : null,
      course: form.course ? Number(form.course) : null,
      admission_date: form.admission_date || null,
      admission_year: form.admission_year ? Number(form.admission_year) : null,
    };
    try {
      if (editing) {
        await apiClient.update("students", editing.student_id, payload);
        showToast("Student updated successfully.", "success");
      } else {
        await apiClient.create("students", payload);
        showToast("Student added successfully.", "success");
      }
      setFormOpen(false);
      loadStudents();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save student.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeletingLoading(true);
    try {
      await apiClient.remove("students", deleting.student_id);
      showToast("Student deleted.", "success");
      setDeleting(null);
      loadStudents();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cannot delete student.", "error");
    } finally {
      setDeletingLoading(false);
    }
  };

  const columns: ColumnDef<Student>[] = [
    {
      key: "roll_number",
      header: "Roll No.",
      sortable: true,
      render: (s) => <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">{s.roll_number}</span>,
    },
    {
      key: "first_name",
      header: "Student Name",
      sortable: true,
      render: (s) => (
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-rose-200/15 bg-gradient-to-br from-rose-200/15 to-amber-200/10 text-xs font-bold text-amber-100">{`${s.first_name[0] || "S"}${s.last_name[0] || ""}`.toUpperCase()}</span>
          <div className="min-w-0"><p className="font-semibold text-slate-900 dark:text-slate-100">{s.first_name} {s.last_name}</p>
          <p className="text-xs text-slate-500">{s.email || "No email"}</p></div>
        </div>
      ),
    },
    {
      key: "department",
      header: "Department",
      render: (s) => <span className="text-xs font-medium">{s.department_name || "—"}</span>,
    },
    {
      key: "course",
      header: "Course",
      render: (s) => <span className="text-xs">{s.course_name || "—"}</span>,
    },
    {
      key: "admission_year",
      header: "Admission",
      sortable: true,
      render: (s) => <span className="tabular-nums text-xs">{s.admission_year || "—"}</span>,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (s) => (
        <div className="flex justify-end gap-1">
          <button
            type="button"
            onClick={() => setViewing(s)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
            title="View Profile"
          >
            <Eye className="h-4 w-4" />
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => openEdit(s)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeleting(s)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                title="Delete"
              >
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Student Directory</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage student admissions, academic assignments, and contact records
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => apiClient.exportStudentsCsv({ search, department: deptFilter, course: courseFilter, admission_year: yearFilter })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add Student
            </button>
          </div>
        )}
      </div>

      <DataTable
        columns={columns}
        data={students}
        loading={loading}
        getRowKey={(s) => s.student_id}
        search={search}
        onSearchChange={(val) => {
          setPage(1);
          setSearch(val);
        }}
        searchPlaceholder="Search by name, roll no., or email..."
        ordering={ordering}
        onOrderingChange={setOrdering}
        page={page}
        pageSize={15}
        totalCount={totalCount}
        onPageChange={setPage}
        filters={
          <>
            <select
              value={deptFilter}
              onChange={(e) => {
                setPage(1);
                setDeptFilter(e.target.value);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.department_name}
                </option>
              ))}
            </select>
            <select
              value={courseFilter}
              onChange={(e) => {
                setPage(1);
                setCourseFilter(e.target.value);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.course_id} value={c.course_id}>
                  {c.course_name}
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Year (e.g. 2025)"
              value={yearFilter}
              onChange={(e) => {
                setPage(1);
                setYearFilter(e.target.value);
              }}
              className="w-32 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </>
        }
      />

      {/* Profile View Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.first_name} ${viewing.last_name}` : ""}
        subtitle={viewing ? `Roll Number: ${viewing.roll_number}` : ""}
        size="lg"
      >
        {viewing && (
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ["Roll Number", viewing.roll_number],
              ["First Name", viewing.first_name],
              ["Last Name", viewing.last_name],
              ["Email", viewing.email || "—"],
              ["Phone", viewing.phone || "—"],
              ["Date of Birth", viewing.date_of_birth || "—"],
              ["Gender", viewing.gender || "—"],
              ["Department", viewing.department_name || "—"],
              ["Course", viewing.course_name || "—"],
              ["Admission Date", viewing.admission_date || "—"],
              ["Admission Year", viewing.admission_year ? String(viewing.admission_year) : "—"],
              ["Address", viewing.address || "—"],
            ].map(([label, val]) => (
              <div key={label} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
                <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">{val}</p>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Add / Edit Student Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit Student Record" : "Register New Student"}
        size="lg"
      >
        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Roll Number *</label>
            <input required value={form.roll_number} onChange={(e) => setForm({ ...form, roll_number: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">First Name *</label>
            <input required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Last Name *</label>
            <input required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Date of Birth</label>
            <input type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Gender</label>
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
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
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Course</label>
            <select value={form.course} onChange={(e) => setForm({ ...form, course: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Course</option>
              {courses.map((c) => (
                <option key={c.course_id} value={c.course_id}>{c.course_name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Admission Date</label>
            <input type="date" value={form.admission_date} onChange={(e) => setForm({ ...form, admission_date: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Admission Year</label>
            <input type="number" value={form.admission_year} onChange={(e) => setForm({ ...form, admission_year: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Address</label>
            <textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              {saving ? "Saving..." : editing ? "Update Student" : "Create Student"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        loading={deletingLoading}
        message={deleting ? `Are you sure you want to delete ${deleting.first_name} ${deleting.last_name} (${deleting.roll_number})?` : ""}
      />
    </div>
  );
};
