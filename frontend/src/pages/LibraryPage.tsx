import React, { useEffect, useState } from "react";
import { BookMarked, BookOpen, BookPlus, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ColumnDef, DataTable } from "../components/ui/DataTable";
import { Modal } from "../components/ui/Modal";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { apiClient } from "../services/apiClient";
import { BookIssue, LibraryBook, Student } from "../types/models";
import libraryBannerImg from "../assets/images/library-banner.jpg";

export const LibraryPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === "Admin";
  const canSeeIssues = user?.role === "Admin" || user?.role === "Student";

  const [tab, setTab] = useState<"books" | "issues">("books");
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [issues, setIssues] = useState<BookIssue[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [issueStatusFilter, setIssueStatusFilter] = useState("");

  const [bookModal, setBookModal] = useState(false);
  const [editingBook, setEditingBook] = useState<LibraryBook | null>(null);
  const [bookForm, setBookForm] = useState({
    book_title: "",
    author: "",
    isbn: "",
    publisher: "",
    total_copies: "1",
    available_copies: "1",
  });

  const [issueModal, setIssueModal] = useState(false);
  const [issueForm, setIssueForm] = useState({
    book: "",
    student: "",
    issue_date: new Date().toISOString().slice(0, 10),
    due_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  });

  const [deleting, setDeleting] = useState<LibraryBook | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const bRes = await apiClient.list<LibraryBook>("library-books", { search, page_size: 200 });
      setBooks(bRes.results);

      if (canSeeIssues) {
        const iRes = await apiClient.list<BookIssue>("book-issues", {
          status: issueStatusFilter,
          page_size: 200,
        });
        setIssues(iRes.results);
      }
      if (isAdmin) {
        const sRes = await apiClient.list<Student>("students", { page_size: 200 });
        setStudents(sRes.results);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load library catalog.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [search, issueStatusFilter]);

  const saveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        book_title: bookForm.book_title.trim(),
        author: bookForm.author.trim() || null,
        isbn: bookForm.isbn.trim() || null,
        publisher: bookForm.publisher.trim() || null,
        total_copies: Number(bookForm.total_copies),
        available_copies: Number(bookForm.available_copies),
      };
      if (editingBook) {
        await apiClient.update("library-books", editingBook.book_id, payload);
        showToast("Book updated.", "success");
      } else {
        await apiClient.create("library-books", payload);
        showToast("Book added to library.", "success");
      }
      setBookModal(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save book.", "error");
    }
  };

  const issueBook = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.create("book-issues", {
        book: Number(issueForm.book),
        student: Number(issueForm.student),
        issue_date: issueForm.issue_date,
        due_date: issueForm.due_date,
      });
      showToast("Book issued successfully.", "success");
      setIssueModal(false);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to issue book.", "error");
    }
  };

  const handleReturn = async (issueId: number) => {
    try {
      await apiClient.returnBook(issueId);
      showToast("Book returned and availability updated.", "success");
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to return book.", "error");
    }
  };

  const handleDeleteBook = async () => {
    if (!deleting) return;
    try {
      await apiClient.remove("library-books", deleting.book_id);
      showToast("Book removed.", "success");
      setDeleting(null);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cannot remove book.", "error");
    }
  };

  const bookCols: ColumnDef<LibraryBook>[] = [
    {
      key: "book_title",
      header: "Book Title",
      render: (b) => (
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-9 shrink-0 place-items-center rounded-r-md rounded-l-sm border-l-2 border-amber-200/60 text-sm font-bold text-amber-50 shadow-md" style={{ background: ["linear-gradient(145deg,#765448,#342521)", "linear-gradient(145deg,#52645e,#26342f)", "linear-gradient(145deg,#796848,#393020)"][b.book_id % 3] }} aria-hidden="true">{b.book_title.slice(0, 1).toUpperCase()}</span>
          <div className="min-w-0">
          <p className="font-semibold text-slate-900 dark:text-slate-100">{b.book_title}</p>
          <p className="text-xs text-slate-500">{b.author || "Unknown Author"}</p>
          </div>
        </div>
      ),
    },
    { key: "isbn", header: "ISBN", render: (b) => <span className="font-mono text-xs">{b.isbn || "—"}</span> },
    { key: "publisher", header: "Publisher", render: (b) => <span className="text-xs">{b.publisher || "—"}</span> },
    {
      key: "copies",
      header: "Availability",
      render: (b) => (
        <div className="flex items-center gap-2">
          <span className="tabular-nums text-xs font-semibold">
            {b.available_copies} / {b.total_copies}
          </span>
          <StatusBadge label={b.available_copies > 0 ? "Available" : "Out of Stock"} variant={b.available_copies > 0 ? "emerald" : "rose"} />
        </div>
      ),
    },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Actions",
            className: "text-right",
            render: (b: LibraryBook) => (
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingBook(b);
                    setBookForm({
                      book_title: b.book_title,
                      author: b.author || "",
                      isbn: b.isbn || "",
                      publisher: b.publisher || "",
                      total_copies: String(b.total_copies),
                      available_copies: String(b.available_copies),
                    });
                    setBookModal(true);
                  }}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(b)}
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

  const issueCols: ColumnDef<BookIssue>[] = [
    { key: "book_title", header: "Book", render: (i) => <span className="font-semibold">{i.book_title}</span> },
    { key: "student_name", header: "Student", render: (i) => <span className="text-xs font-medium">{i.student_name} ({i.roll_number})</span> },
    { key: "issue_date", header: "Issued", render: (i) => <span className="tabular-nums text-xs">{i.issue_date}</span> },
    { key: "due_date", header: "Due", render: (i) => <span className="tabular-nums text-xs">{i.due_date}</span> },
    { key: "return_date", header: "Returned", render: (i) => <span className="tabular-nums text-xs">{i.return_date || "—"}</span> },
    { key: "status", header: "Status", render: (i) => <StatusBadge label={i.return_date ? "Returned" : "Issued"} /> },
    ...(isAdmin
      ? [
          {
            key: "actions",
            header: "Action",
            className: "text-right",
            render: (i: BookIssue) =>
              !i.return_date ? (
                <button
                  type="button"
                  onClick={() => handleReturn(i.issue_id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Return
                </button>
              ) : (
                <span className="text-xs text-slate-400">Completed</span>
              ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-900 shadow-xs dark:border-slate-800">
        <img
          src={libraryBannerImg}
          alt="CampusCore university library interior"
          className="h-44 w-full object-cover opacity-55 sm:h-48"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-slate-950/30" />
        <div className="absolute inset-0 flex flex-col justify-between p-5 sm:flex-row sm:items-end sm:p-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">Academic Resource Center</p>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">Library Management</h1>
            <p className="mt-1 text-sm text-slate-200/90">Catalog inventory, book circulation, and return tracking</p>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-0">
            {canSeeIssues && (
              <div className="inline-flex rounded-xl border border-white/20 bg-slate-950/60 p-1 backdrop-blur-md">
                <button type="button" onClick={() => setTab("books")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "books" ? "bg-indigo-600 text-white" : "text-slate-200 hover:text-white"}`}>
                  Catalog ({books.length})
                </button>
                <button type="button" onClick={() => setTab("issues")} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === "issues" ? "bg-indigo-600 text-white" : "text-slate-200 hover:text-white"}`}>
                  Issued Books ({issues.length})
                </button>
              </div>
            )}
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setIssueModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm hover:bg-white/20"
                >
                  <BookPlus className="h-4 w-4" />
                  Issue Book
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingBook(null);
                    setBookForm({ book_title: "", author: "", isbn: "", publisher: "", total_copies: "1", available_copies: "1" });
                    setBookModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  Add Book
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-4 dark:border-indigo-950 dark:from-indigo-950/40 dark:to-slate-900">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-900/70 dark:text-indigo-300"><BookOpen className="h-5 w-5" /></span>
          <div><p className="text-xs font-medium text-slate-500 dark:text-slate-400">Titles in catalog</p><p className="text-xl font-bold text-slate-900 dark:text-white">{books.length}</p></div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4 dark:border-emerald-950 dark:from-emerald-950/30 dark:to-slate-900">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/70 dark:text-emerald-300"><BookMarked className="h-5 w-5" /></span>
          <div><p className="text-xs font-medium text-slate-500 dark:text-slate-400">Copies available</p><p className="text-xl font-bold text-slate-900 dark:text-white">{books.reduce((sum, book) => sum + book.available_copies, 0)}</p></div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-4 dark:border-amber-950 dark:from-amber-950/30 dark:to-slate-900">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/70 dark:text-amber-300"><BookPlus className="h-5 w-5" /></span>
          <div><p className="text-xs font-medium text-slate-500 dark:text-slate-400">Currently issued</p><p className="text-xl font-bold text-slate-900 dark:text-white">{issues.filter((issue) => !issue.return_date).length}</p></div>
        </div>
      </div>

      {tab === "books" ? (
        <DataTable columns={bookCols} data={books} loading={loading} getRowKey={(b) => b.book_id} search={search} onSearchChange={setSearch} searchPlaceholder="Search title, author, ISBN, or publisher..." />
      ) : (
        <DataTable
          columns={issueCols}
          data={issues}
          loading={loading}
          getRowKey={(i) => i.issue_id}
          filters={
            <select value={issueStatusFilter} onChange={(e) => setIssueStatusFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800">
              <option value="">All Statuses</option>
              <option value="issued">Currently Issued</option>
              <option value="returned">Returned</option>
            </select>
          }
        />
      )}

      <Modal open={bookModal} onClose={() => setBookModal(false)} title={editingBook ? "Edit Book" : "Add Library Book"}>
        <form onSubmit={saveBook} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Book Title *</label>
            <input required value={bookForm.book_title} onChange={(e) => setBookForm({ ...bookForm, book_title: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Author</label>
              <input value={bookForm.author} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">ISBN</label>
              <input value={bookForm.isbn} onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Publisher</label>
              <input value={bookForm.publisher} onChange={(e) => setBookForm({ ...bookForm, publisher: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Total *</label>
                <input type="number" min="0" required value={bookForm.total_copies} onChange={(e) => setBookForm({ ...bookForm, total_copies: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Available *</label>
                <input type="number" min="0" required value={bookForm.available_copies} onChange={(e) => setBookForm({ ...bookForm, available_copies: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBookModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Save Book</button>
          </div>
        </form>
      </Modal>

      <Modal open={issueModal} onClose={() => setIssueModal(false)} title="Issue Book to Student">
        <form onSubmit={issueBook} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Book *</label>
            <select required value={issueForm.book} onChange={(e) => setIssueForm({ ...issueForm, book: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Available Book</option>
              {books.filter((b) => b.available_copies > 0).map((b) => (
                <option key={b.book_id} value={b.book_id}>{b.book_title} ({b.available_copies} left)</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Student *</label>
            <select required value={issueForm.student} onChange={(e) => setIssueForm({ ...issueForm, student: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="">Select Student</option>
              {students.map((s) => <option key={s.student_id} value={s.student_id}>{s.roll_number} — {s.first_name} {s.last_name}</option>)}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Issue Date *</label>
              <input type="date" required value={issueForm.issue_date} onChange={(e) => setIssueForm({ ...issueForm, issue_date: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Due Date *</label>
              <input type="date" required value={issueForm.due_date} onChange={(e) => setIssueForm({ ...issueForm, due_date: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIssueModal(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium dark:border-slate-700">Cancel</button>
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Issue Book</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDeleteBook} message={deleting ? `Remove "${deleting.book_title}" from catalog?` : ""} />
    </div>
  );
};
