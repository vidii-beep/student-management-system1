# Database Schema Analysis & Recommended Future Improvements

The application uses the exact 20 PostgreSQL tables, primary keys, foreign keys, constraints, and indexes defined in [`student management.sql`](file:///C:/Users/imaad/.gemini/antigravity/scratch/student-management-system/student%20management.sql) without altering or inventing columns.

## Schema Constraints & Integrity Notes

1. **Marks Boundary Validation (`marks.marks_obtained` vs `examinations.total_marks`)**
   - PostgreSQL `CHECK` constraints cannot reference columns in another table.
   - Currently enforced at the Django REST Framework serializer level and frontend validation.
   - **Recommended SQL improvement:** Add a `BEFORE INSERT OR UPDATE` trigger on `marks` in PostgreSQL to guarantee `NEW.marks_obtained <= examinations.total_marks` even for direct SQL writes.

2. **Library Inventory Consistency (`library_books.available_copies` <= `total_copies`)**
   - Currently enforced atomically in `BookIssueViewSet` (`select_for_update()`) and `LibraryBookSerializer`.
   - **Recommended SQL improvement:** Add `CHECK (available_copies <= total_copies)` to `library_books`.

3. **Fee Structure Uniqueness (`fee_structures`)**
   - Currently multiple rows could theoretically exist for the same `(course_id, academic_year_id, semester_id)`.
   - **Recommended SQL improvement:** Add `UNIQUE (course_id, academic_year_id, semester_id)` on `fee_structures` if each course/semester has a single canonical fee plan.

4. **User Role Linkage Integrity (`users`)**
   - Enforced in `UserSerializer` so `Admin` has neither `student_id` nor `faculty_id`, `Student` cannot bind `faculty_id`, and `Faculty` cannot bind `student_id`.
   - **Recommended SQL improvement:** Add a table `CHECK` constraint enforcing mutually exclusive `student_id` and `faculty_id` aligned with `role`.

5. **Cascade / Soft-Delete Policy**
   - All foreign keys default to `PROTECT` (`NO ACTION`), preventing accidental orphan deletion of referenced students, departments, or courses.
   - **Recommended SQL improvement:** Consider `is_active BOOLEAN DEFAULT TRUE` flags on `students`, `faculty`, and `users` for archival rather than hard deletes.
