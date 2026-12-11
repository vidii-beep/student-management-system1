from django.urls import include, path
from rest_framework.routers import DefaultRouter

from core.views import (
    AcademicYearViewSet,
    AnnouncementViewSet,
    AttendanceViewSet,
    BookIssueViewSet,
    ChangePasswordView,
    CourseViewSet,
    DashboardSummaryView,
    DepartmentViewSet,
    EnrollmentViewSet,
    EventViewSet,
    ExaminationViewSet,
    FacultySubjectViewSet,
    FacultyViewSet,
    FeeStructureViewSet,
    LibraryBookViewSet,
    LoginView,
    MarksViewSet,
    MeView,
    PaymentViewSet,
    RefreshTokenView,
    SemesterViewSet,
    StudentViewSet,
    SubjectViewSet,
    TimetableViewSet,
    UserViewSet,
    grading_scale_view,
    health_check,
    student_fee_summary_view,
)

router = DefaultRouter()
router.register("departments", DepartmentViewSet, basename="departments")
router.register("academic-years", AcademicYearViewSet, basename="academic-years")
router.register("semesters", SemesterViewSet, basename="semesters")
router.register("courses", CourseViewSet, basename="courses")
router.register("students", StudentViewSet, basename="students")
router.register("faculty", FacultyViewSet, basename="faculty")
router.register("subjects", SubjectViewSet, basename="subjects")
router.register("enrollments", EnrollmentViewSet, basename="enrollments")
router.register("faculty-subjects", FacultySubjectViewSet, basename="faculty-subjects")
router.register("timetable", TimetableViewSet, basename="timetable")
router.register("attendance", AttendanceViewSet, basename="attendance")
router.register("examinations", ExaminationViewSet, basename="examinations")
router.register("marks", MarksViewSet, basename="marks")
router.register("fee-structures", FeeStructureViewSet, basename="fee-structures")
router.register("payments", PaymentViewSet, basename="payments")
router.register("users", UserViewSet, basename="users")
router.register("announcements", AnnouncementViewSet, basename="announcements")
router.register("library-books", LibraryBookViewSet, basename="library-books")
router.register("book-issues", BookIssueViewSet, basename="book-issues")
router.register("events", EventViewSet, basename="events")

urlpatterns = [
    path("health/", health_check, name="health-check"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/refresh/", RefreshTokenView.as_view(), name="auth-refresh"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("auth/change-password/", ChangePasswordView.as_view(), name="auth-change-password"),
    path("dashboard/summary/", DashboardSummaryView.as_view(), name="dashboard-summary"),
    path("fees/student-summary/", student_fee_summary_view, name="student-fee-summary"),
    path("config/grading-scale/", grading_scale_view, name="grading-scale"),
    path("", include(router.urls)),
]
