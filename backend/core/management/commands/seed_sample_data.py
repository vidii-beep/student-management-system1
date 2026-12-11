import datetime
from decimal import Decimal
from django.contrib.auth.hashers import make_password
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import connection, transaction

from core.models import (
    AcademicYear,
    Announcement,
    Attendance,
    BookIssue,
    Course,
    Department,
    Enrollment,
    Event,
    Examination,
    Faculty,
    FacultySubject,
    FeeStructure,
    LibraryBook,
    Marks,
    Payment,
    Semester,
    Student,
    Subject,
    Timetable,
    User,
)


class Command(BaseCommand):
    help = "Seed exact sample records from student management.sql and create usable hashed login accounts."

    def add_arguments(self, parser):
        parser.add_argument(
            "--with-demo-accounts",
            action="store_true",
            help="Create usable Admin, Faculty, and Student login accounts with hashed passwords.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        departments = [
            (1, "Computer Engineering", "COMP", "Computer Engineering Department"),
            (2, "Information Technology", "IT", "Information Technology Department"),
            (3, "Electronics and Telecommunication", "EXTC", "Electronics Department"),
            (4, "Mechanical Engineering", "MECH", "Mechanical Department"),
            (5, "Civil Engineering", "CIVIL", "Civil Engineering Department"),
        ]
        for pk, name, code, desc in departments:
            Department.objects.update_or_create(
                department_id=pk,
                defaults={"department_name": name, "department_code": code, "description": desc},
            )

        years = [
            (1, "2025-26", datetime.date(2025, 6, 1), datetime.date(2026, 5, 31)),
            (2, "2026-27", datetime.date(2026, 6, 1), datetime.date(2027, 5, 31)),
        ]
        for pk, name, start, end in years:
            AcademicYear.objects.update_or_create(
                academic_year_id=pk,
                defaults={"year_name": name, "start_date": start, "end_date": end},
            )

        for sem_num in range(1, 9):
            Semester.objects.update_or_create(
                semester_id=sem_num,
                defaults={"semester_number": sem_num, "academic_year_id": 2},
            )

        courses = [
            (1, "B.Tech Computer Engineering", "BTCE", 1, 4),
            (2, "B.Tech Information Technology", "BTIT", 2, 4),
            (3, "B.Tech Electronics", "BTEC", 3, 4),
            (4, "B.Tech Mechanical", "BTME", 4, 4),
            (5, "B.Tech Civil", "BTCEV", 5, 4),
        ]
        for pk, name, code, dept_id, dur in courses:
            Course.objects.update_or_create(
                course_id=pk,
                defaults={
                    "course_name": name,
                    "course_code": code,
                    "department_id": dept_id,
                    "duration_years": dur,
                },
            )

        students = [
            (1, "STU001", "Rahul", "Sharma", "rahul@example.com", "9876500001", "2006-01-15", "Male", "Mumbai", 1, 1, "2025-07-01", 2025),
            (2, "STU002", "Priya", "Patil", "priya@example.com", "9876500002", "2006-03-20", "Female", "Pune", 2, 2, "2025-07-01", 2025),
            (3, "STU003", "Aman", "Verma", "aman@example.com", "9876500003", "2005-08-12", "Male", "Thane", 1, 1, "2025-07-01", 2025),
            (4, "STU004", "Sneha", "Desai", "sneha@example.com", "9876500004", "2006-05-10", "Female", "Nashik", 3, 3, "2025-07-01", 2025),
            (5, "STU005", "Rohan", "Kumar", "rohan@example.com", "9876500005", "2005-11-25", "Male", "Mumbai", 4, 4, "2025-07-01", 2025),
            (6, "STU006", "Anjali", "Shah", "anjali@example.com", "9876500006", "2006-07-18", "Female", "Pune", 5, 5, "2025-07-01", 2025),
        ]
        for pk, roll, fn, ln, email, phone, dob, gender, addr, dept_id, course_id, adm_date, adm_yr in students:
            Student.objects.update_or_create(
                student_id=pk,
                defaults={
                    "roll_number": roll,
                    "first_name": fn,
                    "last_name": ln,
                    "email": email,
                    "phone": phone,
                    "date_of_birth": datetime.date.fromisoformat(dob),
                    "gender": gender,
                    "address": addr,
                    "department_id": dept_id,
                    "course_id": course_id,
                    "admission_date": datetime.date.fromisoformat(adm_date),
                    "admission_year": adm_yr,
                },
            )

        faculty_rows = [
            (1, "Dr. Amit Joshi", "amit@example.com", "9811100001", "Professor", 1, "2020-06-01"),
            (2, "Prof. Neha Kulkarni", "neha@example.com", "9811100002", "Assistant Professor", 2, "2021-07-01"),
            (3, "Dr. Raj Mehta", "raj@example.com", "9811100003", "Associate Professor", 3, "2019-08-01"),
            (4, "Prof. Snehal Rao", "snehal@example.com", "9811100004", "Assistant Professor", 4, "2022-01-10"),
            (5, "Dr. Karan Shah", "karan@example.com", "9811100005", "Professor", 5, "2018-06-01"),
        ]
        for pk, name, email, phone, desig, dept_id, join_date in faculty_rows:
            Faculty.objects.update_or_create(
                faculty_id=pk,
                defaults={
                    "faculty_name": name,
                    "email": email,
                    "phone": phone,
                    "designation": desig,
                    "department_id": dept_id,
                    "joining_date": datetime.date.fromisoformat(join_date),
                },
            )

        subjects = [
            (1, "Database Management Systems", "DBMS", 1, 5, 4),
            (2, "Computer Networks", "CN", 1, 5, 4),
            (3, "Operating Systems", "OS", 1, 5, 3),
            (4, "Web Development", "WD", 2, 5, 4),
            (5, "Digital Electronics", "DE", 3, 5, 3),
            (6, "Thermodynamics", "THERMO", 4, 5, 4),
            (7, "Structural Engineering", "SE", 5, 5, 4),
        ]
        for pk, name, code, course_id, sem_id, credits in subjects:
            Subject.objects.update_or_create(
                subject_id=pk,
                defaults={
                    "subject_name": name,
                    "subject_code": code,
                    "course_id": course_id,
                    "semester_id": sem_id,
                    "credits": credits,
                },
            )

        enrollments = [
            (1, 1, 1, 2, 5, "Active"),
            (2, 2, 2, 2, 5, "Active"),
            (3, 3, 1, 2, 5, "Active"),
            (4, 4, 3, 2, 5, "Active"),
            (5, 5, 4, 2, 5, "Active"),
            (6, 6, 5, 2, 5, "Active"),
        ]
        for pk, stu_id, course_id, yr_id, sem_id, st in enrollments:
            Enrollment.objects.update_or_create(
                enrollment_id=pk,
                defaults={
                    "student_id": stu_id,
                    "course_id": course_id,
                    "academic_year_id": yr_id,
                    "semester_id": sem_id,
                    "status": st,
                },
            )

        faculty_subjects = [
            (1, 1, 1, 2, 5),
            (2, 1, 2, 2, 5),
            (3, 2, 4, 2, 5),
            (4, 3, 5, 2, 5),
            (5, 4, 6, 2, 5),
            (6, 5, 7, 2, 5),
        ]
        for pk, fac_id, sub_id, yr_id, sem_id in faculty_subjects:
            FacultySubject.objects.update_or_create(
                faculty_subject_id=pk,
                defaults={
                    "faculty_id": fac_id,
                    "subject_id": sub_id,
                    "academic_year_id": yr_id,
                    "semester_id": sem_id,
                },
            )

        timetable_rows = [
            (1, 1, "Monday", "09:00", "10:00", "Room 101"),
            (2, 2, "Tuesday", "10:00", "11:00", "Room 102"),
            (3, 3, "Wednesday", "11:00", "12:00", "Room 201"),
            (4, 4, "Thursday", "09:00", "10:00", "Room 301"),
            (5, 5, "Friday", "10:00", "11:00", "Room 401"),
        ]
        for pk, fs_id, day, st, et, room in timetable_rows:
            Timetable.objects.update_or_create(
                timetable_id=pk,
                defaults={
                    "faculty_subject_id": fs_id,
                    "day_of_week": day,
                    "start_time": datetime.time.fromisoformat(st),
                    "end_time": datetime.time.fromisoformat(et),
                    "classroom": room,
                },
            )

        attendance_rows = [
            (1, 1, 1, 1, "2026-12-01", "Present"),
            (2, 1, 2, 1, "2026-12-02", "Present"),
            (3, 2, 4, 2, "2026-12-01", "Absent"),
            (4, 3, 1, 1, "2026-12-01", "Present"),
            (5, 4, 5, 3, "2026-12-01", "Late"),
            (6, 5, 6, 4, "2026-12-01", "Present"),
            (7, 6, 7, 5, "2026-12-01", "Present"),
        ]
        for pk, stu_id, sub_id, fac_id, dt, st in attendance_rows:
            Attendance.objects.update_or_create(
                attendance_id=pk,
                defaults={
                    "student_id": stu_id,
                    "subject_id": sub_id,
                    "faculty_id": fac_id,
                    "attendance_date": datetime.date.fromisoformat(dt),
                    "status": st,
                },
            )

        exams = [
            (1, "Internal Test 1 - DBMS", 1, 5, "2026-12-10", Decimal("30.00")),
            (2, "Internal Test 1 - CN", 2, 5, "2026-12-11", Decimal("30.00")),
            (3, "Internal Test 1 - OS", 3, 5, "2026-12-12", Decimal("30.00")),
            (4, "Internal Test 1 - Web", 4, 5, "2026-12-13", Decimal("30.00")),
        ]
        for pk, name, sub_id, sem_id, dt, total in exams:
            Examination.objects.update_or_create(
                examination_id=pk,
                defaults={
                    "examination_name": name,
                    "subject_id": sub_id,
                    "semester_id": sem_id,
                    "examination_date": datetime.date.fromisoformat(dt),
                    "total_marks": total,
                },
            )

        marks_rows = [
            (1, 1, 1, Decimal("26.00"), "A"),
            (2, 3, 1, Decimal("24.00"), "A"),
            (3, 1, 2, Decimal("25.00"), "A"),
            (4, 2, 4, Decimal("27.00"), "A"),
            (5, 3, 2, Decimal("22.00"), "B"),
        ]
        for pk, stu_id, ex_id, mo, gr in marks_rows:
            Marks.objects.update_or_create(
                marks_id=pk,
                defaults={
                    "student_id": stu_id,
                    "examination_id": ex_id,
                    "marks_obtained": mo,
                    "grade": gr,
                },
            )

        fee_structures = [
            (1, 1, 2, 5, Decimal("85000.00")),
            (2, 2, 2, 5, Decimal("82000.00")),
            (3, 3, 2, 5, Decimal("80000.00")),
            (4, 4, 2, 5, Decimal("78000.00")),
            (5, 5, 2, 5, Decimal("75000.00")),
        ]
        for pk, course_id, yr_id, sem_id, fee in fee_structures:
            FeeStructure.objects.update_or_create(
                fee_structure_id=pk,
                defaults={
                    "course_id": course_id,
                    "academic_year_id": yr_id,
                    "semester_id": sem_id,
                    "total_fee": fee,
                },
            )

        payments = [
            (1, 1, 1, Decimal("45000.00"), "2026-07-10", "UPI", "Paid"),
            (2, 2, 2, Decimal("40000.00"), "2026-07-11", "Online", "Paid"),
            (3, 3, 1, Decimal("85000.00"), "2026-07-12", "Bank Transfer", "Paid"),
            (4, 4, 3, Decimal("30000.00"), "2026-07-13", "UPI", "Paid"),
            (5, 5, 4, Decimal("50000.00"), "2026-07-14", "Cash", "Paid"),
        ]
        for pk, stu_id, fs_id, amt, dt, method, st in payments:
            Payment.objects.update_or_create(
                payment_id=pk,
                defaults={
                    "student_id": stu_id,
                    "fee_structure_id": fs_id,
                    "amount_paid": amt,
                    "payment_date": datetime.date.fromisoformat(dt),
                    "payment_method": method,
                    "payment_status": st,
                },
            )

        announcements = [
            (1, "Welcome Back", "Welcome students to the new academic year.", "2026-06-01", "2027-05-31"),
            (2, "Examination Notice", "Internal examinations schedule is available.", "2026-12-01", "2026-12-31"),
            (3, "Holiday Notice", "College holiday announcement.", "2026-12-05", "2026-12-20"),
        ]
        for pk, title, desc, pub, exp in announcements:
            Announcement.objects.update_or_create(
                announcement_id=pk,
                defaults={
                    "title": title,
                    "description": desc,
                    "published_date": datetime.date.fromisoformat(pub),
                    "expiry_date": datetime.date.fromisoformat(exp),
                },
            )

        books = [
            (1, "Database System Concepts", "Abraham Silberschatz", "9780073523323", "McGraw Hill", 10, 9),
            (2, "Computer Networks", "Andrew Tanenbaum", "9780132126953", "Pearson", 8, 8),
            (3, "Operating System Concepts", "Silberschatz", "9781119800361", "Wiley", 5, 5),
            (4, "Python Programming", "Mark Lutz", "9781449355739", "O Reilly", 6, 6),
        ]
        for pk, title, author, isbn, pub, total, avail in books:
            LibraryBook.objects.update_or_create(
                book_id=pk,
                defaults={
                    "book_title": title,
                    "author": author,
                    "isbn": isbn,
                    "publisher": pub,
                    "total_copies": total,
                    "available_copies": avail,
                },
            )

        book_issues = [
            (1, 1, 1, "2026-12-01", "2026-12-15", None),
            (2, 2, 2, "2026-12-02", "2026-12-16", None),
            (3, 3, 3, "2026-11-01", "2026-11-15", "2026-11-12"),
        ]
        for pk, book_id, stu_id, iss_dt, due_dt, ret_dt in book_issues:
            BookIssue.objects.update_or_create(
                issue_id=pk,
                defaults={
                    "book_id": book_id,
                    "student_id": stu_id,
                    "issue_date": datetime.date.fromisoformat(iss_dt),
                    "due_date": datetime.date.fromisoformat(due_dt),
                    "return_date": datetime.date.fromisoformat(ret_dt) if ret_dt else None,
                },
            )

        events = [
            (1, "Technical Fest", "Annual technical festival.", "2027-01-15", "College Auditorium"),
            (2, "Sports Day", "Annual college sports event.", "2027-02-10", "College Ground"),
            (3, "Cultural Fest", "Annual cultural celebration.", "2027-03-05", "Main Campus"),
        ]
        for pk, name, desc, dt, venue in events:
            Event.objects.update_or_create(
                event_id=pk,
                defaults={
                    "event_name": name,
                    "description": desc,
                    "event_date": datetime.date.fromisoformat(dt),
                    "venue": venue,
                },
            )

        if options["with_demo_accounts"]:
            User.objects.update_or_create(
                username="admin",
                defaults={
                    "email": "admin@example.com",
                    "password_hash": make_password("Admin@12345"),
                    "role": "Admin",
                    "student": None,
                    "faculty": None,
                },
            )
            User.objects.update_or_create(
                username="amit.joshi",
                defaults={
                    "email": "amit@example.com",
                    "password_hash": make_password("Faculty@12345"),
                    "role": "Faculty",
                    "student": None,
                    "faculty_id": 1,
                },
            )
            User.objects.update_or_create(
                username="rahul.sharma",
                defaults={
                    "email": "rahul@example.com",
                    "password_hash": make_password("Student@12345"),
                    "role": "Student",
                    "student_id": 1,
                    "faculty": None,
                },
            )

        if connection.vendor == "postgresql":
            from django.core.management.color import no_style
            from django.apps import apps
            core_models = apps.get_app_config("core").get_models()
            sql_statements = connection.ops.sequence_reset_sql(no_style(), core_models)
            with connection.cursor() as cursor:
                for sql in sql_statements:
                    cursor.execute(sql)

        self.stdout.write(self.style.SUCCESS("Sample database records seeded successfully."))
