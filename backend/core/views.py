import csv
import datetime
from decimal import Decimal
from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.db import connection, transaction
from django.db.models import Avg, Count, F, Q, Sum
from django.http import HttpResponse
from rest_framework import exceptions, permissions, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView

from core.authentication import (
    authenticate_user_credentials,
    create_tokens_for_user,
    decode_token,
    is_usable_password_hash,
)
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
from core.permissions import (
    IsAdminOrFacultyWriteReadAll,
    IsAdminOrReadOnly,
    IsAdminOrReadOwn,
    IsAdminRole,
)
from core.serializers import (
    AcademicYearSerializer,
    AnnouncementSerializer,
    AttendanceSerializer,
    BookIssueSerializer,
    CourseSerializer,
    DepartmentSerializer,
    EnrollmentSerializer,
    EventSerializer,
    ExaminationSerializer,
    FacultySerializer,
    FacultySubjectSerializer,
    FeeStructureSerializer,
    LibraryBookSerializer,
    MarksSerializer,
    PaymentSerializer,
    SemesterSerializer,
    StudentSerializer,
    SubjectSerializer,
    TimetableSerializer,
    UserSerializer,
)


def serialize_auth_user(user: User) -> dict:
    data = UserSerializer(user).data
    if user.role == "Student" and user.student:
        data["student_profile"] = StudentSerializer(user.student).data
    if user.role == "Faculty" and user.faculty:
        data["faculty_profile"] = FacultySerializer(user.faculty).data
    return data


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        identifier = request.data.get("username") or request.data.get("email") or ""
        password = request.data.get("password") or ""
        user = authenticate_user_credentials(identifier, password)
        if not user:
            return Response(
                {"detail": "Invalid credentials or account not activated."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        tokens = create_tokens_for_user(user)
        return Response({"tokens": tokens, "user": serialize_auth_user(user)})


class RefreshTokenView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if not refresh_token:
            return Response({"detail": "Refresh token is required."}, status=status.HTTP_400_BAD_REQUEST)
        payload = decode_token(refresh_token, expected_type="refresh")
        user = User.objects.select_related("student", "faculty").filter(user_id=int(payload["sub"])).first()
        if not user or not is_usable_password_hash(user.password_hash):
            return Response({"detail": "User account is unavailable."}, status=status.HTTP_401_UNAUTHORIZED)
        tokens = create_tokens_for_user(user)
        return Response({"tokens": tokens, "user": serialize_auth_user(user)})


class MeView(APIView):
    def get(self, request):
        return Response({"user": serialize_auth_user(request.user)})


class ChangePasswordView(APIView):
    def post(self, request):
        current_password = request.data.get("current_password") or ""
        new_password = request.data.get("new_password") or ""
        if len(new_password) < 8:
            return Response(
                {"detail": "New password must be at least 8 characters long."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = request.user
        if not is_usable_password_hash(user.password_hash) or not check_password(
            current_password, user.password_hash
        ):
            return Response(
                {"detail": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user.password_hash = make_password(new_password)
        user.save(update_fields=["password_hash"])
        return Response({"detail": "Password updated successfully."})


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def health_check(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        db_ok = True
    except Exception:
        db_ok = False
    return Response(
        {
            "status": "ok" if db_ok else "degraded",
            "database_connected": db_ok,
            "engine": connection.vendor,
        },
        status=status.HTTP_200_OK if db_ok else status.HTTP_503_SERVICE_UNAVAILABLE,
    )


@api_view(["GET"])
def grading_scale_view(request):
    return Response({"grading_scale": settings.GRADING_SCALE})


def _compute_student_fee_summary(student_qs=None):
    """Compute per-student fee obligation, total paid, and balance from fee_structures & payments."""
    if student_qs is None:
        student_qs = Student.objects.select_related("department", "course").all()

    enrollments = list(
        Enrollment.objects.select_related("course", "academic_year", "semester").all()
    )
    fee_structures = list(
        FeeStructure.objects.select_related("course", "academic_year", "semester").all()
    )
    fee_lookup = {
        (fs.course_id, fs.academic_year_id, fs.semester_id): fs
        for fs in fee_structures
    }

    payments_by_student = {}
    for p in Payment.objects.values("student_id", "fee_structure_id").annotate(
        paid=Sum("amount_paid")
    ):
        payments_by_student[(p["student_id"], p["fee_structure_id"])] = p["paid"] or Decimal("0.00")

    enrollments_by_student = {}
    for enr in enrollments:
        enrollments_by_student.setdefault(enr.student_id, []).append(enr)

    results = []
    for stu in student_qs:
        stu_enrs = enrollments_by_student.get(stu.student_id, [])
        matched_fs = []
        seen_fs_ids = set()
        for enr in stu_enrs:
            fs = fee_lookup.get((enr.course_id, enr.academic_year_id, enr.semester_id))
            if fs and fs.fee_structure_id not in seen_fs_ids:
                seen_fs_ids.add(fs.fee_structure_id)
                matched_fs.append(fs)
        if not matched_fs and stu.course_id:
            for fs in fee_structures:
                if fs.course_id == stu.course_id and fs.fee_structure_id not in seen_fs_ids:
                    seen_fs_ids.add(fs.fee_structure_id)
                    matched_fs.append(fs)

        total_fee = sum((fs.total_fee for fs in matched_fs), Decimal("0.00"))
        # Include any payments even if fee structure wasn't matched via enrollment
        student_all_paid = Payment.objects.filter(student_id=stu.student_id).aggregate(
            total=Sum("amount_paid")
        )["total"] or Decimal("0.00")
        pending = max(Decimal("0.00"), total_fee - student_all_paid)
        results.append(
            {
                "student_id": stu.student_id,
                "roll_number": stu.roll_number,
                "student_name": f"{stu.first_name} {stu.last_name}".strip(),
                "department_name": stu.department.department_name if stu.department else None,
                "course_name": stu.course.course_name if stu.course else None,
                "total_fee": float(total_fee),
                "total_paid": float(student_all_paid),
                "pending_balance": float(pending),
                "status": "Paid" if total_fee > 0 and pending == 0 else ("Partial" if student_all_paid > 0 else "Unpaid"),
            }
        )
    return results


class DashboardSummaryView(APIView):
    def get(self, request):
        user = request.user
        today = datetime.date.today()

        active_announcements = AnnouncementSerializer(
            Announcement.objects.filter(
                Q(expiry_date__isnull=True) | Q(expiry_date__gte=today)
            ).order_by("-published_date")[:5],
            many=True,
        ).data

        upcoming_events = EventSerializer(
            Event.objects.filter(event_date__gte=today).order_by("event_date")[:5],
            many=True,
        ).data
        if not upcoming_events:
            upcoming_events = EventSerializer(
                Event.objects.order_by("event_date")[:5], many=True
            ).data

        if user.role == "Admin":
            fee_rows = _compute_student_fee_summary()
            total_collected = Payment.objects.aggregate(total=Sum("amount_paid"))["total"] or Decimal("0.00")
            total_pending = sum(Decimal(str(r["pending_balance"])) for r in fee_rows)

            dept_dist = list(
                Department.objects.annotate(students_count=Count("students")).values(
                    "department_id", "department_name", "department_code", "students_count"
                )
            )
            enrollment_stats = list(
                Enrollment.objects.values("course__course_name", "course__course_code")
                .annotate(total=Count("enrollment_id"))
                .order_by("-total")
            )
            attendance_counts = dict(
                Attendance.objects.values_list("status").annotate(total=Count("attendance_id"))
            )
            grade_counts = list(
                Marks.objects.values("grade").annotate(count=Count("marks_id")).order_by("grade")
            )
            avg_exam_score = Marks.objects.select_related("examination").all()
            exam_perf_map = {}
            for m in avg_exam_score:
                if m.examination and m.examination.total_marks > 0:
                    key = m.examination.examination_name
                    pct = float((m.marks_obtained / m.examination.total_marks) * Decimal("100"))
                    exam_perf_map.setdefault(key, []).append(pct)
            exam_performance = [
                {"examination_name": k, "average_percentage": round(sum(v) / len(v), 2), "submissions": len(v)}
                for k, v in exam_perf_map.items()
            ]

            course_fee_overview = []
            for course in Course.objects.all():
                course_students = [r for r in fee_rows if r["course_name"] == course.course_name]
                course_fee_overview.append(
                    {
                        "course_name": course.course_name,
                        "course_code": course.course_code,
                        "collected": sum(r["total_paid"] for r in course_students),
                        "pending": sum(r["pending_balance"] for r in course_students),
                    }
                )

            return Response(
                {
                    "role": "Admin",
                    "stats": {
                        "total_students": Student.objects.count(),
                        "total_faculty": Faculty.objects.count(),
                        "total_departments": Department.objects.count(),
                        "total_courses": Course.objects.count(),
                        "total_subjects": Subject.objects.count(),
                        "total_enrollments": Enrollment.objects.count(),
                        "total_fee_collection": float(total_collected),
                        "pending_fee_amount": float(total_pending),
                    },
                    "charts": {
                        "department_distribution": dept_dist,
                        "enrollment_statistics": enrollment_stats,
                        "attendance_statistics": {
                            "Present": attendance_counts.get("Present", 0),
                            "Absent": attendance_counts.get("Absent", 0),
                            "Late": attendance_counts.get("Late", 0),
                        },
                        "examination_performance": exam_performance,
                        "grade_distribution": grade_counts,
                        "fee_collection_overview": course_fee_overview,
                    },
                    "recent_students": StudentSerializer(
                        Student.objects.select_related("department", "course").order_by("-student_id")[:5],
                        many=True,
                    ).data,
                    "upcoming_examinations": ExaminationSerializer(
                        Examination.objects.select_related("subject", "semester").order_by("examination_date")[:5],
                        many=True,
                    ).data,
                    "latest_announcements": active_announcements,
                    "upcoming_events": upcoming_events,
                    "recent_payments": PaymentSerializer(
                        Payment.objects.select_related("student", "fee_structure").order_by("-payment_date", "-payment_id")[:5],
                        many=True,
                    ).data,
                }
            )

        if user.role == "Faculty":
            faculty_id = user.faculty_id
            assigned_qs = FacultySubject.objects.select_related(
                "subject", "subject__course", "academic_year", "semester"
            ).filter(faculty_id=faculty_id)
            subject_ids = list(assigned_qs.values_list("subject_id", flat=True))
            course_ids = list(assigned_qs.values_list("subject__course_id", flat=True))
            assigned_students_count = Student.objects.filter(course_id__in=course_ids).distinct().count()

            att_counts = dict(
                Attendance.objects.filter(subject_id__in=subject_ids)
                .values_list("status")
                .annotate(total=Count("attendance_id"))
            )
            return Response(
                {
                    "role": "Faculty",
                    "faculty_profile": FacultySerializer(user.faculty).data if user.faculty else None,
                    "stats": {
                        "assigned_subjects": assigned_qs.count(),
                        "assigned_students": assigned_students_count,
                        "timetable_classes": Timetable.objects.filter(faculty_subject__faculty_id=faculty_id).count(),
                        "upcoming_exams": Examination.objects.filter(subject_id__in=subject_ids).count(),
                    },
                    "assigned_subjects": FacultySubjectSerializer(assigned_qs, many=True).data,
                    "timetable": TimetableSerializer(
                        Timetable.objects.select_related(
                            "faculty_subject__faculty", "faculty_subject__subject", "faculty_subject__subject__course", "faculty_subject__semester"
                        ).filter(faculty_subject__faculty_id=faculty_id),
                        many=True,
                    ).data,
                    "upcoming_examinations": ExaminationSerializer(
                        Examination.objects.select_related("subject", "semester").filter(subject_id__in=subject_ids)[:5],
                        many=True,
                    ).data,
                    "attendance_statistics": {
                        "Present": att_counts.get("Present", 0),
                        "Absent": att_counts.get("Absent", 0),
                        "Late": att_counts.get("Late", 0),
                    },
                    "latest_announcements": active_announcements,
                    "upcoming_events": upcoming_events,
                }
            )

        # Student Role
        student = user.student
        if not student:
            return Response(
                {
                    "role": "Student",
                    "student_profile": None,
                    "stats": {},
                    "latest_announcements": active_announcements,
                    "upcoming_events": upcoming_events,
                }
            )
        att_qs = Attendance.objects.filter(student=student)
        att_total = att_qs.count()
        att_present = att_qs.filter(status__in=["Present", "Late"]).count()
        att_pct = round((att_present / att_total) * 100, 1) if att_total else 0.0

        fee_rows = _compute_student_fee_summary(Student.objects.filter(student_id=student.student_id))
        fee_info = fee_rows[0] if fee_rows else {"total_fee": 0, "total_paid": 0, "pending_balance": 0}

        enrollments = Enrollment.objects.select_related("course", "academic_year", "semester").filter(student=student)
        sem_ids = list(enrollments.values_list("semester_id", flat=True))
        timetable_qs = Timetable.objects.select_related(
            "faculty_subject__faculty",
            "faculty_subject__subject",
            "faculty_subject__subject__course",
            "faculty_subject__semester",
        ).filter(faculty_subject__subject__course_id=student.course_id)
        if sem_ids:
            timetable_qs = timetable_qs.filter(faculty_subject__semester_id__in=sem_ids)

        return Response(
            {
                "role": "Student",
                "student_profile": StudentSerializer(student).data,
                "stats": {
                    "attendance_percentage": att_pct,
                    "attendance_total": att_total,
                    "exams_taken": Marks.objects.filter(student=student).count(),
                    "pending_fee": fee_info["pending_balance"],
                    "issued_books": BookIssue.objects.filter(student=student, return_date__isnull=True).count(),
                },
                "enrollments": EnrollmentSerializer(enrollments, many=True).data,
                "recent_marks": MarksSerializer(
                    Marks.objects.select_related("examination", "examination__subject").filter(student=student)[:5],
                    many=True,
                ).data,
                "fee_summary": fee_info,
                "issued_books": BookIssueSerializer(
                    BookIssue.objects.select_related("book", "student").filter(student=student)[:5],
                    many=True,
                ).data,
                "timetable": TimetableSerializer(timetable_qs, many=True).data,
                "upcoming_examinations": ExaminationSerializer(
                    Examination.objects.select_related("subject", "semester").filter(
                        subject__course_id=student.course_id
                    )[:5],
                    many=True,
                ).data,
                "latest_announcements": active_announcements,
                "upcoming_events": upcoming_events,
            }
        )


class DepartmentViewSet(viewsets.ModelViewSet):
    serializer_class = DepartmentSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = Department.objects.annotate(
            student_count=Count("students", distinct=True),
            faculty_count=Count("faculty_members", distinct=True),
            course_count=Count("courses", distinct=True),
        ).order_by("department_id")
        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(
                Q(department_name__icontains=search) | Q(department_code__icontains=search)
            )
        return qs


class AcademicYearViewSet(viewsets.ModelViewSet):
    queryset = AcademicYear.objects.all()
    serializer_class = AcademicYearSerializer
    permission_classes = [IsAdminOrReadOnly]


class SemesterViewSet(viewsets.ModelViewSet):
    serializer_class = SemesterSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = Semester.objects.select_related("academic_year").all()
        academic_year = self.request.query_params.get("academic_year")
        if academic_year:
            qs = qs.filter(academic_year_id=academic_year)
        return qs


class CourseViewSet(viewsets.ModelViewSet):
    serializer_class = CourseSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = Course.objects.select_related("department").all()
        department = self.request.query_params.get("department")
        search = self.request.query_params.get("search")
        if department:
            qs = qs.filter(department_id=department)
        if search:
            qs = qs.filter(Q(course_name__icontains=search) | Q(course_code__icontains=search))
        return qs


class StudentViewSet(viewsets.ModelViewSet):
    serializer_class = StudentSerializer
    permission_classes = [IsAdminOrReadOwn]

    def get_queryset(self):
        user = self.request.user
        qs = Student.objects.select_related("department", "course").all()

        if user.role == "Student":
            qs = qs.filter(student_id=user.student_id)
        elif user.role == "Faculty":
            course_ids = FacultySubject.objects.filter(faculty_id=user.faculty_id).values_list(
                "subject__course_id", flat=True
            )
            qs = qs.filter(course_id__in=course_ids).distinct()

        search = self.request.query_params.get("search")
        department = self.request.query_params.get("department")
        course = self.request.query_params.get("course")
        admission_year = self.request.query_params.get("admission_year")
        ordering = self.request.query_params.get("ordering")

        if search:
            qs = qs.filter(
                Q(roll_number__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(email__icontains=search)
            )
        if department:
            qs = qs.filter(department_id=department)
        if course:
            qs = qs.filter(course_id=course)
        if admission_year:
            qs = qs.filter(admission_year=admission_year)

        allowed_ordering = {
            "student_id",
            "-student_id",
            "roll_number",
            "-roll_number",
            "first_name",
            "-first_name",
            "admission_year",
            "-admission_year",
        }
        if ordering in allowed_ordering:
            qs = qs.order_by(ordering)
        return qs

    @action(detail=False, methods=["get"], url_path="export-csv")
    def export_csv(self, request):
        if request.user.role != "Admin":
            raise exceptions.PermissionDenied("Only administrators can export student records.")
        qs = self.get_queryset()
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="students_export.csv"'
        writer = csv.writer(response)
        writer.writerow(
            [
                "Roll Number",
                "First Name",
                "Last Name",
                "Email",
                "Phone",
                "Date of Birth",
                "Gender",
                "Address",
                "Department",
                "Course",
                "Admission Date",
                "Admission Year",
            ]
        )
        for s in qs:
            writer.writerow(
                [
                    s.roll_number,
                    s.first_name,
                    s.last_name,
                    s.email or "",
                    s.phone or "",
                    s.date_of_birth or "",
                    s.gender or "",
                    s.address or "",
                    s.department.department_name if s.department else "",
                    s.course.course_name if s.course else "",
                    s.admission_date or "",
                    s.admission_year or "",
                ]
            )
        return response


class FacultyViewSet(viewsets.ModelViewSet):
    serializer_class = FacultySerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = Faculty.objects.select_related("department").prefetch_related(
            "assigned_subjects__subject",
            "assigned_subjects__semester",
            "assigned_subjects__academic_year",
        ).all()
        search = self.request.query_params.get("search")
        department = self.request.query_params.get("department")
        if search:
            qs = qs.filter(
                Q(faculty_name__icontains=search)
                | Q(email__icontains=search)
                | Q(designation__icontains=search)
            )
        if department:
            qs = qs.filter(department_id=department)
        return qs


class SubjectViewSet(viewsets.ModelViewSet):
    serializer_class = SubjectSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = Subject.objects.select_related("course", "semester").all()
        course = self.request.query_params.get("course")
        semester = self.request.query_params.get("semester")
        search = self.request.query_params.get("search")
        if course:
            qs = qs.filter(course_id=course)
        if semester:
            qs = qs.filter(semester_id=semester)
        if search:
            qs = qs.filter(Q(subject_name__icontains=search) | Q(subject_code__icontains=search))
        return qs


class EnrollmentViewSet(viewsets.ModelViewSet):
    serializer_class = EnrollmentSerializer
    permission_classes = [IsAdminOrReadOwn]

    def get_queryset(self):
        user = self.request.user
        qs = Enrollment.objects.select_related(
            "student", "course", "academic_year", "semester"
        ).all()
        if user.role == "Student":
            qs = qs.filter(student_id=user.student_id)
        elif user.role == "Faculty":
            course_ids = FacultySubject.objects.filter(faculty_id=user.faculty_id).values_list(
                "subject__course_id", flat=True
            )
            qs = qs.filter(course_id__in=course_ids).distinct()

        student = self.request.query_params.get("student")
        course = self.request.query_params.get("course")
        academic_year = self.request.query_params.get("academic_year")
        semester = self.request.query_params.get("semester")
        status_param = self.request.query_params.get("status")
        if student:
            qs = qs.filter(student_id=student)
        if course:
            qs = qs.filter(course_id=course)
        if academic_year:
            qs = qs.filter(academic_year_id=academic_year)
        if semester:
            qs = qs.filter(semester_id=semester)
        if status_param:
            qs = qs.filter(status=status_param)
        return qs


class FacultySubjectViewSet(viewsets.ModelViewSet):
    serializer_class = FacultySubjectSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        qs = FacultySubject.objects.select_related(
            "faculty", "subject", "academic_year", "semester"
        ).all()
        if user.role == "Faculty" and self.request.query_params.get("mine") == "true":
            qs = qs.filter(faculty_id=user.faculty_id)
        faculty = self.request.query_params.get("faculty")
        subject = self.request.query_params.get("subject")
        if faculty:
            qs = qs.filter(faculty_id=faculty)
        if subject:
            qs = qs.filter(subject_id=subject)
        return qs


class TimetableViewSet(viewsets.ModelViewSet):
    serializer_class = TimetableSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        qs = Timetable.objects.select_related(
            "faculty_subject__faculty",
            "faculty_subject__subject",
            "faculty_subject__subject__course",
            "faculty_subject__semester",
        ).all()
        if user.role == "Student" and user.student:
            qs = qs.filter(faculty_subject__subject__course_id=user.student.course_id)

        faculty = self.request.query_params.get("faculty")
        day_of_week = self.request.query_params.get("day_of_week")
        course = self.request.query_params.get("course")
        if faculty:
            qs = qs.filter(faculty_subject__faculty_id=faculty)
        if day_of_week:
            qs = qs.filter(day_of_week=day_of_week)
        if course:
            qs = qs.filter(faculty_subject__subject__course_id=course)
        return qs


class AttendanceViewSet(viewsets.ModelViewSet):
    serializer_class = AttendanceSerializer
    permission_classes = [IsAdminOrFacultyWriteReadAll]

    def get_queryset(self):
        user = self.request.user
        qs = Attendance.objects.select_related(
            "student", "subject", "faculty"
        ).all()
        if user.role == "Student":
            qs = qs.filter(student_id=user.student_id)
        elif user.role == "Faculty":
            subject_ids = FacultySubject.objects.filter(faculty_id=user.faculty_id).values_list(
                "subject_id", flat=True
            )
            qs = qs.filter(subject_id__in=subject_ids)

        student = self.request.query_params.get("student")
        subject = self.request.query_params.get("subject")
        attendance_date = self.request.query_params.get("attendance_date")
        department = self.request.query_params.get("department")
        course = self.request.query_params.get("course")
        search = self.request.query_params.get("search")

        if student:
            qs = qs.filter(student_id=student)
        if subject:
            qs = qs.filter(subject_id=subject)
        if attendance_date:
            qs = qs.filter(attendance_date=attendance_date)
        if department:
            qs = qs.filter(student__department_id=department)
        if course:
            qs = qs.filter(student__course_id=course)
        if search:
            qs = qs.filter(
                Q(student__first_name__icontains=search)
                | Q(student__last_name__icontains=search)
                | Q(student__roll_number__icontains=search)
            )
        return qs

    def _verify_faculty_subject_access(self, user, subject_id):
        if user.role == "Faculty":
            if not user.faculty_id or not FacultySubject.objects.filter(
                faculty_id=user.faculty_id, subject_id=subject_id
            ).exists():
                raise exceptions.PermissionDenied(
                    "You can only manage attendance for subjects assigned to you."
                )

    def create(self, request, *args, **kwargs):
        if request.user.role == "Faculty":
            self._verify_faculty_subject_access(request.user, request.data.get("subject"))
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        subject = serializer.validated_data.get("subject")
        self._verify_faculty_subject_access(self.request.user, subject.subject_id if subject else None)
        faculty = serializer.validated_data.get("faculty")
        if self.request.user.role == "Faculty" and not faculty:
            faculty = self.request.user.faculty
        serializer.save(faculty=faculty)

    def perform_update(self, serializer):
        subject = serializer.validated_data.get("subject", serializer.instance.subject)
        self._verify_faculty_subject_access(self.request.user, subject.subject_id if subject else None)
        serializer.save()

    @action(detail=False, methods=["post"], url_path="bulk")
    def bulk_mark(self, request):
        user = request.user
        if user.role not in ("Admin", "Faculty"):
            raise exceptions.PermissionDenied("Not authorized to mark attendance.")

        subject_id = request.data.get("subject_id")
        attendance_date = request.data.get("attendance_date")
        records = request.data.get("records", [])
        if not subject_id or not attendance_date or not isinstance(records, list):
            return Response(
                {"detail": "subject_id, attendance_date, and records list are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        self._verify_faculty_subject_access(user, subject_id)
        faculty_id = request.data.get("faculty_id") or user.faculty_id

        saved = []
        with transaction.atomic():
            for item in records:
                student_id = item.get("student_id")
                att_status = item.get("status")
                if att_status not in ("Present", "Absent", "Late"):
                    return Response(
                        {"detail": f"Invalid attendance status: {att_status}"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                obj, _ = Attendance.objects.update_or_create(
                    student_id=student_id,
                    subject_id=subject_id,
                    attendance_date=attendance_date,
                    defaults={"status": att_status, "faculty_id": faculty_id},
                )
                saved.append(obj)
        return Response({"saved_count": len(saved), "records": AttendanceSerializer(saved, many=True).data})

    @action(detail=False, methods=["get"], url_path="report")
    def report(self, request):
        qs = self.get_queryset()
        grouped = {}
        for rec in qs:
            key = (rec.student_id, rec.subject_id)
            if key not in grouped:
                grouped[key] = {
                    "student_id": rec.student_id,
                    "roll_number": rec.student.roll_number if rec.student else None,
                    "student_name": f"{rec.student.first_name} {rec.student.last_name}".strip() if rec.student else None,
                    "subject_id": rec.subject_id,
                    "subject_name": rec.subject.subject_name if rec.subject else None,
                    "subject_code": rec.subject.subject_code if rec.subject else None,
                    "present": 0,
                    "absent": 0,
                    "late": 0,
                    "total": 0,
                }
            grouped[key]["total"] += 1
            if rec.status == "Present":
                grouped[key]["present"] += 1
            elif rec.status == "Absent":
                grouped[key]["absent"] += 1
            elif rec.status == "Late":
                grouped[key]["late"] += 1

        report_rows = []
        for row in grouped.values():
            attended = row["present"] + row["late"]
            row["percentage"] = round((attended / row["total"]) * 100, 2) if row["total"] else 0.0
            report_rows.append(row)
        return Response({"results": report_rows})


class ExaminationViewSet(viewsets.ModelViewSet):
    serializer_class = ExaminationSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        qs = Examination.objects.select_related("subject", "subject__course", "semester").all()
        if user.role == "Student" and user.student:
            qs = qs.filter(subject__course_id=user.student.course_id)
        elif user.role == "Faculty":
            subject_ids = FacultySubject.objects.filter(faculty_id=user.faculty_id).values_list(
                "subject_id", flat=True
            )
            if self.request.query_params.get("mine") == "true":
                qs = qs.filter(subject_id__in=subject_ids)
        subject = self.request.query_params.get("subject")
        semester = self.request.query_params.get("semester")
        if subject:
            qs = qs.filter(subject_id=subject)
        if semester:
            qs = qs.filter(semester_id=semester)
        return qs


class MarksViewSet(viewsets.ModelViewSet):
    serializer_class = MarksSerializer
    permission_classes = [IsAdminOrFacultyWriteReadAll]

    def get_queryset(self):
        user = self.request.user
        qs = Marks.objects.select_related(
            "student", "examination", "examination__subject"
        ).all()
        if user.role == "Student":
            qs = qs.filter(student_id=user.student_id)
        elif user.role == "Faculty":
            subject_ids = FacultySubject.objects.filter(faculty_id=user.faculty_id).values_list(
                "subject_id", flat=True
            )
            qs = qs.filter(examination__subject_id__in=subject_ids)

        student = self.request.query_params.get("student")
        examination = self.request.query_params.get("examination")
        search = self.request.query_params.get("search")
        if student:
            qs = qs.filter(student_id=student)
        if examination:
            qs = qs.filter(examination_id=examination)
        if search:
            qs = qs.filter(
                Q(student__first_name__icontains=search)
                | Q(student__last_name__icontains=search)
                | Q(student__roll_number__icontains=search)
            )
        return qs

    def _verify_faculty_exam_access(self, user, examination):
        if user.role == "Faculty":
            if not examination or not user.faculty_id or not FacultySubject.objects.filter(
                faculty_id=user.faculty_id, subject_id=examination.subject_id
            ).exists():
                raise exceptions.PermissionDenied(
                    "You can only enter or edit marks for subjects assigned to you."
                )

    def create(self, request, *args, **kwargs):
        if request.user.role == "Faculty":
            exam_id = request.data.get("examination")
            exam = Examination.objects.filter(examination_id=exam_id).first() if exam_id else None
            self._verify_faculty_exam_access(request.user, exam)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        self._verify_faculty_exam_access(self.request.user, serializer.validated_data.get("examination"))
        serializer.save()

    def perform_update(self, serializer):
        exam = serializer.validated_data.get("examination", serializer.instance.examination)
        self._verify_faculty_exam_access(self.request.user, exam)
        serializer.save()


class FeeStructureViewSet(viewsets.ModelViewSet):
    serializer_class = FeeStructureSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = FeeStructure.objects.select_related("course", "academic_year", "semester").all()
        course = self.request.query_params.get("course")
        if course:
            qs = qs.filter(course_id=course)
        return qs


class PaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [IsAdminOrReadOwn]

    def get_queryset(self):
        user = self.request.user
        if user.role == "Faculty":
            raise exceptions.PermissionDenied("Faculty accounts cannot access student financial records.")
        qs = Payment.objects.select_related(
            "student",
            "fee_structure",
            "fee_structure__course",
            "fee_structure__academic_year",
            "fee_structure__semester",
        ).all()
        if user.role == "Student":
            qs = qs.filter(student_id=user.student_id)

        student = self.request.query_params.get("student")
        payment_method = self.request.query_params.get("payment_method")
        payment_status = self.request.query_params.get("payment_status")
        search = self.request.query_params.get("search")
        if student:
            qs = qs.filter(student_id=student)
        if payment_method:
            qs = qs.filter(payment_method__iexact=payment_method)
        if payment_status:
            qs = qs.filter(payment_status__iexact=payment_status)
        if search:
            qs = qs.filter(
                Q(student__first_name__icontains=search)
                | Q(student__last_name__icontains=search)
                | Q(student__roll_number__icontains=search)
            )
        return qs


@api_view(["GET"])
def student_fee_summary_view(request):
    user = request.user
    if user.role == "Faculty":
        raise exceptions.PermissionDenied("Faculty accounts cannot access student financial summaries.")
    if user.role == "Student":
        qs = Student.objects.select_related("department", "course").filter(student_id=user.student_id)
    else:
        qs = Student.objects.select_related("department", "course").all()
        student_id = request.query_params.get("student")
        if student_id:
            qs = qs.filter(student_id=student_id)
    return Response({"results": _compute_student_fee_summary(qs)})


class UserViewSet(viewsets.ModelViewSet):
    serializer_class = UserSerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        qs = User.objects.select_related("student", "faculty").all()
        role = self.request.query_params.get("role")
        search = self.request.query_params.get("search")
        if role:
            qs = qs.filter(role=role)
        if search:
            qs = qs.filter(Q(username__icontains=search) | Q(email__icontains=search))
        return qs


class AnnouncementViewSet(viewsets.ModelViewSet):
    serializer_class = AnnouncementSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = Announcement.objects.all()
        active = self.request.query_params.get("active")
        if active == "true":
            today = datetime.date.today()
            qs = qs.filter(Q(expiry_date__isnull=True) | Q(expiry_date__gte=today))
        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(Q(title__icontains=search) | Q(description__icontains=search))
        return qs


class LibraryBookViewSet(viewsets.ModelViewSet):
    serializer_class = LibraryBookSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = LibraryBook.objects.all()
        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(
                Q(book_title__icontains=search)
                | Q(author__icontains=search)
                | Q(isbn__icontains=search)
                | Q(publisher__icontains=search)
            )
        return qs


class BookIssueViewSet(viewsets.ModelViewSet):
    serializer_class = BookIssueSerializer
    permission_classes = [IsAdminOrReadOwn]

    def get_queryset(self):
        user = self.request.user
        if user.role == "Faculty":
            raise exceptions.PermissionDenied("Faculty accounts do not manage student book issues.")
        qs = BookIssue.objects.select_related("book", "student").all()
        if user.role == "Student":
            qs = qs.filter(student_id=user.student_id)
        status_filter = self.request.query_params.get("status")
        if status_filter == "issued":
            qs = qs.filter(return_date__isnull=True)
        elif status_filter == "returned":
            qs = qs.filter(return_date__isnull=False)
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            book = LibraryBook.objects.select_for_update().get(
                book_id=serializer.validated_data["book"].book_id
            )
            if book.available_copies <= 0:
                return Response(
                    {"detail": "No available copies left to issue."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            issue = serializer.save()
            if issue.return_date is None:
                book.available_copies = F("available_copies") - 1
                book.save(update_fields=["available_copies"])
        book.refresh_from_db()
        return Response(self.get_serializer(issue).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="return")
    def return_book(self, request, pk=None):
        if request.user.role != "Admin":
            raise exceptions.PermissionDenied("Only administrators can record book returns.")
        with transaction.atomic():
            issue = BookIssue.objects.select_for_update().select_related("book").filter(issue_id=pk).first()
            if not issue:
                return Response({"detail": "Book issue record not found."}, status=status.HTTP_404_NOT_FOUND)
            if issue.return_date is not None:
                return Response(
                    {"detail": "This book has already been returned."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            return_date = request.data.get("return_date") or datetime.date.today()
            if isinstance(return_date, str):
                return_date = datetime.date.fromisoformat(return_date)
            if return_date < issue.issue_date:
                return Response(
                    {"detail": "Return date cannot be earlier than issue date."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            issue.return_date = return_date
            issue.save(update_fields=["return_date"])
            book = LibraryBook.objects.select_for_update().get(book_id=issue.book_id)
            if book.available_copies < book.total_copies:
                book.available_copies += 1
                book.save(update_fields=["available_copies"])
        return Response(self.get_serializer(issue).data)


class EventViewSet(viewsets.ModelViewSet):
    serializer_class = EventSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = Event.objects.all()
        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(Q(event_name__icontains=search) | Q(venue__icontains=search))
        return qs
