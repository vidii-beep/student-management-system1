# CampusCore — School / College Management System Deployment Guide

## 1. Project Overview

**CampusCore** is a full-stack, role-based School & College Management System built directly around the 20-table PostgreSQL schema in `student management.sql`. It provides separate, backend-enforced workspaces for **Admin**, **Faculty**, and **Student** roles, covering admissions, academic governance, enrollments, timetables, attendance tracking, examinations & grading, fee structures & payments, library circulation, announcements, and campus events.

## 2. Database Structure

The system maps 1:1 to all **20 PostgreSQL tables** in `student management.sql`:

| # | Table | Primary Key | Key Relationships & Purpose |
|---|-------|-------------|-----------------------------|
| 1 | `departments` | `department_id` | Academic departments (`COMP`, `IT`, `EXTC`, `MECH`, `CIVIL`) |
| 2 | `academic_years` | `academic_year_id` | Academic session ranges (`2025-26`, `2026-27`) |
| 3 | `semesters` | `semester_id` | Semesters `1..12` linked to `academic_years` |
| 4 | `courses` | `course_id` | Degree courses linked to `departments` |
| 5 | `students` | `student_id` | Student profiles (`roll_number`, `department_id`, `course_id`) |
| 6 | `faculty` | `faculty_id` | Faculty directory linked to `departments` |
| 7 | `subjects` | `subject_id` | Course subjects linked to `courses` & `semesters` |
| 8 | `enrollments` | `enrollment_id` | Student course/year/semester registrations |
| 9 | `faculty_subjects` | `faculty_subject_id` | Faculty-to-subject teaching assignments |
| 10 | `timetable` | `timetable_id` | Weekly lecture slots linked to `faculty_subjects` |
| 11 | `attendance` | `attendance_id` | Daily student status (`Present`, `Absent`, `Late`) |
| 12 | `examinations` | `examination_id` | Assessments linked to `subjects` & `semesters` |
| 13 | `marks` | `marks_id` | Student exam scores (`<= total_marks`) and grades |
| 14 | `fee_structures` | `fee_structure_id` | Course + year + semester tuition totals |
| 15 | `payments` | `payment_id` | Fee payments linked to `students` & `fee_structures` |
| 16 | `users` | `user_id` | Auth accounts (`Admin`, `Faculty`, `Student`) with PBKDF2 `password_hash` |
| 17 | `announcements` | `announcement_id` | Published & expiring campus notices |
| 18 | `library_books` | `book_id` | Book inventory (`total_copies`, `available_copies`) |
| 19 | `book_issues` | `issue_id` | Borrowed/returned book circulation records |
| 20 | `events` | `event_id` | Campus events with dates and venues |

See `schema_notes.md` for optional future SQL trigger/constraint recommendations.

## 3. Technology Stack

- **Database:** PostgreSQL 15+ (`psycopg[binary]` driver)
- **Backend:** Python 3.12+ / Django 6 + Django REST Framework + `django-cors-headers` + `PyJWT` + `WhiteNoise` + `Gunicorn`
- **Frontend:** React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + Recharts + Lucide Icons + React Router v7
- **Frontend Hosting:** Vercel (SPA routing configured in `frontend/vercel.json`)
- **Backend & PostgreSQL Hosting:** Render / Railway / Fly.io / Supabase / Neon

## 4. Installation

### Prerequisites
- Python 3.12+
- Node.js 20+ and npm
- PostgreSQL 15+ (local or managed cloud PostgreSQL)

### Clone / Open Repository
```bash
cd student-management-system
```

## 5. PostgreSQL Configuration

1. Create a PostgreSQL database (for example, `student_management`):
```sql
CREATE DATABASE student_management;
```
2. You have two clean options to initialize tables:
   - **Option A (Recommended — Django Migrations):** Run `python manage.py migrate` in `backend/`, then `python manage.py seed_sample_data --with-demo-accounts` to populate the exact sample records from `student management.sql`.
   - **Option B (Direct SQL Load):** Run `psql -U postgres -d student_management -f "student management.sql"` first, then run `python manage.py migrate --fake-initial` in `backend/`. Note: Do **not** use the placeholder `DJANGO_ACCOUNT_REQUIRED` row as a login credential; always run `python manage.py create_admin` afterward.

## 6. Backend Setup

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` with your PostgreSQL credentials and strong secret key.

## 7. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
```

Edit `frontend/.env` to point `VITE_API_BASE_URL` to your backend URL (e.g. `http://127.0.0.1:8000/api` locally or `https://your-backend.onrender.com/api` in production).

## 8. Environment Variables

### Backend (`backend/.env`)
| Variable | Description | Example |
|----------|-------------|---------|
| `DJANGO_SECRET_KEY` | Django & JWT signing key | `<random-64-char-string>` |
| `DJANGO_DEBUG` | Debug mode (`False` in production) | `False` |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated hostnames | `localhost,127.0.0.1,api.example.com` |
| `DATABASE_URL` | Full PostgreSQL URI (overrides `DB_*`) | `postgresql://user:pass@host:5432/student_management` |
| `DB_NAME` / `DB_USER` / `DB_PASSWORD` / `DB_HOST` / `DB_PORT` | Individual PostgreSQL settings | `student_management` / `postgres` / ... |
| `USE_SQLITE_FALLBACK` | Dev-only fallback if Postgres is absent | `False` |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origins | `http://localhost:5173,https://your-app.vercel.app` |
| `JWT_ACCESS_MINUTES` | Access token lifetime (minutes) | `60` |
| `JWT_REFRESH_DAYS` | Refresh token lifetime (days) | `7` |

### Frontend (`frontend/.env` and Vercel Environment Variables)
| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | Backend REST API base URL (no trailing slash) | `https://your-api.onrender.com/api` |
| `VITE_DEMO_MODE` | Enable local browser sandbox mode (`false` in production) | `false` |

> **Security Note:** Never add PostgreSQL credentials, `DATABASE_URL`, or `DJANGO_SECRET_KEY` to `frontend/.env` or Vercel frontend environment variables.

## 9. Demo Mode

- **When `VITE_DEMO_MODE=true` (or toggled on the Login page):**
  - Uses the exact sample dataset from `student management.sql` persisted locally in browser `localStorage`.
  - All dashboards, charts, search, filtering, attendance marking, grading, fee balances, and library issue/return workflows run locally.
  - A prominent top banner clearly identifies Demo Mode and provides a **Reset Demo Data** button.
- **When `VITE_DEMO_MODE=false` (Default):**
  - Communicates exclusively with the Django REST API and PostgreSQL.
  - No fake data is injected; empty database tables display clean empty states, and network/API errors display actionable alerts.

## 10. Running Locally

### Running Migrations
```bash
cd backend
python manage.py migrate
```

### Seeding Sample Data (Optional)
```bash
python manage.py seed_sample_data --with-demo-accounts
```
*(Demo credentials seeded when `--with-demo-accounts` is passed: Admin `admin` / `Admin@12345`, Faculty `amit.joshi` / `Faculty@12345`, Student `rahul.sharma` / `Student@12345`.)*

### Creating Admin Accounts
```bash
python manage.py create_admin --username principal --email principal@college.edu --password "StrongPassword123!"
```

### Starting the Application
Terminal 1 (Backend):
```bash
cd backend
python manage.py runserver 127.0.0.1:8000
```
Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```
Open `http://127.0.0.1:5173` in your browser.

## 11. Production Build

```bash
cd frontend
npm run build
```
Outputs optimized static assets into `frontend/dist/`.

## 12. GitHub Setup

```bash
git init
git add .
git commit -m "Initial CampusCore School/College Management System"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
Ensure `.env`, `db.sqlite3`, `.venv/`, `node_modules/`, and `dist/` are excluded via `.gitignore`.

## 13. Vercel Deployment (Frontend)

Vercel hosts the React SPA frontend cleanly while communicating with your separately deployed Django + PostgreSQL backend:

1. Push the repository to GitHub.
2. In **Vercel Dashboard → Add New Project**, import your repository.
3. Set **Root Directory** to `frontend`.
4. Set **Framework Preset** to `Vite`.
5. Build Command: `npm run build` | Output Directory: `dist`.
6. Add Vercel Environment Variables:
   - `VITE_API_BASE_URL` = `https://<your-deployed-backend-domain>/api`
   - `VITE_DEMO_MODE` = `false` (or `true` if deploying a standalone preview without a backend)
7. `frontend/vercel.json` is pre-configured with SPA rewrites so direct URL visits (e.g. `/students`, `/attendance`, `/fees`) resolve cleanly without 404s.

## 14. Backend & PostgreSQL Deployment

Because Vercel serverless does not host long-lived stateful PostgreSQL databases or traditional Django servers seamlessly:

1. **Provision PostgreSQL** on **Render PostgreSQL**, **Railway**, **Neon**, or **Supabase**.
2. **Deploy `backend/`** as a Web Service on **Render** or **Railway**:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt && python manage.py migrate`
   - **Start Command:** `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`
3. Set backend environment variables (`DJANGO_SECRET_KEY`, `DJANGO_DEBUG=False`, `DJANGO_ALLOWED_HOSTS`, `DATABASE_URL`, `CORS_ALLOWED_ORIGINS=https://<your-vercel-app>.vercel.app`).
4. Run `python manage.py create_admin ...` once via the host shell to create your production Admin account.

## 15. Future Maintenance & Troubleshooting

- **CORS Errors on Vercel:** Verify `CORS_ALLOWED_ORIGINS` in backend environment variables matches the exact `https://...vercel.app` URL (no trailing slash).
- **401 Unauthorized / Session Expired:** Access tokens expire after `JWT_ACCESS_MINUTES` (default 60m) and automatically refresh using the refresh token. Signing out and back in issues fresh tokens.
- **Placeholder Hash Login Fails:** Accounts with `password_hash = 'DJANGO_ACCOUNT_REQUIRED'` are intentionally rejected. Run `create_admin` or update the user via the Admin Users page to assign a real PBKDF2 password hash.
- **Database Connection Refused:** Confirm PostgreSQL is running, `DATABASE_URL` / `DB_*` credentials are accurate, and SSL settings (`?sslmode=require` on managed cloud Postgres) are included in `DATABASE_URL`.
