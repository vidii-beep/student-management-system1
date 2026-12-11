import {
  AcademicYear,
  Announcement,
  AttendanceRecord,
  BookIssue,
  CampusEvent,
  Course,
  Department,
  Enrollment,
  Examination,
  Faculty,
  FacultySubject,
  FeeStructure,
  GradingTier,
  LibraryBook,
  MarksRecord,
  Payment,
  Semester,
  Student,
  Subject,
  TimetableSlot,
  UserAccount,
} from "../types/models";

export const GRADING_SCALE: GradingTier[] = [
  { grade: "A+", min_percentage: 90, label: "Outstanding" },
  { grade: "A", min_percentage: 80, label: "Excellent" },
  { grade: "B+", min_percentage: 70, label: "Very Good" },
  { grade: "B", min_percentage: 60, label: "Good" },
  { grade: "C", min_percentage: 50, label: "Average" },
  { grade: "D", min_percentage: 40, label: "Pass" },
  { grade: "F", min_percentage: 0, label: "Fail" },
];

export interface DemoDatabaseState {
  departments: Department[];
  academic_years: AcademicYear[];
  semesters: Semester[];
  courses: Course[];
  students: Student[];
  faculty: Faculty[];
  subjects: Subject[];
  enrollments: Enrollment[];
  faculty_subjects: FacultySubject[];
  timetable: TimetableSlot[];
  attendance: AttendanceRecord[];
  examinations: Examination[];
  marks: MarksRecord[];
  fee_structures: FeeStructure[];
  payments: Payment[];
  users: UserAccount[];
  announcements: Announcement[];
  library_books: LibraryBook[];
  book_issues: BookIssue[];
  events: CampusEvent[];
}

/**
 * Exact sample dataset mirrored from `student management.sql`.
 */
export const INITIAL_DEMO_DB: DemoDatabaseState = {
  departments: [
    { department_id: 1, department_name: "Computer Engineering", department_code: "COMP", description: "Computer Engineering Department" },
    { department_id: 2, department_name: "Information Technology", department_code: "IT", description: "Information Technology Department" },
    { department_id: 3, department_name: "Electronics and Telecommunication", department_code: "EXTC", description: "Electronics Department" },
    { department_id: 4, department_name: "Mechanical Engineering", department_code: "MECH", description: "Mechanical Department" },
    { department_id: 5, department_name: "Civil Engineering", department_code: "CIVIL", description: "Civil Engineering Department" },
  ],
  academic_years: [
    { academic_year_id: 1, year_name: "2025-26", start_date: "2025-06-01", end_date: "2026-05-31" },
    { academic_year_id: 2, year_name: "2026-27", start_date: "2026-06-01", end_date: "2027-05-31" },
  ],
  semesters: [
    { semester_id: 1, semester_number: 1, academic_year: 2 },
    { semester_id: 2, semester_number: 2, academic_year: 2 },
    { semester_id: 3, semester_number: 3, academic_year: 2 },
    { semester_id: 4, semester_number: 4, academic_year: 2 },
    { semester_id: 5, semester_number: 5, academic_year: 2 },
    { semester_id: 6, semester_number: 6, academic_year: 2 },
    { semester_id: 7, semester_number: 7, academic_year: 2 },
    { semester_id: 8, semester_number: 8, academic_year: 2 },
  ],
  courses: [
    { course_id: 1, course_name: "B.Tech Computer Engineering", course_code: "BTCE", department: 1, duration_years: 4 },
    { course_id: 2, course_name: "B.Tech Information Technology", course_code: "BTIT", department: 2, duration_years: 4 },
    { course_id: 3, course_name: "B.Tech Electronics", course_code: "BTEC", department: 3, duration_years: 4 },
    { course_id: 4, course_name: "B.Tech Mechanical", course_code: "BTME", department: 4, duration_years: 4 },
    { course_id: 5, course_name: "B.Tech Civil", course_code: "BTCEV", department: 5, duration_years: 4 },
  ],
  students: [
    { student_id: 1, roll_number: "STU001", first_name: "Rahul", last_name: "Sharma", email: "rahul@example.com", phone: "9876500001", date_of_birth: "2006-01-15", gender: "Male", address: "Mumbai", department: 1, course: 1, admission_date: "2025-07-01", admission_year: 2025 },
    { student_id: 2, roll_number: "STU002", first_name: "Priya", last_name: "Patil", email: "priya@example.com", phone: "9876500002", date_of_birth: "2006-03-20", gender: "Female", address: "Pune", department: 2, course: 2, admission_date: "2025-07-01", admission_year: 2025 },
    { student_id: 3, roll_number: "STU003", first_name: "Aman", last_name: "Verma", email: "aman@example.com", phone: "9876500003", date_of_birth: "2005-08-12", gender: "Male", address: "Thane", department: 1, course: 1, admission_date: "2025-07-01", admission_year: 2025 },
    { student_id: 4, roll_number: "STU004", first_name: "Sneha", last_name: "Desai", email: "sneha@example.com", phone: "9876500004", date_of_birth: "2006-05-10", gender: "Female", address: "Nashik", department: 3, course: 3, admission_date: "2025-07-01", admission_year: 2025 },
    { student_id: 5, roll_number: "STU005", first_name: "Rohan", last_name: "Kumar", email: "rohan@example.com", phone: "9876500005", date_of_birth: "2005-11-25", gender: "Male", address: "Mumbai", department: 4, course: 4, admission_date: "2025-07-01", admission_year: 2025 },
    { student_id: 6, roll_number: "STU006", first_name: "Anjali", last_name: "Shah", email: "anjali@example.com", phone: "9876500006", date_of_birth: "2006-07-18", gender: "Female", address: "Pune", department: 5, course: 5, admission_date: "2025-07-01", admission_year: 2025 },
  ],
  faculty: [
    { faculty_id: 1, faculty_name: "Dr. Amit Joshi", email: "amit@example.com", phone: "9811100001", designation: "Professor", department: 1, joining_date: "2020-06-01" },
    { faculty_id: 2, faculty_name: "Prof. Neha Kulkarni", email: "neha@example.com", phone: "9811100002", designation: "Assistant Professor", department: 2, joining_date: "2021-07-01" },
    { faculty_id: 3, faculty_name: "Dr. Raj Mehta", email: "raj@example.com", phone: "9811100003", designation: "Associate Professor", department: 3, joining_date: "2019-08-01" },
    { faculty_id: 4, faculty_name: "Prof. Snehal Rao", email: "snehal@example.com", phone: "9811100004", designation: "Assistant Professor", department: 4, joining_date: "2022-01-10" },
    { faculty_id: 5, faculty_name: "Dr. Karan Shah", email: "karan@example.com", phone: "9811100005", designation: "Professor", department: 5, joining_date: "2018-06-01" },
  ],
  subjects: [
    { subject_id: 1, subject_name: "Database Management Systems", subject_code: "DBMS", course: 1, semester: 5, credits: 4 },
    { subject_id: 2, subject_name: "Computer Networks", subject_code: "CN", course: 1, semester: 5, credits: 4 },
    { subject_id: 3, subject_name: "Operating Systems", subject_code: "OS", course: 1, semester: 5, credits: 3 },
    { subject_id: 4, subject_name: "Web Development", subject_code: "WD", course: 2, semester: 5, credits: 4 },
    { subject_id: 5, subject_name: "Digital Electronics", subject_code: "DE", course: 3, semester: 5, credits: 3 },
    { subject_id: 6, subject_name: "Thermodynamics", subject_code: "THERMO", course: 4, semester: 5, credits: 4 },
    { subject_id: 7, subject_name: "Structural Engineering", subject_code: "SE", course: 5, semester: 5, credits: 4 },
  ],
  enrollments: [
    { enrollment_id: 1, student: 1, course: 1, academic_year: 2, semester: 5, enrollment_date: "2026-07-01", status: "Active" },
    { enrollment_id: 2, student: 2, course: 2, academic_year: 2, semester: 5, enrollment_date: "2026-07-01", status: "Active" },
    { enrollment_id: 3, student: 3, course: 1, academic_year: 2, semester: 5, enrollment_date: "2026-07-01", status: "Active" },
    { enrollment_id: 4, student: 4, course: 3, academic_year: 2, semester: 5, enrollment_date: "2026-07-01", status: "Active" },
    { enrollment_id: 5, student: 5, course: 4, academic_year: 2, semester: 5, enrollment_date: "2026-07-01", status: "Active" },
    { enrollment_id: 6, student: 6, course: 5, academic_year: 2, semester: 5, enrollment_date: "2026-07-01", status: "Active" },
  ],
  faculty_subjects: [
    { faculty_subject_id: 1, faculty: 1, subject: 1, academic_year: 2, semester: 5 },
    { faculty_subject_id: 2, faculty: 1, subject: 2, academic_year: 2, semester: 5 },
    { faculty_subject_id: 3, faculty: 2, subject: 4, academic_year: 2, semester: 5 },
    { faculty_subject_id: 4, faculty: 3, subject: 5, academic_year: 2, semester: 5 },
    { faculty_subject_id: 5, faculty: 4, subject: 6, academic_year: 2, semester: 5 },
    { faculty_subject_id: 6, faculty: 5, subject: 7, academic_year: 2, semester: 5 },
  ],
  timetable: [
    { timetable_id: 1, faculty_subject: 1, day_of_week: "Monday", start_time: "09:00:00", end_time: "10:00:00", classroom: "Room 101" },
    { timetable_id: 2, faculty_subject: 2, day_of_week: "Tuesday", start_time: "10:00:00", end_time: "11:00:00", classroom: "Room 102" },
    { timetable_id: 3, faculty_subject: 3, day_of_week: "Wednesday", start_time: "11:00:00", end_time: "12:00:00", classroom: "Room 201" },
    { timetable_id: 4, faculty_subject: 4, day_of_week: "Thursday", start_time: "09:00:00", end_time: "10:00:00", classroom: "Room 301" },
    { timetable_id: 5, faculty_subject: 5, day_of_week: "Friday", start_time: "10:00:00", end_time: "11:00:00", classroom: "Room 401" },
  ],
  attendance: [
    { attendance_id: 1, student: 1, subject: 1, faculty: 1, attendance_date: "2026-12-01", status: "Present" },
    { attendance_id: 2, student: 1, subject: 2, faculty: 1, attendance_date: "2026-12-02", status: "Present" },
    { attendance_id: 3, student: 2, subject: 4, faculty: 2, attendance_date: "2026-12-01", status: "Absent" },
    { attendance_id: 4, student: 3, subject: 1, faculty: 1, attendance_date: "2026-12-01", status: "Present" },
    { attendance_id: 5, student: 4, subject: 5, faculty: 3, attendance_date: "2026-12-01", status: "Late" },
    { attendance_id: 6, student: 5, subject: 6, faculty: 4, attendance_date: "2026-12-01", status: "Present" },
    { attendance_id: 7, student: 6, subject: 7, faculty: 5, attendance_date: "2026-12-01", status: "Present" },
  ],
  examinations: [
    { examination_id: 1, examination_name: "Internal Test 1 - DBMS", subject: 1, semester: 5, examination_date: "2026-12-10", total_marks: 30 },
    { examination_id: 2, examination_name: "Internal Test 1 - CN", subject: 2, semester: 5, examination_date: "2026-12-11", total_marks: 30 },
    { examination_id: 3, examination_name: "Internal Test 1 - OS", subject: 3, semester: 5, examination_date: "2026-12-12", total_marks: 30 },
    { examination_id: 4, examination_name: "Internal Test 1 - Web", subject: 4, semester: 5, examination_date: "2026-12-13", total_marks: 30 },
  ],
  marks: [
    { marks_id: 1, student: 1, examination: 1, marks_obtained: 26, grade: "A" },
    { marks_id: 2, student: 3, examination: 1, marks_obtained: 24, grade: "A" },
    { marks_id: 3, student: 1, examination: 2, marks_obtained: 25, grade: "A" },
    { marks_id: 4, student: 2, examination: 4, marks_obtained: 27, grade: "A" },
    { marks_id: 5, student: 3, examination: 2, marks_obtained: 22, grade: "B" },
  ],
  fee_structures: [
    { fee_structure_id: 1, course: 1, academic_year: 2, semester: 5, total_fee: 85000 },
    { fee_structure_id: 2, course: 2, academic_year: 2, semester: 5, total_fee: 82000 },
    { fee_structure_id: 3, course: 3, academic_year: 2, semester: 5, total_fee: 80000 },
    { fee_structure_id: 4, course: 4, academic_year: 2, semester: 5, total_fee: 78000 },
    { fee_structure_id: 5, course: 5, academic_year: 2, semester: 5, total_fee: 75000 },
  ],
  payments: [
    { payment_id: 1, student: 1, fee_structure: 1, amount_paid: 45000, payment_date: "2026-07-10", payment_method: "UPI", payment_status: "Paid" },
    { payment_id: 2, student: 2, fee_structure: 2, amount_paid: 40000, payment_date: "2026-07-11", payment_method: "Online", payment_status: "Paid" },
    { payment_id: 3, student: 3, fee_structure: 1, amount_paid: 85000, payment_date: "2026-07-12", payment_method: "Bank Transfer", payment_status: "Paid" },
    { payment_id: 4, student: 4, fee_structure: 3, amount_paid: 30000, payment_date: "2026-07-13", payment_method: "UPI", payment_status: "Paid" },
    { payment_id: 5, student: 5, fee_structure: 4, amount_paid: 50000, payment_date: "2026-07-14", payment_method: "Cash", payment_status: "Paid" },
  ],
  users: [
    { user_id: 1, username: "admin", email: "admin@example.com", role: "Admin", student: null, faculty: null },
    { user_id: 2, username: "amit.joshi", email: "amit@example.com", role: "Faculty", student: null, faculty: 1 },
    { user_id: 3, username: "rahul.sharma", email: "rahul@example.com", role: "Student", student: 1, faculty: null },
  ],
  announcements: [
    { announcement_id: 1, title: "Welcome Back", description: "Welcome students to the new academic year.", published_date: "2026-06-01", expiry_date: "2027-05-31" },
    { announcement_id: 2, title: "Examination Notice", description: "Internal examinations schedule is available.", published_date: "2026-12-01", expiry_date: "2026-12-31" },
    { announcement_id: 3, title: "Holiday Notice", description: "College holiday announcement.", published_date: "2026-12-05", expiry_date: "2026-12-20" },
  ],
  library_books: [
    { book_id: 1, book_title: "Database System Concepts", author: "Abraham Silberschatz", isbn: "9780073523323", publisher: "McGraw Hill", total_copies: 10, available_copies: 9 },
    { book_id: 2, book_title: "Computer Networks", author: "Andrew Tanenbaum", isbn: "9780132126953", publisher: "Pearson", total_copies: 8, available_copies: 8 },
    { book_id: 3, book_title: "Operating System Concepts", author: "Silberschatz", isbn: "9781119800361", publisher: "Wiley", total_copies: 5, available_copies: 5 },
    { book_id: 4, book_title: "Python Programming", author: "Mark Lutz", isbn: "9781449355739", publisher: "O Reilly", total_copies: 6, available_copies: 6 },
  ],
  book_issues: [
    { issue_id: 1, book: 1, student: 1, issue_date: "2026-12-01", due_date: "2026-12-15", return_date: null },
    { issue_id: 2, book: 2, student: 2, issue_date: "2026-12-02", due_date: "2026-12-16", return_date: null },
    { issue_id: 3, book: 3, student: 3, issue_date: "2026-11-01", due_date: "2026-11-15", return_date: "2026-11-12" },
  ],
  events: [
    { event_id: 1, event_name: "Technical Fest", description: "Annual technical festival.", event_date: "2027-01-15", venue: "College Auditorium" },
    { event_id: 2, event_name: "Sports Day", description: "Annual college sports event.", event_date: "2027-02-10", venue: "College Ground" },
    { event_id: 3, event_name: "Cultural Fest", description: "Annual cultural celebration.", event_date: "2027-03-05", venue: "Main Campus" },
  ],
};
