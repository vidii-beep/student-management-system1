export type UserRole = "Admin" | "Faculty" | "Student";

export interface Department {
  department_id: number;
  department_name: string;
  department_code: string | null;
  description: string | null;
  student_count?: number;
  faculty_count?: number;
  course_count?: number;
}

export interface AcademicYear {
  academic_year_id: number;
  year_name: string;
  start_date: string;
  end_date: string;
}

export interface Semester {
  semester_id: number;
  semester_number: number;
  academic_year: number | null;
  year_name?: string;
}

export interface Course {
  course_id: number;
  course_name: string;
  course_code: string | null;
  department: number | null;
  department_name?: string;
  department_code?: string;
  duration_years: number;
}

export interface Student {
  student_id: number;
  roll_number: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  email: string | null;
  phone: string | null;
  date_of_birth: string | null;
  gender: string | null;
  address: string | null;
  department: number | null;
  department_name?: string;
  department_code?: string;
  course: number | null;
  course_name?: string;
  course_code?: string;
  admission_date: string | null;
  admission_year: number | null;
  created_at?: string;
}

export interface FacultyAssignedSubjectSummary {
  faculty_subject_id: number;
  subject_id: number;
  subject_name: string | null;
  subject_code: string | null;
  semester_number: number | null;
  year_name: string | null;
}

export interface Faculty {
  faculty_id: number;
  faculty_name: string;
  email: string | null;
  phone: string | null;
  designation: string | null;
  department: number | null;
  department_name?: string;
  department_code?: string;
  joining_date: string | null;
  assigned_subjects_summary?: FacultyAssignedSubjectSummary[];
}

export interface Subject {
  subject_id: number;
  subject_name: string;
  subject_code: string | null;
  course: number | null;
  course_name?: string;
  course_code?: string;
  semester: number | null;
  semester_number?: number;
  credits: number;
}

export interface Enrollment {
  enrollment_id: number;
  student: number | null;
  student_name?: string;
  roll_number?: string;
  course: number | null;
  course_name?: string;
  academic_year: number | null;
  year_name?: string;
  semester: number | null;
  semester_number?: number;
  enrollment_date: string;
  status: string;
}

export interface FacultySubject {
  faculty_subject_id: number;
  faculty: number | null;
  faculty_name?: string;
  subject: number | null;
  subject_name?: string;
  subject_code?: string;
  academic_year: number | null;
  year_name?: string;
  semester: number | null;
  semester_number?: number;
}

export interface TimetableSlot {
  timetable_id: number;
  faculty_subject: number | null;
  faculty_id?: number;
  faculty_name?: string;
  subject_id?: number;
  subject_name?: string;
  subject_code?: string;
  course_id?: number;
  course_name?: string;
  semester_number?: number;
  day_of_week: string;
  start_time: string;
  end_time: string;
  classroom: string | null;
}

export interface AttendanceRecord {
  attendance_id: number;
  student: number | null;
  student_name?: string;
  roll_number?: string;
  subject: number | null;
  subject_name?: string;
  subject_code?: string;
  faculty: number | null;
  faculty_name?: string;
  course_id?: number;
  department_id?: number;
  attendance_date: string;
  status: "Present" | "Absent" | "Late";
}

export interface AttendanceReportRow {
  student_id: number;
  roll_number: string;
  student_name: string;
  subject_id: number;
  subject_name: string;
  subject_code: string;
  present: number;
  absent: number;
  late: number;
  total: number;
  percentage: number;
}

export interface Examination {
  examination_id: number;
  examination_name: string;
  subject: number | null;
  subject_name?: string;
  subject_code?: string;
  course_name?: string;
  semester: number | null;
  semester_number?: number;
  examination_date: string | null;
  total_marks: number | string;
}

export interface MarksRecord {
  marks_id: number;
  student: number | null;
  student_name?: string;
  roll_number?: string;
  examination: number | null;
  examination_name?: string;
  subject_id?: number;
  subject_name?: string;
  subject_code?: string;
  total_marks?: number | string;
  marks_obtained: number | string;
  percentage?: number;
  grade: string | null;
}

export interface FeeStructure {
  fee_structure_id: number;
  course: number | null;
  course_name?: string;
  course_code?: string;
  academic_year: number | null;
  year_name?: string;
  semester: number | null;
  semester_number?: number;
  total_fee: number | string;
}

export interface Payment {
  payment_id: number;
  student: number | null;
  student_name?: string;
  roll_number?: string;
  fee_structure: number | null;
  course_name?: string;
  year_name?: string;
  semester_number?: number;
  total_fee?: number | string;
  amount_paid: number | string;
  payment_date: string;
  payment_method: string | null;
  payment_status: string;
}

export interface StudentFeeSummary {
  student_id: number;
  roll_number: string;
  student_name: string;
  department_name: string | null;
  course_name: string | null;
  total_fee: number;
  total_paid: number;
  pending_balance: number;
  status: "Paid" | "Partial" | "Unpaid";
}

export interface UserAccount {
  user_id: number;
  username: string;
  email: string;
  role: UserRole;
  student: number | null;
  student_name?: string;
  faculty: number | null;
  faculty_name?: string;
  student_profile?: Student;
  faculty_profile?: Faculty;
}

export interface Announcement {
  announcement_id: number;
  title: string;
  description: string | null;
  published_date: string;
  expiry_date: string | null;
}

export interface LibraryBook {
  book_id: number;
  book_title: string;
  author: string | null;
  isbn: string | null;
  publisher: string | null;
  total_copies: number;
  available_copies: number;
}

export interface BookIssue {
  issue_id: number;
  book: number | null;
  book_title?: string;
  isbn?: string;
  student: number | null;
  student_name?: string;
  roll_number?: string;
  issue_date: string;
  due_date: string;
  return_date: string | null;
}

export interface CampusEvent {
  event_id: number;
  event_name: string;
  description: string | null;
  event_date: string;
  venue: string | null;
}

export interface GradingTier {
  grade: string;
  min_percentage: number;
  label: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
