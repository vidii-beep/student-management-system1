import React, { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ColumnDef, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import { Faculty, Student, UserAccount, UserRole } from "../types/models";

export const UsersPage: React.FC = () => {
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserAccount | null>(null);
  const [form, setForm] = useState({
    username: "",
    email: "",
    role: "Student" as UserRole,
    student: "",
    faculty: "",
    password: "",
  });
  const [deleting, setDeleting] = useState<UserAccount | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [uRes, sRes, fRes] = await Promise.all([
        apiClient.list<UserAccount>("users", { search, role: roleFilter, page_size: 100 }),
        apiClient.list<Student>("students", { page_size: 200 }),
        apiClient.list<Faculty>("faculty", { page_size: 200 }),
      ]);
      setUsers(uRes.results);
      setStudents(sRes.results);
      setFacultyList(fRes.results);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load users.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [search, roleFilter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = {
        username: form.username.trim(),
        email: form.email.trim(),
        role: form.role,
        student: form.role === "Student" && form.student ? Number(form.student) : null,
        faculty: form.role === "Faculty" && form.faculty ? Number(form.faculty) : null,
      };
      if (form.password.trim()) {
        payload.password = form.password;
      }
      if (editing) {
        await apiClient.update("users", editing.user_id, payload);
        showToast("User account updated.", "success");
      } else {
        await apiClient.create("users", payload);
        showToast("User account created.", "success");
      }
      setModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save user.", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await apiClient.remove("users", deleting.user_id);
      showToast("User deleted.", "success");
      setDeleting(null);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cannot delete user.", "error");
    }
  };

  const columns: ColumnDef<UserAccount>[] = [
    { key: "username", header: "Username", render: (u) => <span className="font-semibold">{u.username}</span> },
    { key: "email", header: "Email", render: (u) => <span className="text-xs">{u.email}</span> },
    { key: "role", header: "Role", render: (u) => <StatusBadge label={u.role} /> },
    {
      key: "linked",
      header: "Linked Profile",
      render: (u) => (
        <span className="text-xs text-slate-500">
          {u.student_name ? `Student: ${u.student_name}` : u.faculty_name ? `Faculty: ${u.faculty_name}` : "System Account"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (u) => (
        <div className="flex justify-end gap-1">
          <button
            type="button"
            onClick={() => {
              setEditing(u);
              setForm({
                username: u.username,
                email: u.email,
                role: u.role,
                student: u.student ? String(u.student) : "",
                faculty: u.faculty ? String(u.faculty) : "",
                password: "",
              });
              setModalOpen(true);
            }}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleting(u)}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Users &amp; Role Governance</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Create secure hashed accounts and bind Student or Faculty profiles
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm({ username: "", email: "", role: "Student", student: "", faculty: "", password: "" });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create User
        </button>
      </div>

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        getRowKey={(u) => u.user_id}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search username or email..."
        filters={
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
            <option value="">All Roles</option>
            <option value="Admin">Admin</option>
            <option value="Faculty">Faculty</option>
            <option value="Student">Student</option>
          </select>
        }
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit User Account" : "Create User Account"}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Username *</label>
              <input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Email *</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Role *</label>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="Admin">Admin</option>
              <option value="Faculty">Faculty</option>
              <option value="Student">Student</option>
            </select>
          </div>
          {form.role === "Student" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Linked Student Profile</label>
              <select value={form.student} onChange={(e) => setForm({ ...form, student: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Student</option>
                {students.map((s) => <option key={s.student_id} value={s.student_id}>{s.roll_number} — {s.first_name} {s.last_name}</option>)}
              </select>
            </div>
          )}
          {form.role === "Faculty" && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Linked Faculty Profile</label>
              <select value={form.faculty} onChange={(e) => setForm({ ...form, faculty: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Faculty</option>
                {facultyList.map((f) => <option key={f.faculty_id} value={f.faculty_id}>{f.faculty_name}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              {editing ? "Reset Password (leave blank to keep current)" : "Password (min 8 chars) *"}
            </label>
            <input type="password" required={!editing} minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Save User</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} message={deleting ? `Delete user "${deleting.username}"?` : ""} />
    </div>
  );
};
