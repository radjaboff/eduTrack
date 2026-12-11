<div align="center">

# 🎓 EduTrack — Multi-Tenant Learning Center & Academic CRM

**A production-ready, multi-tenant SaaS CRM & LMS platform built for modern training centers, IT academies, and educational institutions.**

[![Java](https://img.shields.io/badge/Java-17-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.5.16-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=111827)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![Nginx](https://img.shields.io/badge/Nginx-Proxy-009639?style=for-the-badge&logo=nginx&logoColor=white)](https://nginx.org/)

<p>
  <img src="https://img.shields.io/badge/Architecture-Multi--Tenant_SaaS-3B82F6?style=flat-square" alt="Multi-Tenant SaaS" />
  <img src="https://img.shields.io/badge/Auth-JWT_%2B_Refresh_Rotation-8B5CF6?style=flat-square&logo=jsonwebtokens&logoColor=white" alt="JWT Auth" />
  <img src="https://img.shields.io/badge/Migrations-Flyway_V1--V11-CC0200?style=flat-square&logo=flyway&logoColor=white" alt="Flyway" />
  <img src="https://img.shields.io/badge/API_Docs-OpenAPI_3_%2F_Swagger-85EA2D?style=flat-square&logo=swagger&logoColor=111827" alt="Swagger" />
  <img src="https://img.shields.io/badge/Tests-Testcontainers_%2B_Vitest-10B981?style=flat-square" alt="Tests" />
</p>

[Overview](#-overview) · [Key Features](#-key-features) · [Role Portals](#-role-based-portals) · [Architecture](#-architecture--tech-stack) · [Quick Start](#-quick-start-local-development) · [Production Deploy](#-production-deployment-vps)

</div>

---

## 🌟 Overview

**EduTrack** replaces scattered spreadsheets and manual attendance logs with a unified, cloud-ready academic & financial operations platform.

Designed with **single-instance multi-tenancy (`center_id` data isolation)**, EduTrack lets a single deployment power dozens or hundreds of independent learning centers — each with its own branded portal, feature flags, pricing/salary configuration, holiday calendar, groups, students, teachers, and parent access.

### Why EduTrack?
- 🏢 **True SaaS Multi-Tenancy:** Onboard new learning centers in seconds from the Super Admin dashboard with isolated tenant data and one-click `ACTIVE` / `SUSPENDED` subscription control.
- 🎛️ **Per-Tenant Feature Flags & Plan Presets:** Monetize centers with modular plans (`Start`, `Standart`, `Pro`) toggling `MATERIALS`, `ASSIGNMENTS`, `GRADES`, `PARENT_PORTAL`, `REPORTS_ADVANCED`, and `NOTIFICATIONS`.
- 📅 **Smart Matrix Attendance Timetable:** Interactive module-based attendance matrix (`8 / 12 / 20` lessons per module) that automatically skips Sundays and center holidays, supports rescheduling/shifting lessons, and exports directly to Excel-ready UTF-8 CSV.
- 💳 **Flexible Billing & Printable Receipts:** Supports `MONTHLY`, `PER_LESSON`, and `PER_COURSE` payment models, real-time debtor tracking, one-click reminder templates, and printable/copyable payment receipts.
- 🌙 **Midnight Sapphire Pro UI:** Crafted dark-mode workspace (`#0F1A30` canvas, `#172542` cards, high-contrast status indicators) fully responsive across Desktop, Tablet, and Mobile.

---

## 🚀 Key Features

| Area | Capabilities |
|---|---|
| 🔐 **Security & Multi-Tenancy** | Stateless JWT access tokens (`15m`) + refresh token rotation (`7d`), strict role-based access (`@PreAuthorize`), tenant-scoped queries (`TenantIsolationTest` verified), CORS & `Content-Disposition` download support |
| 🗓️ **Module & Holiday Scheduling** | Auto-generate module lessons by group schedule (`MONDAY`–`SUNDAY`) skipping configured `center_holidays`, reschedule individual dates or shift upcoming lessons |
| ✅ **Matrix Attendance Grid** | Sticky student column, lesson-order header (`1..12`), quick `PRESENT` / `LATE` / `ABSENT` cycling, cell notes, automatic weighted attendance `%`, and CSV export |
| 📝 **Homework, Exams & Materials** | Upload learning materials (`multipart`), assign homework with Tashkent (`UTC+5`) deadlines, file/text student submissions, late detection, weighted gradebook calculation |
| 💰 **Payments & Debtors** | Accept `CASH`, `CARD`, or `TRANSFER` payments, auto-fill remaining debt, view/print/copy receipts, track center debtors, copy reminder text, export CSV reports |
| 📊 **Analytics & Dashboards** | Tailored live dashboards for every role with Recharts revenue/attendance visualizations, group fill progress bars, and date-range analytics |

---

## 👥 Role-Based Portals

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🛡️ Super Admin</h3>
      <ul>
        <li>Create & manage learning centers + initial center Admins</li>
        <li>Toggle tenant status (<code>ACTIVE</code> / <code>SUSPENDED</code>)</li>
        <li>Apply modular plan presets (<code>Start</code>, <code>Standart</code>, <code>Pro</code>) or granular feature flags</li>
        <li>Copy onboarding credentials in one click</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🏫 Center Admin</h3>
      <ul>
        <li>Manage students, teachers, parents, courses, and groups</li>
        <li>Enroll, transfer, or remove students & generate lesson modules</li>
        <li>Accept payments, print receipts, manage debtors & export CSVs</li>
        <li>Configure payment/salary models, currency, <code>lateWeight</code> & holidays</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>👨‍🏫 Teacher</h3>
      <ul>
        <li>Today's schedule overview & pending submissions counter</li>
        <li>Interactive 12-lesson Matrix Attendance marking + lesson completion</li>
        <li>Create assignments, download student files, and grade submissions</li>
        <li>Record group exam grades & upload course materials</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🎓 Student & 👨‍👩‍👧 Parent</h3>
      <ul>
        <li><strong>Student:</strong> Track attendance %, weighted GPA, deadlines, submit files, download materials, and view payment receipts</li>
        <li><strong>Parent:</strong> Read-only portal linked to children showing live attendance, grades, group schedules, balances, and receipts</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🧱 Architecture & Tech Stack

```mermaid
flowchart LR
    Browser["React 18 + Vite SPA<br/>(Desktop & Mobile)"] -->|HTTPS / REST JSON| Nginx["Nginx Reverse Proxy<br/>(/ & /api/)"]
    Nginx -->|"/api/*"| Backend["Spring Boot 3.5 API<br/>(Java 17 + JWT + JPA)"]
    Backend -->|Flyway V1..V11| Postgres[("PostgreSQL 16")]
    Backend -->|Caffeine Cache| Cache["Feature Flags & Settings"]
    Backend -->|File Storage| Uploads[("Uploads Volume")]
```

### Backend Stack
- **Core:** Java `17`, Spring Boot `3.5.16` (`Web`, `Security`, `Data JPA`, `Validation`, `Cache`, `Actuator`)
- **Database & Migrations:** PostgreSQL `16`, Flyway (`V1` through `V11`)
- **Auth & Mapping:** `jjwt 0.12.6`, `MapStruct 1.6.3`, Lombok, Caffeine
- **API Docs & Testing:** SpringDoc OpenAPI `2.9.0` (`/swagger-ui.html`), JUnit 5, Spring Security Test, Testcontainers PostgreSQL

### Frontend Stack (`frontend/`)
- **Core:** React `18.3.1`, TypeScript `5.6`, Vite `5.4`
- **Styling & UI:** Tailwind CSS `3.4`, Radix UI (`Dialog`, `DropdownMenu`, `Select`, `Switch`, `Tabs`), `lucide-react`, `sonner`
- **State, Forms & Data:** TanStack React Query `v5`, Axios (with automatic JWT refresh queue), React Hook Form + Zod, Recharts, `date-fns`
- **Testing & Tooling:** Vitest `2.1`, React Testing Library, MSW `2.7`, ESLint `9`, Prettier

---

## 📂 Project Structure

```text
eduTrack/
├── Dockerfile                      # Multi-stage Java 17 backend container
├── docker-compose.yml              # Local PostgreSQL 16 database
├── docker-compose.prod.yml         # Full-stack production orchestration (db + backend + web)
├── DEPLOY.md                       # Step-by-step VPS deployment guide
├── pom.xml                         # Maven dependencies & plugins
├── scripts/
│   └── backup-db.sh                # Automated PostgreSQL gzip backup (14-day retention)
├── src/main/
│   ├── java/com/edutrack/
│   │   ├── assignment/             # Assignments & student file submissions
│   │   ├── attendance/             # Matrix attendance & student attendance records
│   │   ├── auth/                   # JWT auth, refresh rotation, user principal
│   │   ├── center/                 # Tenants, settings, feature flags, center holidays
│   │   ├── common/                 # BaseEntity, ApiResponse, PageResponse, exceptions
│   │   ├── config/                 # SecurityConfig (CORS), DataInitializer, OpenAPI
│   │   ├── course/                 # Center courses catalog
│   │   ├── enrollment/             # Enrollments & group transfers
│   │   ├── grade/                  # Homework grading & exam batch grading
│   │   ├── group/                  # Groups, weekly schedules, seat tracking
│   │   ├── lesson/                 # Module generator, holiday skipping, rescheduling
│   │   ├── material/               # Group learning materials upload/download
│   │   ├── payment/                # Payments, debt calculation, debtors list
│   │   ├── report/                 # Role dashboards, revenue & attendance analytics
│   │   ├── storage/                # File storage abstraction
│   │   └── user/                   # Multi-role users & parent-student links
│   └── resources/
│       ├── application.yaml        # Core Spring config
│       ├── application-dev.yml     # Development profile
│       ├── application-prod.yml    # Production profile
│       └── db/migration/           # Flyway SQL migrations (V1__init .. V11__entity_audit_users)
└── frontend/
    ├── Dockerfile                  # Node build + Nginx runtime container
    ├── nginx.conf                  # SPA routing & /api reverse proxy
    ├── package.json
    └── src/
        ├── api/                    # Axios client & typed endpoint modules
        ├── app/                    # AppShell, navigation, route guards, router
        ├── components/             # Shared tables, modals, drawers, schedule & UI primitives
        ├── features/               # Domain modules (attendance matrix, receipts, users, materials)
        ├── lib/                    # UTC+5 formatters, UTF-8 CSV export, authorized downloads
        └── pages/                  # Role-organized pages (super, admin, teacher, student, parent)
```

---

## ⚡ Quick Start (Local Development)

### Prerequisites
- **Java 17+**
- **Node.js 20+** and `npm`
- **Docker Desktop** (for PostgreSQL 16)

### 1. Configure Environment Variables
```bash
git clone https://github.com/radjaboff/eduTrack.git
cd eduTrack
cp .env.example .env
```
Edit `.env` and fill in your local PostgreSQL credentials, a Base64 `JWT_SECRET` (`openssl rand -base64 32`), and optional initial `SUPER_ADMIN_PHONE` / `SUPER_ADMIN_PASSWORD`.

### 2. Start PostgreSQL & Backend (`:8080`)
```bash
docker compose up -d
./mvnw spring-boot:run
```
> On Windows PowerShell, use `.\mvnw.cmd spring-boot:run`.  
> Once running:
> - Health check: `http://localhost:8080/actuator/health`
> - Swagger UI: `http://localhost:8080/swagger-ui.html`

### 3. Start Frontend (`:5173`)
```bash
cd frontend
npm install
npm run dev
```
By default, create `frontend/.env` with:
```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
VITE_USE_MOCKS=false
```
Open **`http://localhost:5173`** in your browser! *(Tip: set `VITE_USE_MOCKS=true` to explore the UI standalone with MSW mock handlers without running the backend.)*

---

## 🧪 Testing & Verification

### Backend (JUnit 5 + Testcontainers)
```bash
./mvnw test
```
Runs full integration flows including multi-tenant data isolation (`TenantIsolationTest`), attendance matrix generation, assignment grading, and payment calculations against a real PostgreSQL container.

### Frontend (TypeScript, ESLint, Vitest, Vite Build)
```bash
cd frontend
npx tsc -p tsconfig.app.json --noEmit
npm run lint
npm test
npm run build
```

---

## 🚢 Production Deployment (VPS)

EduTrack includes a full single-server Docker Compose production stack (`PostgreSQL 16` + `Spring Boot` + `Nginx`).

1. Clone the repository on your Ubuntu VPS and configure `.env` (`DB_HOST=db`, `DB_PORT=5432`, strong `JWT_SECRET`, `CORS_ALLOWED_ORIGINS=https://your-domain.com`).
2. Launch all services:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```
3. Configure HTTPS with Nginx + Certbot and schedule daily automated PostgreSQL backups with `scripts/backup-db.sh`.

See **[DEPLOY.md](./DEPLOY.md)** for the complete step-by-step production checklist.

---

<div align="center">

Built with ❤️ for modern learning centers · **[radjaboff/eduTrack](https://github.com/radjaboff/eduTrack)**

</div>
