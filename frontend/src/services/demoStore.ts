import { DemoDatabaseState, GRADING_SCALE, INITIAL_DEMO_DB } from "../data/demoSeed";
import {
  AttendanceRecord,
  AttendanceReportRow,
  BookIssue,
  MarksRecord,
  PaginatedResponse,
  StudentFeeSummary,
  UserAccount,
} from "../types/models";

const DEMO_STORAGE_KEY = "campuscore_demo_db_v1";

function cloneInitial(): DemoDatabaseState {
  return JSON.parse(JSON.stringify(INITIAL_DEMO_DB)) as DemoDatabaseState;
}

export function loadDemoDb(): DemoDatabaseState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const fresh = cloneInitial();
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return JSON.parse(raw) as DemoDatabaseState;
  } catch {
    return cloneInitial();
  }
}

export function saveDemoDb(db: DemoDatabaseState) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

export function resetDemoDb(): DemoDatabaseState {
  const fresh = cloneInitial();
  saveDemoDb(fresh);
  return fresh;
}

export function computeDemoGrade(marksObtained: number, totalMarks: number): string {
  if (!totalMarks || totalMarks <= 0) return "F";
  const pct = (marksObtained / totalMarks) * 100;
  for (const tier of GRADING_SCALE) {
    if (pct >= tier.min_percentage) return tier.grade;
  }
  return "F";
}

function nextId<T extends Record<string, unknown>>(rows: T[], pkField: string): number {
  return rows.reduce((max, r) => Math.max(max, Number(r[pkField] || 0)), 0) + 1;
}

function enrichRecord(db: DemoDatabaseState, resource: string, item: Record<string, unknown>): Record<string, unknown> {
  const deptMap = new Map(db.departments.map((d) => [d.department_id, d]));
  const yearMap = new Map(db.academic_years.map((y) => [y.academic_year_id, y]));
  const semMap = new Map(db.semesters.map((s) => [s.semester_id, s]));
  const courseMap = new Map(db.courses.map((c) => [c.course_id, c]));
  const studentMap = new Map(db.students.map((s) => [s.student_id, s]));
  const facultyMap = new Map(db.faculty.map((f) => [f.faculty_id, f]));
  const subjectMap = new Map(db.subjects.map((s) => [s.subject_id, s]));
  const fsMap = new Map(db.faculty_subjects.map((fs) => [fs.faculty_subject_id, fs]));
  const examMap = new Map(db.examinations.map((e) => [e.examination_id, e]));
  const feeMap = new Map(db.fee_structures.map((f) => [f.fee_structure_id, f]));
  const bookMap = new Map(db.library_books.map((b) => [b.book_id, b]));

  if (resource === "departments") {
    const id = Number(item.department_id);
    return {
      ...item,
      student_count: db.students.filter((s) => s.department === id).length,
      faculty_count: db.faculty.filter((f) => f.department === id).length,
      course_count: db.courses.filter((c) => c.department === id).length,
    };
  }
  if (resource === "semesters") {
    const y = yearMap.get(Number(item.academic_year));
    return { ...item, year_name: y?.year_name };
  }
  if (resource === "courses") {
    const d = deptMap.get(Number(item.department));
    return { ...item, department_name: d?.department_name, department_code: d?.department_code };
  }
  if (resource === "students") {
    const d = deptMap.get(Number(item.department));
    const c = courseMap.get(Number(item.course));
    return {
      ...item,
      full_name: `${item.first_name} ${item.last_name}`.trim(),
      department_name: d?.department_name,
      department_code: d?.department_code,
      course_name: c?.course_name,
      course_code: c?.course_code,
    };
  }
  if (resource === "faculty") {
    const d = deptMap.get(Number(item.department));
    const assigned = db.faculty_subjects
      .filter((fs) => fs.faculty === item.faculty_id)
      .map((fs) => {
        const sub = subjectMap.get(Number(fs.subject));
        const sem = semMap.get(Number(fs.semester));
        const yr = yearMap.get(Number(fs.academic_year));
        return {
          faculty_subject_id: fs.faculty_subject_id,
          subject_id: fs.subject,
          subject_name: sub?.subject_name ?? null,
          subject_code: sub?.subject_code ?? null,
          semester_number: sem?.semester_number ?? null,
          year_name: yr?.year_name ?? null,
        };
      });
    return {
      ...item,
      department_name: d?.department_name,
      department_code: d?.department_code,
      assigned_subjects_summary: assigned,
    };
  }
  if (resource === "subjects") {
    const c = courseMap.get(Number(item.course));
    const s = semMap.get(Number(item.semester));
    return {
      ...item,
      course_name: c?.course_name,
      course_code: c?.course_code,
      semester_number: s?.semester_number,
    };
  }
  if (resource === "enrollments") {
    const st = studentMap.get(Number(item.student));
    const c = courseMap.get(Number(item.course));
    const y = yearMap.get(Number(item.academic_year));
    const s = semMap.get(Number(item.semester));
    return {
      ...item,
      student_name: st ? `${st.first_name} ${st.last_name}` : undefined,
      roll_number: st?.roll_number,
      course_name: c?.course_name,
      year_name: y?.year_name,
      semester_number: s?.semester_number,
    };
  }
  if (resource === "faculty-subjects") {
    const f = facultyMap.get(Number(item.faculty));
    const sub = subjectMap.get(Number(item.subject));
    const y = yearMap.get(Number(item.academic_year));
    const s = semMap.get(Number(item.semester));
    return {
      ...item,
      faculty_name: f?.faculty_name,
      subject_name: sub?.subject_name,
      subject_code: sub?.subject_code,
      year_name: y?.year_name,
      semester_number: s?.semester_number,
    };
  }
  if (resource === "timetable") {
    const fs = fsMap.get(Number(item.faculty_subject));
    const f = fs ? facultyMap.get(Number(fs.faculty)) : undefined;
    const sub = fs ? subjectMap.get(Number(fs.subject)) : undefined;
    const c = sub ? courseMap.get(Number(sub.course)) : undefined;
    const s = fs ? semMap.get(Number(fs.semester)) : undefined;
    return {
      ...item,
      faculty_id: fs?.faculty,
      faculty_name: f?.faculty_name,
      subject_id: fs?.subject,
      subject_name: sub?.subject_name,
      subject_code: sub?.subject_code,
      course_id: sub?.course,
      course_name: c?.course_name,
      semester_number: s?.semester_number,
    };
  }
  if (resource === "attendance") {
    const st = studentMap.get(Number(item.student));
    const sub = subjectMap.get(Number(item.subject));
    const f = facultyMap.get(Number(item.faculty));
    return {
      ...item,
      student_name: st ? `${st.first_name} ${st.last_name}` : undefined,
      roll_number: st?.roll_number,
      department_id: st?.department,
      course_id: st?.course,
      subject_name: sub?.subject_name,
      subject_code: sub?.subject_code,
      faculty_name: f?.faculty_name,
    };
  }
  if (resource === "examinations") {
    const sub = subjectMap.get(Number(item.subject));
    const c = sub ? courseMap.get(Number(sub.course)) : undefined;
    const s = semMap.get(Number(item.semester));
    return {
      ...item,
      subject_name: sub?.subject_name,
      subject_code: sub?.subject_code,
      course_name: c?.course_name,
      semester_number: s?.semester_number,
    };
  }
  if (resource === "marks") {
    const st = studentMap.get(Number(item.student));
    const ex = examMap.get(Number(item.examination));
    const sub = ex ? subjectMap.get(Number(ex.subject)) : undefined;
    const total = Number(ex?.total_marks ?? 0);
    const obtained = Number(item.marks_obtained ?? 0);
    return {
      ...item,
      student_name: st ? `${st.first_name} ${st.last_name}` : undefined,
      roll_number: st?.roll_number,
      examination_name: ex?.examination_name,
      subject_id: ex?.subject,
      subject_name: sub?.subject_name,
      subject_code: sub?.subject_code,
      total_marks: ex?.total_marks,
      percentage: total > 0 ? Number(((obtained / total) * 100).toFixed(2)) : 0,
    };
  }
  if (resource === "fee-structures") {
    const c = courseMap.get(Number(item.course));
    const y = yearMap.get(Number(item.academic_year));
    const s = semMap.get(Number(item.semester));
    return {
      ...item,
      course_name: c?.course_name,
      course_code: c?.course_code,
      year_name: y?.year_name,
      semester_number: s?.semester_number,
    };
  }
  if (resource === "payments") {
    const st = studentMap.get(Number(item.student));
    const fs = feeMap.get(Number(item.fee_structure));
    const c = fs ? courseMap.get(Number(fs.course)) : undefined;
    const y = fs ? yearMap.get(Number(fs.academic_year)) : undefined;
    const s = fs ? semMap.get(Number(fs.semester)) : undefined;
    return {
      ...item,
      student_name: st ? `${st.first_name} ${st.last_name}` : undefined,
      roll_number: st?.roll_number,
      course_name: c?.course_name,
      year_name: y?.year_name,
      semester_number: s?.semester_number,
      total_fee: fs?.total_fee,
    };
  }
  if (resource === "users") {
    const st = item.student ? studentMap.get(Number(item.student)) : undefined;
    const f = item.faculty ? facultyMap.get(Number(item.faculty)) : undefined;
    return {
      ...item,
      student_name: st ? `${st.first_name} ${st.last_name}` : undefined,
      faculty_name: f?.faculty_name,
    };
  }
  if (resource === "book-issues") {
    const b = bookMap.get(Number(item.book));
    const st = studentMap.get(Number(item.student));
    return {
      ...item,
      book_title: b?.book_title,
      isbn: b?.isbn,
      student_name: st ? `${st.first_name} ${st.last_name}` : undefined,
      roll_number: st?.roll_number,
    };
  }
  return item;
}

const RESOURCE_META: Record<string, { key: keyof DemoDatabaseState; pk: string }> = {
  departments: { key: "departments", pk: "department_id" },
  "academic-years": { key: "academic_years", pk: "academic_year_id" },
  semesters: { key: "semesters", pk: "semester_id" },
  courses: { key: "courses", pk: "course_id" },
  students: { key: "students", pk: "student_id" },
  faculty: { key: "faculty", pk: "faculty_id" },
  subjects: { key: "subjects", pk: "subject_id" },
  enrollments: { key: "enrollments", pk: "enrollment_id" },
  "faculty-subjects": { key: "faculty_subjects", pk: "faculty_subject_id" },
  timetable: { key: "timetable", pk: "timetable_id" },
  attendance: { key: "attendance", pk: "attendance_id" },
  examinations: { key: "examinations", pk: "examination_id" },
  marks: { key: "marks", pk: "marks_id" },
  "fee-structures": { key: "fee_structures", pk: "fee_structure_id" },
  payments: { key: "payments", pk: "payment_id" },
  users: { key: "users", pk: "user_id" },
  announcements: { key: "announcements", pk: "announcement_id" },
  "library-books": { key: "library_books", pk: "book_id" },
  "book-issues": { key: "book_issues", pk: "issue_id" },
  events: { key: "events", pk: "event_id" },
};

export function demoComputeFeeSummary(db: DemoDatabaseState, user: UserAccount, studentId?: number): StudentFeeSummary[] {
  if (user.role === "Faculty") {
    throw new Error("Faculty accounts cannot access student financial summaries.");
  }
  let students = db.students;
  if (user.role === "Student") {
    students = students.filter((s) => s.student_id === user.student);
  } else if (studentId) {
    students = students.filter((s) => s.student_id === studentId);
  }
  return students.map((stu) => {
    const dept = db.departments.find((d) => d.department_id === stu.department);
    const course = db.courses.find((c) => c.course_id === stu.course);
    const enrs = db.enrollments.filter((e) => e.student === stu.student_id);
    const matchedFsIds = new Set<number>();
    for (const enr of enrs) {
      const fs = db.fee_structures.find(
        (f) => f.course === enr.course && f.academic_year === enr.academic_year && f.semester === enr.semester
      );
      if (fs) matchedFsIds.add(fs.fee_structure_id);
    }
    if (matchedFsIds.size === 0 && stu.course) {
      db.fee_structures.filter((f) => f.course === stu.course).forEach((f) => matchedFsIds.add(f.fee_structure_id));
    }
    const totalFee = db.fee_structures
      .filter((f) => matchedFsIds.has(f.fee_structure_id))
      .reduce((acc, f) => acc + Number(f.total_fee), 0);
    const totalPaid = db.payments
      .filter((p) => p.student === stu.student_id)
      .reduce((acc, p) => acc + Number(p.amount_paid), 0);
    const pending = Math.max(0, totalFee - totalPaid);
    return {
      student_id: stu.student_id,
      roll_number: stu.roll_number,
      student_name: `${stu.first_name} ${stu.last_name}`,
      department_name: dept?.department_name ?? null,
      course_name: course?.course_name ?? null,
      total_fee: totalFee,
      total_paid: totalPaid,
      pending_balance: pending,
      status: totalFee > 0 && pending === 0 ? "Paid" : totalPaid > 0 ? "Partial" : "Unpaid",
    };
  });
}

export function demoList<T>(
  resource: string,
  user: UserAccount,
  params: Record<string, string | number | undefined> = {}
): PaginatedResponse<T> {
  const db = loadDemoDb();
  const meta = RESOURCE_META[resource];
  if (!meta) throw new Error(`Unknown resource: ${resource}`);

  if (resource === "users" && user.role !== "Admin") {
    throw new Error("Permission denied: Admin access required.");
  }
  if ((resource === "payments" || resource === "book-issues") && user.role === "Faculty") {
    throw new Error("Permission denied.");
  }

  let rows = (db[meta.key] as unknown as Record<string, unknown>[]).map((r) =>
    enrichRecord(db, resource, r)
  );

  // Role scoping
  if (user.role === "Student") {
    if (["students", "enrollments", "attendance", "marks", "payments", "book-issues"].includes(resource)) {
      rows = rows.filter((r) => Number(r.student_id ?? r.student) === user.student);
    }
    if (resource === "timetable") {
      const stu = db.students.find((s) => s.student_id === user.student);
      rows = rows.filter((r) => Number(r.course_id) === stu?.course);
    }
  } else if (user.role === "Faculty") {
    const assignedSubjectIds = new Set(
      db.faculty_subjects.filter((fs) => fs.faculty === user.faculty).map((fs) => fs.subject)
    );
    const assignedCourseIds = new Set(
      db.subjects.filter((s) => assignedSubjectIds.has(s.subject_id)).map((s) => s.course)
    );
    if (resource === "students") {
      rows = rows.filter((r) => assignedCourseIds.has(Number(r.course)));
    } else if (resource === "attendance") {
      rows = rows.filter((r) => assignedSubjectIds.has(Number(r.subject)));
    } else if (resource === "marks") {
      rows = rows.filter((r) => assignedSubjectIds.has(Number(r.subject_id)));
    }
  }

  // Query filters
  const search = String(params.search || "").trim().toLowerCase();
  if (search) {
    rows = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(search));
  }
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "" || ["search", "page", "page_size", "ordering", "active", "mine", "status"].includes(k)) {
      continue;
    }
    rows = rows.filter((r) => String(r[k] ?? "") === String(v));
  }
  if (resource === "book-issues" && params.status === "issued") {
    rows = rows.filter((r) => !r.return_date);
  } else if (resource === "book-issues" && params.status === "returned") {
    rows = rows.filter((r) => Boolean(r.return_date));
  } else if (params.status) {
    rows = rows.filter((r) => String(r.status ?? "") === String(params.status));
  }

  if (params.ordering) {
    const ord = String(params.ordering);
    const desc = ord.startsWith("-");
    const field = desc ? ord.slice(1) : ord;
    rows.sort((a, b) => {
      const av = String(a[field] ?? "");
      const bv = String(b[field] ?? "");
      return desc ? bv.localeCompare(av, undefined, { numeric: true }) : av.localeCompare(bv, undefined, { numeric: true });
    });
  }

  const page = Math.max(1, Number(params.page || 1));
  const pageSize = Math.max(1, Number(params.page_size || 25));
  const start = (page - 1) * pageSize;
  const paged = rows.slice(start, start + pageSize);

  return {
    count: rows.length,
    next: start + pageSize < rows.length ? `?page=${page + 1}` : null,
    previous: page > 1 ? `?page=${page - 1}` : null,
    results: paged as T[],
  };
}

export function demoCreate<T>(resource: string, user: UserAccount, payload: Record<string, unknown>): T {
  const db = loadDemoDb();
  const meta = RESOURCE_META[resource];
  if (!meta) throw new Error(`Unknown resource: ${resource}`);

  if (user.role === "Student") throw new Error("Students cannot create records.");
  if (user.role === "Faculty" && !["attendance", "marks"].includes(resource)) {
    throw new Error("Faculty can only manage attendance and marks.");
  }

  const list = db[meta.key] as unknown as Record<string, unknown>[];

  if (resource === "marks") {
    const exam = db.examinations.find((e) => e.examination_id === Number(payload.examination));
    if (!exam) throw new Error("Examination not found.");
    if (user.role === "Faculty") {
      const allowed = db.faculty_subjects.some(
        (fs) => fs.faculty === user.faculty && fs.subject === exam.subject
      );
      if (!allowed) throw new Error("You can only enter marks for assigned subjects.");
    }
    const obtained = Number(payload.marks_obtained);
    const total = Number(exam.total_marks);
    if (obtained < 0 || obtained > total) {
      throw new Error(`Marks obtained (${obtained}) must be between 0 and ${total}.`);
    }
    payload.grade = payload.grade || computeDemoGrade(obtained, total);
  }

  if (resource === "attendance" && user.role === "Faculty") {
    const allowed = db.faculty_subjects.some(
      (fs) => fs.faculty === user.faculty && fs.subject === Number(payload.subject)
    );
    if (!allowed) throw new Error("You can only mark attendance for assigned subjects.");
  }

  if (resource === "payments") {
    const amt = Number(payload.amount_paid);
    if (amt <= 0) throw new Error("Amount paid must be greater than 0.");
    const fs = db.fee_structures.find((f) => f.fee_structure_id === Number(payload.fee_structure));
    if (fs) {
      const paid = db.payments
        .filter((p) => p.student === Number(payload.student) && p.fee_structure === fs.fee_structure_id)
        .reduce((acc, p) => acc + Number(p.amount_paid), 0);
      if (paid + amt > Number(fs.total_fee)) {
        throw new Error(`Payment exceeds remaining balance (${Math.max(0, Number(fs.total_fee) - paid)}).`);
      }
    }
    if (!payload.payment_date) payload.payment_date = new Date().toISOString().slice(0, 10);
    if (!payload.payment_status) payload.payment_status = "Paid";
  }

  if (resource === "book-issues") {
    const book = db.library_books.find((b) => b.book_id === Number(payload.book));
    if (!book) throw new Error("Book not found.");
    if (book.available_copies <= 0) throw new Error("No available copies left for this book.");
    if (String(payload.due_date) < String(payload.issue_date)) {
      throw new Error("Due date cannot be earlier than issue date.");
    }
    book.available_copies -= 1;
  }

  if (resource === "timetable" && String(payload.end_time) <= String(payload.start_time)) {
    throw new Error("End time must be after start time.");
  }

  const created = { ...payload, [meta.pk]: nextId(list, meta.pk) };
  list.push(created);
  saveDemoDb(db);
  return enrichRecord(db, resource, created) as T;
}

export function demoUpdate<T>(resource: string, user: UserAccount, id: number, payload: Record<string, unknown>): T {
  const db = loadDemoDb();
  const meta = RESOURCE_META[resource];
  if (!meta) throw new Error(`Unknown resource: ${resource}`);
  if (user.role === "Student") throw new Error("Students cannot modify records.");
  if (user.role === "Faculty" && !["attendance", "marks"].includes(resource)) {
    throw new Error("Faculty can only modify attendance and marks.");
  }

  const list = db[meta.key] as unknown as Record<string, unknown>[];
  const idx = list.findIndex((r) => Number(r[meta.pk]) === id);
  if (idx === -1) throw new Error("Record not found.");

  const merged = { ...list[idx], ...payload };
  if (resource === "marks") {
    const exam = db.examinations.find((e) => e.examination_id === Number(merged.examination));
    if (exam) {
      const obtained = Number(merged.marks_obtained);
      const total = Number(exam.total_marks);
      if (obtained < 0 || obtained > total) {
        throw new Error(`Marks obtained (${obtained}) must be between 0 and ${total}.`);
      }
      merged.grade = payload.grade ? String(payload.grade) : computeDemoGrade(obtained, total);
    }
  }
  list[idx] = merged;
  saveDemoDb(db);
  return enrichRecord(db, resource, merged) as T;
}

export function demoDelete(resource: string, user: UserAccount, id: number) {
  const db = loadDemoDb();
  const meta = RESOURCE_META[resource];
  if (!meta) throw new Error(`Unknown resource: ${resource}`);
  if (user.role !== "Admin") throw new Error("Only administrators can delete records.");

  const list = db[meta.key] as unknown as Record<string, unknown>[];
  const idx = list.findIndex((r) => Number(r[meta.pk]) === id);
  if (idx === -1) throw new Error("Record not found.");
  list.splice(idx, 1);
  saveDemoDb(db);
}

export function demoBulkAttendance(
  user: UserAccount,
  subjectId: number,
  attendanceDate: string,
  records: { student_id: number; status: "Present" | "Absent" | "Late" }[]
) {
  if (!["Admin", "Faculty"].includes(user.role)) throw new Error("Permission denied.");
  const db = loadDemoDb();
  if (user.role === "Faculty") {
    const allowed = db.faculty_subjects.some(
      (fs) => fs.faculty === user.faculty && fs.subject === subjectId
    );
    if (!allowed) throw new Error("You can only mark attendance for assigned subjects.");
  }
  for (const item of records) {
    const existing = db.attendance.find(
      (a) => a.student === item.student_id && a.subject === subjectId && a.attendance_date === attendanceDate
    );
    if (existing) {
      existing.status = item.status;
      existing.faculty = user.faculty ?? existing.faculty;
    } else {
      db.attendance.push({
        attendance_id: nextId(db.attendance as unknown as Record<string, unknown>[], "attendance_id"),
        student: item.student_id,
        subject: subjectId,
        faculty: user.faculty ?? 1,
        attendance_date: attendanceDate,
        status: item.status,
      });
    }
  }
  saveDemoDb(db);
  return { saved_count: records.length };
}

export function demoAttendanceReport(user: UserAccount): AttendanceReportRow[] {
  const db = loadDemoDb();
  const res = demoList<AttendanceRecord>("attendance", user, { page_size: 1000 });
  const grouped = new Map<string, AttendanceReportRow>();
  for (const rec of res.results) {
    const key = `${rec.student}-${rec.subject}`;
    if (!grouped.has(key)) {
      grouped.set(key, {
        student_id: Number(rec.student),
        roll_number: rec.roll_number || "",
        student_name: rec.student_name || "",
        subject_id: Number(rec.subject),
        subject_name: rec.subject_name || "",
        subject_code: rec.subject_code || "",
        present: 0,
        absent: 0,
        late: 0,
        total: 0,
        percentage: 0,
      });
    }
    const row = grouped.get(key)!;
    row.total += 1;
    if (rec.status === "Present") row.present += 1;
    if (rec.status === "Absent") row.absent += 1;
    if (rec.status === "Late") row.late += 1;
    row.percentage = row.total ? Number((((row.present + row.late) / row.total) * 100).toFixed(2)) : 0;
  }
  return Array.from(grouped.values());
}

export function demoReturnBook(user: UserAccount, issueId: number, returnDate?: string): BookIssue {
  if (user.role !== "Admin") throw new Error("Only administrators can record book returns.");
  const db = loadDemoDb();
  const issue = db.book_issues.find((i) => i.issue_id === issueId);
  if (!issue) throw new Error("Book issue record not found.");
  if (issue.return_date) throw new Error("This book has already been returned.");
  const dateToSet = returnDate || new Date().toISOString().slice(0, 10);
  if (dateToSet < issue.issue_date) throw new Error("Return date cannot be earlier than issue date.");
  issue.return_date = dateToSet;
  const book = db.library_books.find((b) => b.book_id === issue.book);
  if (book && book.available_copies < book.total_copies) {
    book.available_copies += 1;
  }
  saveDemoDb(db);
  return enrichRecord(db, "book-issues", issue as unknown as Record<string, unknown>) as unknown as BookIssue;
}

export function demoDashboardSummary(user: UserAccount) {
  const db = loadDemoDb();
  const announcements = db.announcements.slice(0, 5);
  const events = db.events.slice(0, 5);

  if (user.role === "Admin") {
    const feeRows = demoComputeFeeSummary(db, user);
    const totalCollected = db.payments.reduce((acc, p) => acc + Number(p.amount_paid), 0);
    const totalPending = feeRows.reduce((acc, r) => acc + r.pending_balance, 0);

    const deptDist = db.departments.map((d) => ({
      department_id: d.department_id,
      department_name: d.department_name,
      department_code: d.department_code,
      students_count: db.students.filter((s) => s.department === d.department_id).length,
    }));

    const enrollmentStats = db.courses.map((c) => ({
      course__course_name: c.course_name,
      course__course_code: c.course_code,
      total: db.enrollments.filter((e) => e.course === c.course_id).length,
    }));

    const attStats = {
      Present: db.attendance.filter((a) => a.status === "Present").length,
      Absent: db.attendance.filter((a) => a.status === "Absent").length,
      Late: db.attendance.filter((a) => a.status === "Late").length,
    };

    const examPerfMap = new Map<string, number[]>();
    for (const m of db.marks) {
      const ex = db.examinations.find((e) => e.examination_id === m.examination);
      if (ex && Number(ex.total_marks) > 0) {
        const pct = (Number(m.marks_obtained) / Number(ex.total_marks)) * 100;
        const arr = examPerfMap.get(ex.examination_name) || [];
        arr.push(pct);
        examPerfMap.set(ex.examination_name, arr);
      }
    }
    const examPerformance = Array.from(examPerfMap.entries()).map(([name, vals]) => ({
      examination_name: name,
      average_percentage: Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)),
      submissions: vals.length,
    }));

    const courseFeeOverview = db.courses.map((c) => {
      const rows = feeRows.filter((r) => r.course_name === c.course_name);
      return {
        course_name: c.course_name,
        course_code: c.course_code,
        collected: rows.reduce((a, r) => a + r.total_paid, 0),
        pending: rows.reduce((a, r) => a + r.pending_balance, 0),
      };
    });

    return {
      role: "Admin",
      stats: {
        total_students: db.students.length,
        total_faculty: db.faculty.length,
        total_departments: db.departments.length,
        total_courses: db.courses.length,
        total_subjects: db.subjects.length,
        total_enrollments: db.enrollments.length,
        total_fee_collection: totalCollected,
        pending_fee_amount: totalPending,
      },
      charts: {
        department_distribution: deptDist,
        enrollment_statistics: enrollmentStats,
        attendance_statistics: attStats,
        examination_performance: examPerformance,
        fee_collection_overview: courseFeeOverview,
      },
      recent_students: db.students.slice(-5).reverse().map((s) => enrichRecord(db, "students", s as unknown as Record<string, unknown>)),
      upcoming_examinations: db.examinations.slice(0, 5).map((e) => enrichRecord(db, "examinations", e as unknown as Record<string, unknown>)),
      latest_announcements: announcements,
      upcoming_events: events,
      recent_payments: db.payments.slice(-5).reverse().map((p) => enrichRecord(db, "payments", p as unknown as Record<string, unknown>)),
    };
  }

  if (user.role === "Faculty") {
    const assigned = db.faculty_subjects.filter((fs) => fs.faculty === user.faculty);
    const subIds = new Set(assigned.map((a) => a.subject));
    const courseIds = new Set(db.subjects.filter((s) => subIds.has(s.subject_id)).map((s) => s.course));
    const slots = db.timetable
      .filter((t) => assigned.some((a) => a.faculty_subject_id === t.faculty_subject))
      .map((t) => enrichRecord(db, "timetable", t as unknown as Record<string, unknown>));
    const facAtt = db.attendance.filter((a) => subIds.has(Number(a.subject)));
    return {
      role: "Faculty",
      faculty_profile: enrichRecord(db, "faculty", (db.faculty.find((f) => f.faculty_id === user.faculty) || {}) as Record<string, unknown>),
      stats: {
        assigned_subjects: assigned.length,
        assigned_students: db.students.filter((s) => courseIds.has(s.course)).length,
        timetable_classes: slots.length,
        upcoming_exams: db.examinations.filter((e) => subIds.has(Number(e.subject))).length,
      },
      assigned_subjects: assigned.map((a) => enrichRecord(db, "faculty-subjects", a as unknown as Record<string, unknown>)),
      timetable: slots,
      upcoming_examinations: db.examinations.filter((e) => subIds.has(Number(e.subject))).map((e) => enrichRecord(db, "examinations", e as unknown as Record<string, unknown>)),
      attendance_statistics: {
        Present: facAtt.filter((a) => a.status === "Present").length,
        Absent: facAtt.filter((a) => a.status === "Absent").length,
        Late: facAtt.filter((a) => a.status === "Late").length,
      },
      latest_announcements: announcements,
      upcoming_events: events,
    };
  }

  const stu = db.students.find((s) => s.student_id === user.student);
  const att = db.attendance.filter((a) => a.student === user.student);
  const attPresent = att.filter((a) => a.status === "Present" || a.status === "Late").length;
  const feeInfo = demoComputeFeeSummary(db, user)[0] || { total_fee: 0, total_paid: 0, pending_balance: 0 };
  const stuMarks = db.marks
    .filter((m) => m.student === user.student)
    .map((m) => enrichRecord(db, "marks", m as unknown as Record<string, unknown>));
  const stuTimetable = db.timetable
    .map((t) => enrichRecord(db, "timetable", t as unknown as Record<string, unknown>))
    .filter((t) => Number(t.course_id) === stu?.course);

  return {
    role: "Student",
    student_profile: stu ? enrichRecord(db, "students", stu as unknown as Record<string, unknown>) : null,
    stats: {
      attendance_percentage: att.length ? Number(((attPresent / att.length) * 100).toFixed(1)) : 0,
      attendance_total: att.length,
      exams_taken: stuMarks.length,
      pending_fee: feeInfo.pending_balance,
      issued_books: db.book_issues.filter((b) => b.student === user.student && !b.return_date).length,
    },
    enrollments: db.enrollments.filter((e) => e.student === user.student).map((e) => enrichRecord(db, "enrollments", e as unknown as Record<string, unknown>)),
    recent_marks: stuMarks,
    fee_summary: feeInfo,
    issued_books: db.book_issues.filter((b) => b.student === user.student).map((b) => enrichRecord(db, "book-issues", b as unknown as Record<string, unknown>)),
    timetable: stuTimetable,
    upcoming_examinations: db.examinations
      .map((e) => enrichRecord(db, "examinations", e as unknown as Record<string, unknown>))
      .filter((e) => {
        const sub = db.subjects.find((s) => s.subject_id === Number(e.subject));
        return sub?.course === stu?.course;
      }),
    latest_announcements: announcements,
    upcoming_events: events,
  };
}
