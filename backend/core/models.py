import datetime
from django.db import models
from django.db.models import F, Q


class Department(models.Model):
    department_id = models.AutoField(primary_key=True, db_column="department_id")
    department_name = models.CharField(max_length=100, unique=True)
    department_code = models.CharField(max_length=20, unique=True, null=True, blank=True)
    description = models.TextField(null=True, blank=True)

    class Meta:
        db_table = "departments"
        ordering = ["department_id"]

    def __str__(self):
        return f"{self.department_code or ''} - {self.department_name}".strip(" -")


class AcademicYear(models.Model):
    academic_year_id = models.AutoField(primary_key=True, db_column="academic_year_id")
    year_name = models.CharField(max_length=20, unique=True)
    start_date = models.DateField()
    end_date = models.DateField()

    class Meta:
        db_table = "academic_years"
        ordering = ["-start_date", "academic_year_id"]

    def __str__(self):
        return self.year_name


class Semester(models.Model):
    semester_id = models.AutoField(primary_key=True, db_column="semester_id")
    semester_number = models.IntegerField()
    academic_year = models.ForeignKey(
        AcademicYear,
        on_delete=models.PROTECT,
        db_column="academic_year_id",
        related_name="semesters",
        null=True,
        blank=True,
    )

    class Meta:
        db_table = "semesters"
        ordering = ["academic_year_id", "semester_number"]
        constraints = [
            models.CheckConstraint(
                condition=Q(semester_number__gte=1) & Q(semester_number__lte=12),
                name="chk_semesters_number_1_12",
            ),
            models.UniqueConstraint(
                fields=["semester_number", "academic_year"],
                name="uq_semesters_number_year",
            ),
        ]

    def __str__(self):
        year = self.academic_year.year_name if self.academic_year else "Unassigned"
        return f"Sem {self.semester_number} ({year})"


class Course(models.Model):
    course_id = models.AutoField(primary_key=True, db_column="course_id")
    course_name = models.CharField(max_length=100)
    course_code = models.CharField(max_length=20, unique=True, null=True, blank=True)
    department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        db_column="department_id",
        related_name="courses",
        null=True,
        blank=True,
    )
    duration_years = models.IntegerField()

    class Meta:
        db_table = "courses"
        ordering = ["course_id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(duration_years__gt=0),
                name="chk_courses_duration_gt_0",
            ),
        ]

    def __str__(self):
        return f"{self.course_code or ''} - {self.course_name}".strip(" -")


class Student(models.Model):
    student_id = models.AutoField(primary_key=True, db_column="student_id")
    roll_number = models.CharField(max_length=30, unique=True)
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    email = models.EmailField(max_length=100, unique=True, null=True, blank=True)
    phone = models.CharField(max_length=20, null=True, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=20, null=True, blank=True)
    address = models.TextField(null=True, blank=True)
    department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        db_column="department_id",
        related_name="students",
        null=True,
        blank=True,
    )
    course = models.ForeignKey(
        Course,
        on_delete=models.PROTECT,
        db_column="course_id",
        related_name="students",
        null=True,
        blank=True,
    )
    admission_date = models.DateField(null=True, blank=True)
    admission_year = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "students"
        ordering = ["student_id"]
        indexes = [
            models.Index(fields=["department"], name="idx_students_department"),
            models.Index(fields=["course"], name="idx_students_course"),
        ]

    def __str__(self):
        return f"{self.roll_number} - {self.first_name} {self.last_name}"


class Faculty(models.Model):
    faculty_id = models.AutoField(primary_key=True, db_column="faculty_id")
    faculty_name = models.CharField(max_length=100)
    email = models.EmailField(max_length=100, unique=True, null=True, blank=True)
    phone = models.CharField(max_length=20, null=True, blank=True)
    designation = models.CharField(max_length=50, null=True, blank=True)
    department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        db_column="department_id",
        related_name="faculty_members",
        null=True,
        blank=True,
    )
    joining_date = models.DateField(null=True, blank=True)

    class Meta:
        db_table = "faculty"
        ordering = ["faculty_id"]
        indexes = [
            models.Index(fields=["department"], name="idx_faculty_department"),
        ]

    def __str__(self):
        return self.faculty_name


class Subject(models.Model):
    subject_id = models.AutoField(primary_key=True, db_column="subject_id")
    subject_name = models.CharField(max_length=100)
    subject_code = models.CharField(max_length=30, unique=True, null=True, blank=True)
    course = models.ForeignKey(
        Course,
        on_delete=models.PROTECT,
        db_column="course_id",
        related_name="subjects",
        null=True,
        blank=True,
    )
    semester = models.ForeignKey(
        Semester,
        on_delete=models.PROTECT,
        db_column="semester_id",
        related_name="subjects",
        null=True,
        blank=True,
    )
    credits = models.IntegerField(default=3)

    class Meta:
        db_table = "subjects"
        ordering = ["subject_id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(credits__gt=0),
                name="chk_subjects_credits_gt_0",
            ),
        ]

    def __str__(self):
        return f"{self.subject_code or ''} - {self.subject_name}".strip(" -")


class Enrollment(models.Model):
    enrollment_id = models.AutoField(primary_key=True, db_column="enrollment_id")
    student = models.ForeignKey(
        Student,
        on_delete=models.PROTECT,
        db_column="student_id",
        related_name="enrollments",
        null=True,
        blank=True,
    )
    course = models.ForeignKey(
        Course,
        on_delete=models.PROTECT,
        db_column="course_id",
        related_name="enrollments",
        null=True,
        blank=True,
    )
    academic_year = models.ForeignKey(
        AcademicYear,
        on_delete=models.PROTECT,
        db_column="academic_year_id",
        related_name="enrollments",
        null=True,
        blank=True,
    )
    semester = models.ForeignKey(
        Semester,
        on_delete=models.PROTECT,
        db_column="semester_id",
        related_name="enrollments",
        null=True,
        blank=True,
    )
    enrollment_date = models.DateField(default=datetime.date.today)
    status = models.CharField(max_length=20, default="Active")

    class Meta:
        db_table = "enrollments"
        ordering = ["-enrollment_date", "enrollment_id"]
        constraints = [
            models.UniqueConstraint(
                fields=["student", "academic_year", "semester"],
                name="uq_enrollments_student_year_sem",
            ),
        ]
        indexes = [
            models.Index(fields=["student"], name="idx_enrollments_student"),
        ]


class FacultySubject(models.Model):
    faculty_subject_id = models.AutoField(primary_key=True, db_column="faculty_subject_id")
    faculty = models.ForeignKey(
        Faculty,
        on_delete=models.PROTECT,
        db_column="faculty_id",
        related_name="assigned_subjects",
        null=True,
        blank=True,
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.PROTECT,
        db_column="subject_id",
        related_name="faculty_assignments",
        null=True,
        blank=True,
    )
    academic_year = models.ForeignKey(
        AcademicYear,
        on_delete=models.PROTECT,
        db_column="academic_year_id",
        related_name="faculty_subjects",
        null=True,
        blank=True,
    )
    semester = models.ForeignKey(
        Semester,
        on_delete=models.PROTECT,
        db_column="semester_id",
        related_name="faculty_subjects",
        null=True,
        blank=True,
    )

    class Meta:
        db_table = "faculty_subjects"
        ordering = ["faculty_subject_id"]
        constraints = [
            models.UniqueConstraint(
                fields=["faculty", "subject", "academic_year", "semester"],
                name="uq_faculty_subjects_assignment",
            ),
        ]


class Timetable(models.Model):
    timetable_id = models.AutoField(primary_key=True, db_column="timetable_id")
    faculty_subject = models.ForeignKey(
        FacultySubject,
        on_delete=models.PROTECT,
        db_column="faculty_subject_id",
        related_name="timetable_slots",
        null=True,
        blank=True,
    )
    day_of_week = models.CharField(max_length=15)
    start_time = models.TimeField()
    end_time = models.TimeField()
    classroom = models.CharField(max_length=30, null=True, blank=True)

    class Meta:
        db_table = "timetable"
        ordering = ["day_of_week", "start_time"]
        constraints = [
            models.CheckConstraint(
                condition=Q(end_time__gt=F("start_time")),
                name="chk_timetable_end_gt_start",
            ),
        ]


class Attendance(models.Model):
    STATUS_CHOICES = [
        ("Present", "Present"),
        ("Absent", "Absent"),
        ("Late", "Late"),
    ]

    attendance_id = models.AutoField(primary_key=True, db_column="attendance_id")
    student = models.ForeignKey(
        Student,
        on_delete=models.PROTECT,
        db_column="student_id",
        related_name="attendance_records",
        null=True,
        blank=True,
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.PROTECT,
        db_column="subject_id",
        related_name="attendance_records",
        null=True,
        blank=True,
    )
    faculty = models.ForeignKey(
        Faculty,
        on_delete=models.PROTECT,
        db_column="faculty_id",
        related_name="marked_attendance",
        null=True,
        blank=True,
    )
    attendance_date = models.DateField()
    status = models.CharField(max_length=15, choices=STATUS_CHOICES)

    class Meta:
        db_table = "attendance"
        ordering = ["-attendance_date", "attendance_id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(status__in=["Present", "Absent", "Late"]),
                name="chk_attendance_status",
            ),
            models.UniqueConstraint(
                fields=["student", "subject", "attendance_date"],
                name="uq_attendance_student_subject_date",
            ),
        ]
        indexes = [
            models.Index(fields=["student"], name="idx_attendance_student"),
        ]


class Examination(models.Model):
    examination_id = models.AutoField(primary_key=True, db_column="examination_id")
    examination_name = models.CharField(max_length=100)
    subject = models.ForeignKey(
        Subject,
        on_delete=models.PROTECT,
        db_column="subject_id",
        related_name="examinations",
        null=True,
        blank=True,
    )
    semester = models.ForeignKey(
        Semester,
        on_delete=models.PROTECT,
        db_column="semester_id",
        related_name="examinations",
        null=True,
        blank=True,
    )
    examination_date = models.DateField(null=True, blank=True)
    total_marks = models.DecimalField(max_digits=6, decimal_places=2)

    class Meta:
        db_table = "examinations"
        ordering = ["examination_date", "examination_id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(total_marks__gt=0),
                name="chk_examinations_total_marks_gt_0",
            ),
        ]


class Marks(models.Model):
    marks_id = models.AutoField(primary_key=True, db_column="marks_id")
    student = models.ForeignKey(
        Student,
        on_delete=models.PROTECT,
        db_column="student_id",
        related_name="marks",
        null=True,
        blank=True,
    )
    examination = models.ForeignKey(
        Examination,
        on_delete=models.PROTECT,
        db_column="examination_id",
        related_name="marks",
        null=True,
        blank=True,
    )
    marks_obtained = models.DecimalField(max_digits=6, decimal_places=2)
    grade = models.CharField(max_length=5, null=True, blank=True)

    class Meta:
        db_table = "marks"
        ordering = ["marks_id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(marks_obtained__gte=0),
                name="chk_marks_obtained_gte_0",
            ),
            models.UniqueConstraint(
                fields=["student", "examination"],
                name="uq_marks_student_examination",
            ),
        ]
        indexes = [
            models.Index(fields=["student"], name="idx_marks_student"),
        ]


class FeeStructure(models.Model):
    fee_structure_id = models.AutoField(primary_key=True, db_column="fee_structure_id")
    course = models.ForeignKey(
        Course,
        on_delete=models.PROTECT,
        db_column="course_id",
        related_name="fee_structures",
        null=True,
        blank=True,
    )
    academic_year = models.ForeignKey(
        AcademicYear,
        on_delete=models.PROTECT,
        db_column="academic_year_id",
        related_name="fee_structures",
        null=True,
        blank=True,
    )
    semester = models.ForeignKey(
        Semester,
        on_delete=models.PROTECT,
        db_column="semester_id",
        related_name="fee_structures",
        null=True,
        blank=True,
    )
    total_fee = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        db_table = "fee_structures"
        ordering = ["fee_structure_id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(total_fee__gte=0),
                name="chk_fee_structures_total_fee_gte_0",
            ),
        ]


class Payment(models.Model):
    payment_id = models.AutoField(primary_key=True, db_column="payment_id")
    student = models.ForeignKey(
        Student,
        on_delete=models.PROTECT,
        db_column="student_id",
        related_name="payments",
        null=True,
        blank=True,
    )
    fee_structure = models.ForeignKey(
        FeeStructure,
        on_delete=models.PROTECT,
        db_column="fee_structure_id",
        related_name="payments",
        null=True,
        blank=True,
    )
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2)
    payment_date = models.DateField(default=datetime.date.today)
    payment_method = models.CharField(max_length=30, null=True, blank=True)
    payment_status = models.CharField(max_length=20, default="Paid")

    class Meta:
        db_table = "payments"
        ordering = ["-payment_date", "-payment_id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(amount_paid__gt=0),
                name="chk_payments_amount_paid_gt_0",
            ),
        ]
        indexes = [
            models.Index(fields=["student"], name="idx_payments_student"),
        ]


class User(models.Model):
    ROLE_CHOICES = [
        ("Admin", "Admin"),
        ("Faculty", "Faculty"),
        ("Student", "Student"),
    ]

    user_id = models.AutoField(primary_key=True, db_column="user_id")
    username = models.CharField(max_length=50, unique=True)
    email = models.EmailField(max_length=100, unique=True)
    password_hash = models.TextField()
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    student = models.OneToOneField(
        Student,
        on_delete=models.PROTECT,
        db_column="student_id",
        related_name="user_account",
        null=True,
        blank=True,
    )
    faculty = models.OneToOneField(
        Faculty,
        on_delete=models.PROTECT,
        db_column="faculty_id",
        related_name="user_account",
        null=True,
        blank=True,
    )

    class Meta:
        db_table = "users"
        ordering = ["user_id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(role__in=["Admin", "Faculty", "Student"]),
                name="chk_users_role",
            ),
        ]

    @property
    def is_authenticated(self):
        return True

    @property
    def is_anonymous(self):
        return False

    def __str__(self):
        return f"{self.username} ({self.role})"


class Announcement(models.Model):
    announcement_id = models.AutoField(primary_key=True, db_column="announcement_id")
    title = models.CharField(max_length=150)
    description = models.TextField(null=True, blank=True)
    published_date = models.DateField(default=datetime.date.today)
    expiry_date = models.DateField(null=True, blank=True)

    class Meta:
        db_table = "announcements"
        ordering = ["-published_date", "-announcement_id"]


class LibraryBook(models.Model):
    book_id = models.AutoField(primary_key=True, db_column="book_id")
    book_title = models.CharField(max_length=150)
    author = models.CharField(max_length=100, null=True, blank=True)
    isbn = models.CharField(max_length=30, unique=True, null=True, blank=True)
    publisher = models.CharField(max_length=100, null=True, blank=True)
    total_copies = models.IntegerField(default=1)
    available_copies = models.IntegerField(default=1)

    class Meta:
        db_table = "library_books"
        ordering = ["book_id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(total_copies__gte=0),
                name="chk_library_books_total_gte_0",
            ),
            models.CheckConstraint(
                condition=Q(available_copies__gte=0),
                name="chk_library_books_available_gte_0",
            ),
        ]


class BookIssue(models.Model):
    issue_id = models.AutoField(primary_key=True, db_column="issue_id")
    book = models.ForeignKey(
        LibraryBook,
        on_delete=models.PROTECT,
        db_column="book_id",
        related_name="issues",
        null=True,
        blank=True,
    )
    student = models.ForeignKey(
        Student,
        on_delete=models.PROTECT,
        db_column="student_id",
        related_name="book_issues",
        null=True,
        blank=True,
    )
    issue_date = models.DateField()
    due_date = models.DateField()
    return_date = models.DateField(null=True, blank=True)

    class Meta:
        db_table = "book_issues"
        ordering = ["-issue_date", "-issue_id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(due_date__gte=F("issue_date")),
                name="chk_book_issues_due_gte_issue",
            ),
        ]


class Event(models.Model):
    event_id = models.AutoField(primary_key=True, db_column="event_id")
    event_name = models.CharField(max_length=150)
    description = models.TextField(null=True, blank=True)
    event_date = models.DateField()
    venue = models.CharField(max_length=100, null=True, blank=True)

    class Meta:
        db_table = "events"
        ordering = ["event_date", "event_id"]
