import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ColumnDef, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import {
  AcademicYear,
  Course,
  FeeStructure,
  Payment,
  Semester,
  Student,
  StudentFeeSummary,
} from "../types/models";

function formatINR(val: number | string | undefined) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
    Number(val || 0)
  );
}

export const FeesPaymentsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === "Admin";

  const [tab, setTab] = useState<"balances" | "payments" | "structures">("balances");
  const [summaries, setSummaries] = useState<StudentFeeSummary[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("");

  const [payModal, setPayModal] = useState(false);
  const [payForm, setPayForm] = useState({
    student: "",
    fee_structure: "",
    amount_paid: "",
    payment_date: new Date().toISOString().slice(0, 10),
    payment_method: "UPI",
    payment_status: "Paid",
  });

  const [fsModal, setFsModal] = useState(false);
  const [fsForm, setFsForm] = useState({ course: "", academic_year: "", semester: "", total_fee: "" });
  const [deleting, setDeleting] = useState<{ type: "payments" | "fee-structures"; id: number } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sumRes, pRes, fsRes, cRes, yRes, sRes] = await Promise.all([
        apiClient.getStudentFeeSummary(),
        apiClient.list<Payment>("payments", { search, payment_method: methodFilter, page_size: 200 }),
        apiClient.list<FeeStructure>("fee-structures", { page_size: 100 }),
        apiClient.list<Course>("courses", { page_size: 100 }),
        apiClient.list<AcademicYear>("academic-years", { page_size: 100 }),
        apiClient.list<Semester>("semesters", { page_size: 100 }),
      ]);
      setSummaries(sumRes);
      setPayments(pRes.results);
      setStructures(fsRes.results);
      setCourses(cRes.results);
      setYears(yRes.results);
      setSemesters(sRes.results);
      if (isAdmin) {
        const stuRes = await apiClient.list<Student>("students", { page_size: 200 });
        setStudents(stuRes.results);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load fee data.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [search, methodFilter]);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.create("payments", {
        student: Number(payForm.student),
        fee_structure: Number(payForm.fee_structure),
        amount_paid: Number(payForm.amount_paid),
        payment_date: payForm.payment_date,
        payment_method: payForm.payment_method,
        payment_status: payForm.payment_status,
      });
      showToast("Payment recorded successfully.", "success");
      setPayModal(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to record payment.", "error");
    }
  };

  const handleSaveStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.create("fee-structures", {
        course: Number(fsForm.course),
        academic_year: Number(fsForm.academic_year),
        semester: Number(fsForm.semester),
        total_fee: Number(fsForm.total_fee),
      });
      showToast("Fee structure created.", "success");
      setFsModal(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save fee structure.", "error");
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

  const balanceCols: ColumnDef<StudentFeeSummary>[] = [
    { key: "roll_number", header: "Roll No.", render: (r) => <span className="font-mono text-xs font-semibold text-indigo-600">{r.roll_number}</span> },
    { key: "student_name", header: "Student", render: (r) => <span className="font-medium">{r.student_name}</span> },
    { key: "course_name", header: "Course", render: (r) => <span className="text-xs">{r.course_name || "—"}</span> },
    { key: "total_fee", header: "Total Fee", render: (r) => <span className="tabular-nums text-xs font-medium">{formatINR(r.total_fee)}</span> },
    { key: "total_paid", header: "Total Paid", render: (r) => <span className="tabular-nums text-xs font-semibold text-emerald-600">{formatINR(r.total_paid)}</span> },
    { key: "pending_balance", header: "Balance", render: (r) => <span className="tabular-nums text-xs font-bold text-rose-600">{formatINR(r.pending_balance)}</span> },
    { key: "status", header: "Status", render: (r) => <StatusBadge label={r.status} /> },
  ];

  const paymentCols: ColumnDef<Payment>[] = [
    { key: "payment_date", header: "Date", render: (p) => <span className="tabular-nums text-xs">{p.payment_date}</span> },
    { key: "roll_number", header: "Roll No.", render: (p) => <span className="font-mono text-xs font-semibold text-indigo-600">{p.roll_number}</span> },
    { key: "student_name", header: "Student", render: (p) => <span className="font-medium">{p.student_name}</span> },
    { key: "course_name", header: "Fee Plan", render: (p) => <span className="text-xs">{p.course_name} (Sem {p.semester_number})</span> },
    { key: "amount_paid", header: "Amount", render: (p) => <span className="tabular-nums text-sm font-semibold text-emerald-600">{formatINR(p.amount_paid)}</span> },
    { key: "payment_method", header: "Method", render: (p) => <span className="text-xs">{p.payment_method || "—"}</span> },
    { key: "payment_status", header: "Status", render: (p) => <StatusBadge label={p.payment_status} /> },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (p: Payment) => (
              <button
                type="button"
                onClick={() => setDeleting({ type: "payments", id: p.payment_id })}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ),
          },
        ]
      : []),
  ];

  const structureCols: ColumnDef<FeeStructure>[] = [
    { key: "course_name", header: "Course", render: (f) => <span className="font-semibold">{f.course_name}</span> },
    { key: "year_name", header: "Academic Year", render: (f) => <span className="text-xs">{f.year_name}</span> },
    { key: "semester_number", header: "Semester", render: (f) => <span className="text-xs">Sem {f.semester_number}</span> },
    { key: "total_fee", header: "Total Fee", render: (f) => <span className="tabular-nums text-sm font-bold">{formatINR(f.total_fee)}</span> },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (f: FeeStructure) => (
              <button
                type="button"
                onClick={() => setDeleting({ type: "fee-structures", id: f.fee_structure_id })}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Fees &amp; Payment Ledger</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Course fee structures, recorded transactions, and student balances</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
            <button type="button" onClick={() => setTab("balances")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "balances" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
              Balances
            </button>
            <button type="button" onClick={() => setTab("payments")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "payments" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
              Payments ({payments.length})
            </button>
            <button type="button" onClick={() => setTab("structures")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "structures" ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-300"}`}>
              Structures ({structures.length})
            </button>
          </div>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setPayModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Record Payment
              </button>
              <button
                type="button"
                onClick={() => setFsModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Plus className="h-4 w-4" />
                Fee Structure
              </button>
            </>
          )}
        </div>
      </div>

      {tab === "balances" && (
        <DataTable columns={balanceCols} data={summaries} loading={loading} getRowKey={(s) => s.student_id} />
      )}
      {tab === "payments" && (
        <DataTable
          columns={paymentCols}
          data={payments}
          loading={loading}
          getRowKey={(p) => p.payment_id}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search student or roll no..."
          filters={
            <select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
              <option value="">All Methods</option>
              <option value="UPI">UPI</option>
              <option value="Online">Online</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
            </select>
          }
        />
      )}
      {tab === "structures" && (
        <DataTable columns={structureCols} data={structures} loading={loading} getRowKey={(f) => f.fee_structure_id} />
      )}

      <Modal open={payModal} onClose={() => setPayModal(false)} title="Record Student Payment">
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Student *</label>
            <select required value={payForm.student} onChange={(e) => setPayForm({ ...payForm, student: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Student</option>
              {students.map((s) => <option key={s.student_id} value={s.student_id}>{s.roll_number} — {s.first_name} {s.last_name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Fee Structure *</label>
            <select required value={payForm.fee_structure} onChange={(e) => setPayForm({ ...payForm, fee_structure: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Fee Structure</option>
              {structures.map((fs) => (
                <option key={fs.fee_structure_id} value={fs.fee_structure_id}>
                  {fs.course_name} · Sem {fs.semester_number} ({fs.year_name}) — {formatINR(fs.total_fee)}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Amount Paid *</label>
              <input type="number" step="0.01" min="1" required value={payForm.amount_paid} onChange={(e) => setPayForm({ ...payForm, amount_paid: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Payment Date *</label>
              <input type="date" required value={payForm.payment_date} onChange={(e) => setPayForm({ ...payForm, payment_date: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Payment Method</label>
              <select value={payForm.payment_method} onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="UPI">UPI</option>
                <option value="Online">Online</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Status</label>
              <select value={payForm.payment_status} onChange={(e) => setPayForm({ ...payForm, payment_status: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPayModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Record Payment</button>
          </div>
        </form>
      </Modal>

      <Modal open={fsModal} onClose={() => setFsModal(false)} title="Create Fee Structure">
        <form onSubmit={handleSaveStructure} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Course *</label>
            <select required value={fsForm.course} onChange={(e) => setFsForm({ ...fsForm, course: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Course</option>
              {courses.map((c) => <option key={c.course_id} value={c.course_id}>{c.course_name}</option>)}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Academic Year *</label>
              <select required value={fsForm.academic_year} onChange={(e) => setFsForm({ ...fsForm, academic_year: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Year</option>
                {years.map((y) => <option key={y.academic_year_id} value={y.academic_year_id}>{y.year_name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Semester *</label>
              <select required value={fsForm.semester} onChange={(e) => setFsForm({ ...fsForm, semester: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Select Semester</option>
                {semesters.map((s) => <option key={s.semester_id} value={s.semester_id}>Sem {s.semester_number} ({s.year_name})</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Total Fee *</label>
            <input type="number" step="0.01" min="0" required value={fsForm.total_fee} onChange={(e) => setFsForm({ ...fsForm, total_fee: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFsModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Save</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={confirmDelete} message="Delete this financial record?" />
    </div>
  );
};
