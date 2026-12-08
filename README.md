# CampusConnect — Campus Event & Hackathon Management System

A full-stack web application for discovering, creating, and managing campus events, hackathons, workshops, and participant registrations. Built with **FastAPI**, **SQLAlchemy**, **PostgreSQL**, **React**, **TypeScript**, **Tailwind CSS**, and **Firebase Authentication**, with automated testing via **Pytest**, **Vitest**, and **Playwright** and serverless deployment to **AWS Lambda** and **AWS Amplify**.

---

## Table of Contents

- [Features](#features)
- [Architecture & Tech Stack](#architecture--tech-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [API Reference](#api-reference)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)
  - [Option 1: Docker Compose](#option-1-docker-compose)
  - [Option 2: Local Development Setup](#option-2-local-development-setup)
- [Running Tests](#running-tests)
- [CI/CD & Deployment](#cicd--deployment)
- [Contributing](#contributing)

---

## Features

### Role-Based Access Control (RBAC)
- **Students**:
  - Register via email/password or sign in with **Google (Firebase Authentication)**.
  - Browse upcoming events, filter by category (`Hackathon`, `Workshop`, `Seminar`, `Competition`, `Cultural`, `Technical`), and search by title, description, or venue.
  - View separated sections for **My Registrations**, **Available Events**, and **Closed Events**.
  - Register for events (including dynamic custom registration forms) and unregister before the registration deadline, with confirmation prompts and capacity enforcement.
  - Manage personal profile details (`name`, `usn`, `department`, `phone`) and password (password section is hidden for Google-authenticated accounts).
- **Organisers**:
  - Register with organization details; accounts start as pending (`is_approved = false`) and require admin approval before logging in or publishing events.
  - Create and edit events with custom registration fields (`text`, `number`, `select`, `textarea`, required/optional).
  - View participant rosters (including profile details and custom form responses) and export rosters to **CSV**.
- **Admins**:
  - Approve or revoke organiser accounts from the Admin Portal.
  - Full visibility and management across all events and participant rosters.

---

## Architecture & Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS 3.4, React Router DOM 7, Lucide React, Firebase JS SDK 13 |
| **Backend** | Python 3.12, FastAPI 0.115, Uvicorn, SQLAlchemy 2.0, Pydantic 2.9, Alembic, Mangum (AWS Lambda adapter) |
| **Database** | PostgreSQL 18 (Docker / AWS RDS), SQLite (automated testing) |
| **Auth & Security** | JWT (`python-jose`, HS256), `bcrypt` password hashing, Firebase RS256 ID token verification |
| **Testing** | Pytest + FastAPI `TestClient`, Vitest + React Testing Library + jsdom, Playwright E2E (Chromium) |
| **CI/CD & Hosting** | GitHub Actions, Docker & Docker Compose, AWS Lambda (`ap-southeast-2`), AWS Amplify |

---

## Project Structure

```text
campus-event-management/
├── .github/
│   └── workflows/
│       ├── ci-tests.yml             # Backend Pytest, Frontend Vitest/build, Full-stack Playwright E2E
│       ├── deploy-backend.yml       # Packages & deploys FastAPI backend to AWS Lambda
│       └── deploy-frontend.yml      # Builds & deploys Vite frontend to AWS Amplify
├── backend/
│   ├── alembic/                     # Alembic database migration configuration & versions
│   ├── app/
│   │   ├── core/
│   │   │   ├── config.py            # Environment & settings validation
│   │   │   ├── dependencies.py      # JWT auth & role guards (admin, approved organiser)
│   │   │   └── security.py          # Password hashing, JWT helpers, Firebase ID token verification
│   │   ├── database/
│   │   │   └── database.py          # SQLAlchemy engine, SessionLocal, get_db dependency
│   │   ├── models/
│   │   │   ├── user.py              # User ORM model
│   │   │   ├── event.py             # Event ORM model (with JSON custom_fields)
│   │   │   └── registration.py      # EventRegistration ORM model (with JSON custom_responses)
│   │   ├── routers/
│   │   │   ├── auth.py              # /api/auth routes (register, login, google, me, organisers)
│   │   │   └── events.py            # /api/events routes (CRUD, register/unregister, rosters)
│   │   ├── schemas/                 # Pydantic request/response schemas
│   │   └── main.py                  # FastAPI app, startup migrations/seeding, health routes, Mangum handler
│   ├── tests/
│   │   ├── conftest.py              # In-memory SQLite fixtures & TestClient setup
│   │   └── test_api.py              # Auth, RBAC, Google mock, event lifecycle & deadline tests
│   ├── alembic.ini
│   ├── Dockerfile
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── requirements-lambda.txt
│   └── .env.example
├── frontend/
│   ├── e2e/
│   │   └── smoke.spec.ts            # Playwright end-to-end smoke test
│   ├── public/                      # Static icons & favicon
│   ├── src/
│   │   ├── __tests__/               # Vitest unit & component smoke tests
│   │   ├── api/                     # Typed fetch client, auth & events API wrappers
│   │   ├── components/              # AppShell, AuthLayout, EventCard, ProtectedRoute, RoleGuard, UI helpers
│   │   ├── context/                 # AuthContext (session state, login, Google sign-in, logout)
│   │   ├── lib/                     # Firebase initialization & date/status formatting utilities
│   │   ├── pages/                   # Login, Register, StudentDashboard, AdminDashboard, EventDetails, Profile
│   │   ├── types/                   # TypeScript interfaces for auth, events, and registrations
│   │   ├── App.tsx                  # Route definitions & role-based redirects
│   │   └── main.tsx                 # React entry point
│   ├── .env.development             # Dev API base URL
│   ├── .env.production              # Prod API base URL
│   ├── package.json
│   ├── playwright.config.ts
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── vitest.config.ts
├── docker-compose.yml               # Local full backend + PostgreSQL 18 stack
├── docker-compose.dev.yml           # PostgreSQL 18 container only for local dev
├── docker-compose.prod.yml          # Production backend container configuration
├── .env.example                     # Root Docker Compose env example
└── .gitignore
```

---

## Database Schema

1. **`users`**
   - `id` (PK), `name`, `email` (unique, indexed), `hashed_password`, `role` (`student` | `organiser` | `admin`), `is_approved`, `organization_name`, `department`, `phone`, `usn`, `created_at`
2. **`events`**
   - `id` (PK), `title`, `description`, `event_type`, `venue`, `event_date`, `registration_deadline`, `max_participants`, `custom_fields` (JSON), `created_by` (creator user ID), `created_at`
3. **`event_registrations`**
   - `id` (PK), `user_id` (FK -> `users.id`), `event_id` (FK -> `events.id`), `custom_responses` (JSON), `registered_at`

On startup, `backend/app/main.py` runs `Base.metadata.create_all`, applies idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` migrations, and seeds/updates the default admin user.

---

## API Reference

Interactive OpenAPI documentation is available at `/docs` (Swagger UI) and `/redoc` when running the backend locally.

### Health & Diagnostics

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| `GET` | `/` | API status and startup error report | Public |
| `GET` | `/health` | Basic health check | Public |
| `GET` | `/db-health` | Verifies PostgreSQL/database connectivity (`SELECT 1`) | Public |
| `GET` | `/dns-health` | Resolves external & RDS hostnames | Public |

### Authentication & Users (`/api/auth`)

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Register a `student` (auto-approved) or `organiser` (pending approval) | Public |
| `POST` | `/api/auth/login` | OAuth2 form login (`username`, `password`) returning JWT Bearer token | Public |
| `POST` | `/api/auth/google` | Verify Firebase `id_token` and issue JWT (auto-creates student if new) | Public |
| `GET` | `/api/auth/me` | Fetch current authenticated user profile | Bearer Token |
| `PATCH` | `/api/auth/me` | Update profile fields or change password (`current_password` + `new_password`) | Bearer Token |
| `GET` | `/api/auth/organisers` | List organiser accounts (supports `?pending_only=true`) | Admin |
| `PATCH` | `/api/auth/organisers/{user_id}/approve` | Approve or revoke an organiser (`?approved=true\|false`) | Admin |

### Events & Registrations (`/api/events`)

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| `GET` | `/api/events` | List events (supports `q`, `event_type`, `date`, `include_closed`) | Public |
| `POST` | `/api/events` | Create a new event with optional `custom_fields` | Admin / Approved Organiser |
| `GET` | `/api/events/managed` | List events created by the organiser (or all events for admin) | Admin / Approved Organiser |
| `GET` | `/api/events/my-registrations` | List current user's event registrations with event summary | Bearer Token |
| `GET` | `/api/events/{event_id}` | Get event details and current `registered_count` | Public |
| `PATCH` | `/api/events/{event_id}` | Update event details or custom fields | Admin / Event Creator |
| `GET` | `/api/events/{event_id}/registrations` | List registered participants and their `custom_responses` | Admin / Event Creator |
| `POST` | `/api/events/{event_id}/register` | Register for an event with `custom_responses` | Bearer Token |
| `DELETE` | `/api/events/{event_id}/register` | Unregister before the registration deadline | Bearer Token |

---

## Environment Variables

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` for local development:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `ENVIRONMENT` | No | `development` | `development` or `production` (`development` loads `backend/.env`) |
| `DATABASE_URL` | Yes | — | SQLAlchemy DB URL, e.g. `postgresql+psycopg://postgres:password@localhost:5432/campus_db` |
| `SECRET_KEY` | Yes | — | Secret key used to sign JWT access tokens |
| `ALGORITHM` | No | `HS256` | JWT signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | `30` | JWT expiration time in minutes |
| `FIREBASE_PROJECT_ID` | No | `campusconnect-auth-15af9` | Firebase project ID used to validate Google ID tokens |
| `ADMIN_EMAIL` | No | `dhansuyalwar@gmail.com` | Default seeded admin email (override in production) |
| `ADMIN_PASSWORD` | No | `Admin@1234` | Default seeded admin password (override in production) |
| `ADMIN_NAME` | No | `Dhanya S Yalwar` | Default seeded admin display name |

### Root Docker Compose (`.env`)

| Variable | Description |
| --- | --- |
| `POSTGRES_PASSWORD` | Password for the PostgreSQL `postgres` user in `docker-compose.yml` / `docker-compose.dev.yml` |

### Frontend (`frontend/.env.local`)

| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | Backend API base URL (e.g., `http://127.0.0.1:8000` for local dev; `.env.development` and `.env.production` point to Lambda URLs) |

---

## Getting Started

### Prerequisites
- **Python 3.12+**
- **Node.js 20+** (Node 22 recommended for CI parity) & **npm**
- **PostgreSQL 18** or **Docker & Docker Compose**

### Option 1: Docker Compose

1. **Create root and backend environment files:**
   ```bash
   cp .env.example .env
   cp backend/.env.example backend/.env
   ```
   Update `POSTGRES_PASSWORD` in `.env` and match it in `backend/.env` (with host `db` when running `backend` inside Docker Compose):
   ```env
   ENVIRONMENT=development
   DATABASE_URL=postgresql+psycopg://postgres:your_local_password@db:5432/campus_db
   SECRET_KEY=replace_with_a_strong_secret_key
   ```

2. **Start the database and backend API:**
   ```bash
   docker compose up --build
   ```
   The API will be available at `http://localhost:8000` (docs at `http://localhost:8000/docs`).

   *(To run only the PostgreSQL container for local Python development, use `docker compose -f docker-compose.dev.yml up -d` and set `localhost:5432` in `backend/.env`.)*

3. **Start the frontend locally:**
   ```bash
   cd frontend
   echo "VITE_API_BASE_URL=http://127.0.0.1:8000" > .env.local
   npm ci
   npm run dev
   ```
   Open `http://localhost:5173`.

### Option 2: Local Development Setup

#### 1. Backend
```bash
cd backend
python -m venv .venv

# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env with your local DATABASE_URL and SECRET_KEY

uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

#### 2. Frontend
```bash
cd frontend
npm ci
echo "VITE_API_BASE_URL=http://127.0.0.1:8000" > .env.local
npm run dev
```
The frontend runs at `http://localhost:5173` and connects to `http://127.0.0.1:8000`.

---

## Running Tests

### Backend API & Security Tests (Pytest)
Uses an isolated in-memory SQLite database via `backend/tests/conftest.py`:
```bash
cd backend
python -m pytest -v
```

### Frontend Unit, Component & Build Checks (Vitest + Vite)
```bash
cd frontend
npm test
npm run lint
npm run build
```

### Full-Stack End-to-End Tests (Playwright)
Automatically starts the FastAPI backend (backed by `sqlite:///./e2e_test.db`) and Vite frontend dev server, then executes browser flows in Chromium:
```bash
cd frontend
npx playwright install --with-deps chromium
npm run test:e2e
```

---

## CI/CD & Deployment

All workflows live under `.github/workflows/`:

1. **Automated QA (`ci-tests.yml`)** — Triggers on `push` and `pull_request` to `main` and `dev`:
   - `backend-pytest`: Runs `python -m pytest -v` on Python 3.12.
   - `frontend-vitest-and-build`: Runs `npm test` (Vitest) and `npm run build` (`tsc -b && vite build`) on Node 22.
   - `fullstack-playwright-e2e`: Runs `npm run test:e2e` against the live FastAPI + Vite stack in Chromium.

2. **Backend Deployment (`deploy-backend.yml`)** — Triggers on pushes touching `backend/**` on `dev` or `main`:
   - Packages `backend/app` and `manylinux2014_x86_64` Python 3.12 dependencies into `lambda-deploy.zip`.
   - Deploys via `aws lambda update-function-code` (`ap-southeast-2`) to `campusconnect-api-dev` (`dev`) or `campusconnect-api` (`main`).

3. **Frontend Deployment (`deploy-frontend.yml`)** — Triggers on pushes touching `frontend/**` on `dev` or `main`:
   - Builds the Vite bundle with the corresponding Lambda Function URL as `VITE_API_BASE_URL`.
   - Deploys the zipped `dist/` artifact to AWS Amplify (`dev` or `staging` branch).

> **Required GitHub Secrets for Deployments:** `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`.

---

## Contributing

1. Fork the repository and create a feature branch from `main` (e.g., `git checkout -b feature/my-change`).
2. Make your changes and ensure backend tests (`pytest`), frontend tests (`npm test`), and build (`npm run build`) pass.
3. Commit your changes and open a Pull Request against `main`.
