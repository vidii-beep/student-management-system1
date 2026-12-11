from decimal import Decimal
from django.contrib.auth.hashers import make_password
from django.db.models import Sum
from rest_framework import serializers

from core.grading import calculate_grade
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


class DepartmentSerializer(serializers.ModelSerializer):
    student_count = serializers.IntegerField(read_only=True, required=False)
    faculty_count = serializers.IntegerField(read_only=True, required=False)
    course_count = serializers.IntegerField(read_only=True, required=False)

    class Meta:
        model = Department
        fields = [
            "department_id",
            "department_name",
            "department_code",
            "description",
            "student_count",
            "faculty_count",
            "course_count",
        ]


class AcademicYearSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicYear
        fields = ["academic_year_id", "year_name", "start_date", "end_date"]

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if start and end and end <= start:
            raise serializers.ValidationError({"end_date": "End date must be after start date."})
        return attrs


class SemesterSerializer(serializers.ModelSerializer):
    year_name = serializers.CharField(source="academic_year.year_name", read_only=True)

    class Meta:
        model = Semester
        fields = ["semester_id", "semester_number", "academic_year", "year_name"]

    def validate_semester_number(self, value):
        if value < 1 or value > 12:
            raise serializers.ValidationError("Semester number must be between 1 and 12.")
        return value


class CourseSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source="department.department_name", read_only=True)
    department_code = serializers.CharField(source="department.department_code", read_only=True)

    class Meta:
        model = Course
        fields = [
            "course_id",
            "course_name",
            "course_code",
            "department",
            "department_name",
            "department_code",
            "duration_years",
        ]

    def validate_duration_years(self, value):
        if value <= 0:
            raise serializers.ValidationError("Duration must be greater than 0 years.")
        return value


class StudentSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source="department.department_name", read_only=True)
    department_code = serializers.CharField(source="department.department_code", read_only=True)
    course_name = serializers.CharField(source="course.course_name", read_only=True)
    course_code = serializers.CharField(source="course.course_code", read_only=True)
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = Student
        fields = [
            "student_id",
            "roll_number",
            "first_name",
            "last_name",
            "full_name",
            "email",
            "phone",
            "date_of_birth",
            "gender",
            "address",
            "department",
            "department_name",
            "department_code",
            "course",
            "course_name",
            "course_code",
            "admission_date",
            "admission_year",
            "created_at",
        ]
        read_only_fields = ["created_at"]

    def get_full_name(self, obj):
        return f"{obj.first_name} {obj.last_name}".strip()


class FacultySerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source="department.department_name", read_only=True)
    department_code = serializers.CharField(source="department.department_code", read_only=True)
    assigned_subjects_summary = serializers.SerializerMethodField()

    class Meta:
        model = Faculty
        fields = [
            "faculty_id",
            "faculty_name",
            "email",
            "phone",
            "designation",
            "department",
            "department_name",
            "department_code",
            "joining_date",
            "assigned_subjects_summary",
        ]

    def get_assigned_subjects_summary(self, obj):
        assignments = obj.assigned_subjects.select_related("subject", "semester", "academic_year").all()
        return [
            {
                "faculty_subject_id": a.faculty_subject_id,
                "subject_id": a.subject_id,
                "subject_name": a.subject.subject_name if a.subject else None,
                "subject_code": a.subject.subject_code if a.subject else None,
                "semester_number": a.semester.semester_number if a.semester else None,
                "year_name": a.academic_year.year_name if a.academic_year else None,
            }
            for a in assignments
        ]


class SubjectSerializer(serializers.ModelSerializer):
    course_name = serializers.CharField(source="course.course_name", read_only=True)
    course_code = serializers.CharField(source="course.course_code", read_only=True)
    semester_number = serializers.IntegerField(source="semester.semester_number", read_only=True)

    class Meta:
        model = Subject
        fields = [
            "subject_id",
            "subject_name",
            "subject_code",
            "course",
            "course_name",
            "course_code",
            "semester",
            "semester_number",
            "credits",
        ]

    def validate_credits(self, value):
        if value <= 0:
            raise serializers.ValidationError("Credits must be greater than 0.")
        return value


class EnrollmentSerializer(serializers.ModelSerializer):
    student_name = serializers.SerializerMethodField()
    roll_number = serializers.CharField(source="student.roll_number", read_only=True)
    course_name = serializers.CharField(source="course.course_name", read_only=True)
    year_name = serializers.CharField(source="academic_year.year_name", read_only=True)
    semester_number = serializers.IntegerField(source="semester.semester_number", read_only=True)

    class Meta:
        model = Enrollment
        fields = [
            "enrollment_id",
            "student",
            "student_name",
            "roll_number",
            "course",
            "course_name",
            "academic_year",
            "year_name",
            "semester",
            "semester_number",
            "enrollment_date",
            "status",
        ]

    def get_student_name(self, obj):
        if not obj.student:
            return None
        return f"{obj.student.first_name} {obj.student.last_name}".strip()


class FacultySubjectSerializer(serializers.ModelSerializer):
    faculty_name = serializers.CharField(source="faculty.faculty_name", read_only=True)
    subject_name = serializers.CharField(source="subject.subject_name", read_only=True)
    subject_code = serializers.CharField(source="subject.subject_code", read_only=True)
    year_name = serializers.CharField(source="academic_year.year_name", read_only=True)
    semester_number = serializers.IntegerField(source="semester.semester_number", read_only=True)

    class Meta:
        model = FacultySubject
        fields = [
            "faculty_subject_id",
            "faculty",
            "faculty_name",
            "subject",
            "subject_name",
            "subject_code",
            "academic_year",
            "year_name",
            "semester",
            "semester_number",
        ]


class TimetableSerializer(serializers.ModelSerializer):
    faculty_id = serializers.IntegerField(source="faculty_subject.faculty_id", read_only=True)
    faculty_name = serializers.CharField(source="faculty_subject.faculty.faculty_name", read_only=True)
    subject_id = serializers.IntegerField(source="faculty_subject.subject_id", read_only=True)
    subject_name = serializers.CharField(source="faculty_subject.subject.subject_name", read_only=True)
    subject_code = serializers.CharField(source="faculty_subject.subject.subject_code", read_only=True)
    course_id = serializers.IntegerField(source="faculty_subject.subject.course_id", read_only=True)
    course_name = serializers.CharField(source="faculty_subject.subject.course.course_name", read_only=True)
    semester_number = serializers.IntegerField(source="faculty_subject.semester.semester_number", read_only=True)

    VALID_DAYS = ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")

    class Meta:
        model = Timetable
        fields = [
            "timetable_id",
            "faculty_subject",
            "faculty_id",
            "faculty_name",
            "subject_id",
            "subject_name",
            "subject_code",
            "course_id",
            "course_name",
            "semester_number",
            "day_of_week",
            "start_time",
            "end_time",
            "classroom",
        ]

    def validate_day_of_week(self, value):
        if value not in self.VALID_DAYS:
            raise serializers.ValidationError(f"Day must be one of: {', '.join(self.VALID_DAYS)}.")
        return value

    def validate(self, attrs):
        start = attrs.get("start_time", getattr(self.instance, "start_time", None))
        end = attrs.get("end_time", getattr(self.instance, "end_time", None))
        if start and end and end <= start:
            raise serializers.ValidationError({"end_time": "End time must be strictly after start time."})
        return attrs


class AttendanceSerializer(serializers.ModelSerializer):
    student_name = serializers.SerializerMethodField()
    roll_number = serializers.CharField(source="student.roll_number", read_only=True)
    subject_name = serializers.CharField(source="subject.subject_name", read_only=True)
    subject_code = serializers.CharField(source="subject.subject_code", read_only=True)
    faculty_name = serializers.CharField(source="faculty.faculty_name", read_only=True)
    course_id = serializers.IntegerField(source="student.course_id", read_only=True)
    department_id = serializers.IntegerField(source="student.department_id", read_only=True)

    class Meta:
        model = Attendance
        fields = [
            "attendance_id",
            "student",
            "student_name",
            "roll_number",
            "subject",
            "subject_name",
            "subject_code",
            "faculty",
            "faculty_name",
            "course_id",
            "department_id",
            "attendance_date",
            "status",
        ]

    def get_student_name(self, obj):
        if not obj.student:
            return None
        return f"{obj.student.first_name} {obj.student.last_name}".strip()


class ExaminationSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source="subject.subject_name", read_only=True)
    subject_code = serializers.CharField(source="subject.subject_code", read_only=True)
    course_name = serializers.CharField(source="subject.course.course_name", read_only=True)
    semester_number = serializers.IntegerField(source="semester.semester_number", read_only=True)

    class Meta:
        model = Examination
        fields = [
            "examination_id",
            "examination_name",
            "subject",
            "subject_name",
            "subject_code",
            "course_name",
            "semester",
            "semester_number",
            "examination_date",
            "total_marks",
        ]

    def validate_total_marks(self, value):
        if value <= 0:
            raise serializers.ValidationError("Total marks must be greater than 0.")
        return value


class MarksSerializer(serializers.ModelSerializer):
    student_name = serializers.SerializerMethodField()
    roll_number = serializers.CharField(source="student.roll_number", read_only=True)
    examination_name = serializers.CharField(source="examination.examination_name", read_only=True)
    total_marks = serializers.DecimalField(
        source="examination.total_marks", max_digits=6, decimal_places=2, read_only=True
    )
    subject_id = serializers.IntegerField(source="examination.subject_id", read_only=True)
    subject_name = serializers.CharField(source="examination.subject.subject_name", read_only=True)
    subject_code = serializers.CharField(source="examination.subject.subject_code", read_only=True)
    percentage = serializers.SerializerMethodField()

    class Meta:
        model = Marks
        fields = [
            "marks_id",
            "student",
            "student_name",
            "roll_number",
            "examination",
            "examination_name",
            "subject_id",
            "subject_name",
            "subject_code",
            "total_marks",
            "marks_obtained",
            "percentage",
            "grade",
        ]

    def get_student_name(self, obj):
        if not obj.student:
            return None
        return f"{obj.student.first_name} {obj.student.last_name}".strip()

    def get_percentage(self, obj):
        if not obj.examination or not obj.examination.total_marks:
            return None
        return round(float((obj.marks_obtained / obj.examination.total_marks) * Decimal("100")), 2)

    def validate(self, attrs):
        examination = attrs.get("examination", getattr(self.instance, "examination", None))
        marks_obtained = attrs.get("marks_obtained", getattr(self.instance, "marks_obtained", None))

        if marks_obtained is not None and marks_obtained < 0:
            raise serializers.ValidationError({"marks_obtained": "Marks obtained cannot be negative."})

        if examination and marks_obtained is not None:
            if marks_obtained > examination.total_marks:
                raise serializers.ValidationError(
                    {
                        "marks_obtained": (
                            f"Marks obtained ({marks_obtained}) cannot exceed "
                            f"examination total marks ({examination.total_marks})."
                        )
                    }
                )
            if not attrs.get("grade"):
                attrs["grade"] = calculate_grade(marks_obtained, examination.total_marks)
        return attrs


class FeeStructureSerializer(serializers.ModelSerializer):
    course_name = serializers.CharField(source="course.course_name", read_only=True)
    course_code = serializers.CharField(source="course.course_code", read_only=True)
    year_name = serializers.CharField(source="academic_year.year_name", read_only=True)
    semester_number = serializers.IntegerField(source="semester.semester_number", read_only=True)

    class Meta:
        model = FeeStructure
        fields = [
            "fee_structure_id",
            "course",
            "course_name",
            "course_code",
            "academic_year",
            "year_name",
            "semester",
            "semester_number",
            "total_fee",
        ]

    def validate_total_fee(self, value):
        if value < 0:
            raise serializers.ValidationError("Total fee cannot be negative.")
        return value


class PaymentSerializer(serializers.ModelSerializer):
    student_name = serializers.SerializerMethodField()
    roll_number = serializers.CharField(source="student.roll_number", read_only=True)
    course_name = serializers.CharField(source="fee_structure.course.course_name", read_only=True)
    year_name = serializers.CharField(source="fee_structure.academic_year.year_name", read_only=True)
    semester_number = serializers.IntegerField(source="fee_structure.semester.semester_number", read_only=True)
    total_fee = serializers.DecimalField(
        source="fee_structure.total_fee", max_digits=10, decimal_places=2, read_only=True
    )

    class Meta:
        model = Payment
        fields = [
            "payment_id",
            "student",
            "student_name",
            "roll_number",
            "fee_structure",
            "course_name",
            "year_name",
            "semester_number",
            "total_fee",
            "amount_paid",
            "payment_date",
            "payment_method",
            "payment_status",
        ]

    def get_student_name(self, obj):
        if not obj.student:
            return None
        return f"{obj.student.first_name} {obj.student.last_name}".strip()

    def validate(self, attrs):
        amount_paid = attrs.get("amount_paid", getattr(self.instance, "amount_paid", None))
        student = attrs.get("student", getattr(self.instance, "student", None))
        fee_structure = attrs.get("fee_structure", getattr(self.instance, "fee_structure", None))

        if amount_paid is not None and amount_paid <= 0:
            raise serializers.ValidationError({"amount_paid": "Amount paid must be greater than 0."})

        if student and fee_structure and amount_paid is not None:
            existing_qs = Payment.objects.filter(student=student, fee_structure=fee_structure)
            if self.instance:
                existing_qs = existing_qs.exclude(payment_id=self.instance.payment_id)
            already_paid = existing_qs.aggregate(total=Sum("amount_paid"))["total"] or Decimal("0.00")
            if already_paid + amount_paid > fee_structure.total_fee:
                remaining = max(Decimal("0.00"), fee_structure.total_fee - already_paid)
                raise serializers.ValidationError(
                    {
                        "amount_paid": (
                            f"Payment exceeds remaining fee balance ({remaining})."
                        )
                    }
                )
        return attrs


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, min_length=8)
    student_name = serializers.SerializerMethodField()
    faculty_name = serializers.CharField(source="faculty.faculty_name", read_only=True)

    class Meta:
        model = User
        fields = [
            "user_id",
            "username",
            "email",
            "role",
            "student",
            "student_name",
            "faculty",
            "faculty_name",
            "password",
        ]

    def get_student_name(self, obj):
        if not obj.student:
            return None
        return f"{obj.student.first_name} {obj.student.last_name}".strip()

    def validate(self, attrs):
        role = attrs.get("role", getattr(self.instance, "role", None))
        student = attrs.get("student", getattr(self.instance, "student", None))
        faculty = attrs.get("faculty", getattr(self.instance, "faculty", None))

        if not self.instance and not attrs.get("password"):
            raise serializers.ValidationError({"password": "Password is required when creating a user."})

        if role == "Admin" and (student or faculty):
            raise serializers.ValidationError("Admin accounts cannot be linked to a student or faculty profile.")
        if role == "Student" and faculty:
            raise serializers.ValidationError("Student accounts cannot be linked to a faculty profile.")
        if role == "Faculty" and student:
            raise serializers.ValidationError("Faculty accounts cannot be linked to a student profile.")
        return attrs

    def create(self, validated_data):
        raw_password = validated_data.pop("password")
        validated_data["password_hash"] = make_password(raw_password)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        raw_password = validated_data.pop("password", None)
        if raw_password:
            validated_data["password_hash"] = make_password(raw_password)
        return super().update(instance, validated_data)


class AnnouncementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Announcement
        fields = ["announcement_id", "title", "description", "published_date", "expiry_date"]

    def validate(self, attrs):
        pub = attrs.get("published_date", getattr(self.instance, "published_date", None))
        exp = attrs.get("expiry_date", getattr(self.instance, "expiry_date", None))
        if pub and exp and exp < pub:
            raise serializers.ValidationError({"expiry_date": "Expiry date cannot be earlier than published date."})
        return attrs


class LibraryBookSerializer(serializers.ModelSerializer):
    class Meta:
        model = LibraryBook
        fields = [
            "book_id",
            "book_title",
            "author",
            "isbn",
            "publisher",
            "total_copies",
            "available_copies",
        ]

    def validate(self, attrs):
        total = attrs.get("total_copies", getattr(self.instance, "total_copies", 1))
        available = attrs.get("available_copies", getattr(self.instance, "available_copies", total))
        if total < 0:
            raise serializers.ValidationError({"total_copies": "Total copies cannot be negative."})
        if available < 0:
            raise serializers.ValidationError({"available_copies": "Available copies cannot be negative."})
        if available > total:
            raise serializers.ValidationError(
                {"available_copies": "Available copies cannot exceed total copies."}
            )
        if self.instance is not None:
            active_issued = BookIssue.objects.filter(book=self.instance, return_date__isnull=True).count()
            if total < active_issued:
                raise serializers.ValidationError(
                    {"total_copies": f"Total copies cannot be less than currently issued copies ({active_issued})."}
                )
        return attrs


class BookIssueSerializer(serializers.ModelSerializer):
    book_title = serializers.CharField(source="book.book_title", read_only=True)
    isbn = serializers.CharField(source="book.isbn", read_only=True)
    student_name = serializers.SerializerMethodField()
    roll_number = serializers.CharField(source="student.roll_number", read_only=True)

    class Meta:
        model = BookIssue
        fields = [
            "issue_id",
            "book",
            "book_title",
            "isbn",
            "student",
            "student_name",
            "roll_number",
            "issue_date",
            "due_date",
            "return_date",
        ]

    def get_student_name(self, obj):
        if not obj.student:
            return None
        return f"{obj.student.first_name} {obj.student.last_name}".strip()

    def validate(self, attrs):
        issue_date = attrs.get("issue_date", getattr(self.instance, "issue_date", None))
        due_date = attrs.get("due_date", getattr(self.instance, "due_date", None))
        return_date = attrs.get("return_date", getattr(self.instance, "return_date", None))
        book = attrs.get("book", getattr(self.instance, "book", None))

        if issue_date and due_date and due_date < issue_date:
            raise serializers.ValidationError({"due_date": "Due date cannot be earlier than issue date."})
        if issue_date and return_date and return_date < issue_date:
            raise serializers.ValidationError({"return_date": "Return date cannot be earlier than issue date."})
        if not self.instance and not book:
            raise serializers.ValidationError({"book": "Book is required."})
        if not self.instance and not attrs.get("student"):
            raise serializers.ValidationError({"student": "Student is required."})
        if not self.instance and book and book.available_copies <= 0:
            raise serializers.ValidationError({"book": "No available copies left for this book."})
        return attrs


class EventSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = ["event_id", "event_name", "description", "event_date", "venue"]
