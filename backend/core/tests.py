import datetime
from decimal import Decimal
from django.contrib.auth.hashers import make_password
from django.core.management import call_command
from rest_framework import status
from rest_framework.test import APITestCase

from core.models import (
    Attendance,
    BookIssue,
    Department,
    LibraryBook,
    Marks,
    User,
)


class StudentManagementAPITests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_sample_data", with_demo_accounts=True)
        # Also create an unactivated placeholder user matching SQL seed comment
        User.objects.create(
            username="placeholder_admin",
            email="placeholder@example.com",
            password_hash="DJANGO_ACCOUNT_REQUIRED",
            role="Admin",
        )

    def _login(self, username, password):
        res = self.client.post(
            "/api/auth/login/",
            {"username": username, "password": password},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK, res.data)
        return res.data["tokens"]["access"]

    def _auth(self, token):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    def test_placeholder_password_hash_rejected(self):
        res = self.client.post(
            "/api/auth/login/",
            {"username": "placeholder_admin", "password": "DJANGO_ACCOUNT_REQUIRED"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_auth_login_refresh_and_me(self):
        res = self.client.post(
            "/api/auth/login/",
            {"username": "admin", "password": "Admin@12345"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertNotIn("password_hash", res.data["user"])
        access = res.data["tokens"]["access"]
        refresh = res.data["tokens"]["refresh"]

        self._auth(access)
        me_res = self.client.get("/api/auth/me/")
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data["user"]["role"], "Admin")

        self.client.credentials()
        ref_res = self.client.post("/api/auth/refresh/", {"refresh": refresh}, format="json")
        self.assertEqual(ref_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", ref_res.data["tokens"])

    def test_admin_dashboard_and_crud(self):
        token = self._login("admin", "Admin@12345")
        self._auth(token)

        dash = self.client.get("/api/dashboard/summary/")
        self.assertEqual(dash.status_code, status.HTTP_200_OK)
        self.assertEqual(dash.data["stats"]["total_students"], 6)
        self.assertEqual(dash.data["stats"]["total_faculty"], 5)
        self.assertEqual(dash.data["stats"]["total_departments"], 5)
        self.assertEqual(dash.data["stats"]["total_fee_collection"], 250000.0)

        # Create Department
        dept_res = self.client.post(
            "/api/departments/",
            {"department_name": "Artificial Intelligence", "department_code": "AI", "description": "AI Dept"},
            format="json",
        )
        self.assertEqual(dept_res.status_code, status.HTTP_201_CREATED)
        dept_id = dept_res.data["department_id"]

        # Update Department
        patch_res = self.client.patch(
            f"/api/departments/{dept_id}/",
            {"description": "AI & Data Science"},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data["description"], "AI & Data Science")

        # Delete Department
        del_res = self.client.delete(f"/api/departments/{dept_id}/")
        self.assertEqual(del_res.status_code, status.HTTP_204_NO_CONTENT)

    def test_student_rbac_isolation(self):
        token = self._login("rahul.sharma", "Student@12345")
        self._auth(token)

        # Student sees only own student record
        stu_res = self.client.get("/api/students/")
        self.assertEqual(stu_res.status_code, status.HTTP_200_OK)
        self.assertEqual(stu_res.data["count"], 1)
        self.assertEqual(stu_res.data["results"][0]["roll_number"], "STU001")

        # Student cannot create a department or view users
        self.assertEqual(
            self.client.post("/api/departments/", {"department_name": "Hack"}, format="json").status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(self.client.get("/api/users/").status_code, status.HTTP_403_FORBIDDEN)

        # Student sees only own payments
        pay_res = self.client.get("/api/payments/")
        self.assertEqual(pay_res.status_code, status.HTTP_200_OK)
        for row in pay_res.data["results"]:
            self.assertEqual(row["student"], 1)

    def test_faculty_rbac_and_subject_scoping(self):
        token = self._login("amit.joshi", "Faculty@12345")
        self._auth(token)

        # Faculty cannot access student payments or user management
        self.assertEqual(self.client.get("/api/payments/").status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.get("/api/users/").status_code, status.HTTP_403_FORBIDDEN)

        # Faculty 1 IS assigned to subject 1 (DBMS), NOT subject 4 (Web Dev)
        ok_att = self.client.post(
            "/api/attendance/bulk/",
            {
                "subject_id": 1,
                "attendance_date": "2026-12-09",
                "records": [{"student_id": 1, "status": "Present"}],
            },
            format="json",
        )
        self.assertEqual(ok_att.status_code, status.HTTP_200_OK)

        denied_att = self.client.post(
            "/api/attendance/bulk/",
            {
                "subject_id": 4,
                "attendance_date": "2026-12-09",
                "records": [{"student_id": 2, "status": "Absent"}],
            },
            format="json",
        )
        self.assertEqual(denied_att.status_code, status.HTTP_403_FORBIDDEN)

        # Faculty cannot enter marks for examination 4 (Web Dev, subject 4)
        denied_marks = self.client.post(
            "/api/marks/",
            {"student": 2, "examination": 4, "marks_obtained": "25.00"},
            format="json",
        )
        self.assertEqual(denied_marks.status_code, status.HTTP_403_FORBIDDEN)

    def test_marks_validation_exceeding_total_and_grade_calc(self):
        token = self._login("admin", "Admin@12345")
        self._auth(token)

        # Exam 1 has total_marks = 30.00 -> 35.00 should fail
        bad = self.client.post(
            "/api/marks/",
            {"student": 2, "examination": 1, "marks_obtained": "35.00"},
            format="json",
        )
        self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)

        # Valid score 28/30 = 93.33% -> A+
        good = self.client.post(
            "/api/marks/",
            {"student": 2, "examination": 1, "marks_obtained": "28.00"},
            format="json",
        )
        self.assertEqual(good.status_code, status.HTTP_201_CREATED)
        self.assertEqual(good.data["grade"], "A+")

    def test_library_issue_and_return_integrity(self):
        token = self._login("admin", "Admin@12345")
        self._auth(token)

        book = LibraryBook.objects.create(
            book_title="Clean Code",
            author="Robert C. Martin",
            isbn="9780132350884",
            publisher="Prentice Hall",
            total_copies=1,
            available_copies=1,
        )

        # First issue succeeds and decrements available_copies to 0
        issue_res = self.client.post(
            "/api/book-issues/",
            {
                "book": book.book_id,
                "student": 1,
                "issue_date": "2026-12-10",
                "due_date": "2026-12-24",
            },
            format="json",
        )
        self.assertEqual(issue_res.status_code, status.HTTP_201_CREATED)
        book.refresh_from_db()
        self.assertEqual(book.available_copies, 0)

        # Second issue fails because 0 copies left
        second_res = self.client.post(
            "/api/book-issues/",
            {
                "book": book.book_id,
                "student": 2,
                "issue_date": "2026-12-10",
                "due_date": "2026-12-24",
            },
            format="json",
        )
        self.assertEqual(second_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Return restores available_copies to 1
        issue_id = issue_res.data["issue_id"]
        ret_res = self.client.post(
            f"/api/book-issues/{issue_id}/return/",
            {"return_date": "2026-12-12"},
            format="json",
        )
        self.assertEqual(ret_res.status_code, status.HTTP_200_OK)
        book.refresh_from_db()
        self.assertEqual(book.available_copies, 1)

        # Double return fails
        dup_ret = self.client.post(f"/api/book-issues/{issue_id}/return/", {}, format="json")
        self.assertEqual(dup_ret.status_code, status.HTTP_400_BAD_REQUEST)

    def test_payment_overpayment_guard_and_fee_summary(self):
        token = self._login("admin", "Admin@12345")
        self._auth(token)

        # Student 1 has fee_structure 1 (85000) and already paid 45000 -> remaining 40000
        bad_pay = self.client.post(
            "/api/payments/",
            {
                "student": 1,
                "fee_structure": 1,
                "amount_paid": "50000.00",
                "payment_method": "UPI",
            },
            format="json",
        )
        self.assertEqual(bad_pay.status_code, status.HTTP_400_BAD_REQUEST)

        ok_pay = self.client.post(
            "/api/payments/",
            {
                "student": 1,
                "fee_structure": 1,
                "amount_paid": "40000.00",
                "payment_method": "UPI",
            },
            format="json",
        )
        self.assertEqual(ok_pay.status_code, status.HTTP_201_CREATED)

        summary = self.client.get("/api/fees/student-summary/?student=1")
        self.assertEqual(summary.status_code, status.HTTP_200_OK)
        self.assertEqual(summary.data["results"][0]["pending_balance"], 0.0)
        self.assertEqual(summary.data["results"][0]["status"], "Paid")
