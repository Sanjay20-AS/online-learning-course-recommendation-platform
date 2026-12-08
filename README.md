# LearnHub — Online Learning & Course Recommendation Platform

## A. Project Overview

**LearnHub** is a full-stack Online Learning Management System (LMS) integrated with a Python-based hybrid course recommendation microservice.

- **Problem Statement:** Learners often struggle to find relevant courses that match their current skill level and career goals, while traditional LMS platforms lack personalized discovery and skill-gap guidance.
- **Objectives:**
  - Provide a complete LMS workflow (authentication, course catalog, enrollment, lesson progress, quizzes, ratings, and wishlist).
  - Deliver personalized course recommendations using content-based filtering, collaborative co-interaction signals, and skill-gap analysis.
  - Offer an admin analytics dashboard backed by live PostgreSQL data.
- **Industry Relevance:** Combines modern full-stack TypeScript web architecture with a dedicated Python ML microservice, mirroring production EdTech platforms.
- **Main Features:**
  - JWT authentication with `STUDENT`, `INSTRUCTOR`, and `ADMIN` roles.
  - Course catalog with search and difficulty-level filtering.
  - Interactive lesson viewer, progress tracking, and automatic course completion.
  - Multiple-choice quizzes with server-side scoring and attempt history.
  - Course ratings, reviews, and wishlist management.
  - Personalized ("For You"), Similar Courses, and Skill-Gap recommendations.
  - Admin analytics dashboard.

## B. Technology Stack

- **Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS
- **Backend:** NestJS 10, Prisma 6, PostgreSQL 16, JWT, bcrypt, class-validator
- **Recommendation Microservice:** Python 3, FastAPI, Pandas, Scikit-learn (TF-IDF & Cosine Similarity)
- **Infrastructure:** Docker Compose (PostgreSQL, Redis, Meilisearch)

## C. Architecture

```mermaid
flowchart LR
    Web["Next.js Frontend (apps/web :3000)"] -->|REST + JWT| API["NestJS API (apps/api :3001)"]
    API -->|Prisma ORM| DB["PostgreSQL (docker :5433)"]
    API -->|HTTP| Reco["FastAPI Recommender (apps/reco :8000)"]
    API -.->|Configured| Redis["Redis (:6379)"]
    API -.->|Configured| Meili["Meilisearch (:7700)"]
```

- `apps/web`: Next.js App Router frontend communicating with `apps/api` via `NEXT_PUBLIC_API_URL`.
- `apps/api`: NestJS REST API handling auth, courses, enrollments, progress, quizzes, interactions, admin analytics, and proxying/falling back for recommendations.
- `apps/reco`: FastAPI service computing TF-IDF + cosine similarity, co-interaction collaborative filtering, and skill-gap matching.
- `docker-compose.yml`: Runs PostgreSQL (`5433:5432`), Redis (`6379`), and Meilisearch (`7700`).

## D. Project Structure

```text
online-learning-platform/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── seed.ts
│   │   └── src/
│   │       ├── admin/admin.ts
│   │       ├── auth/auth.ts
│   │       ├── courses/courses.ts
│   │       ├── enrollments/enrollments.ts
│   │       ├── interactions/interactions.ts
│   │       ├── quizzes/quizzes.ts
│   │       ├── recommendations/recommendations.ts
│   │       ├── app.module.ts
│   │       └── main.ts
│   ├── reco/
│   │   ├── app.py
│   │   └── requirements.txt
│   └── web/
│       ├── app/
│       │   ├── admin/page.tsx
│       │   ├── courses/page.tsx
│       │   ├── courses/[id]/page.tsx
│       │   ├── dashboard/page.tsx
│       │   ├── login/page.tsx
│       │   ├── layout.tsx
│       │   └── page.tsx
│       ├── components/
│       │   ├── CourseCard.tsx
│       │   └── Nav.tsx
│       └── lib/api.ts
├── docs/
├── docker-compose.yml
├── .env.example
└── README.md
```

## E. Implemented Features

- **Authentication & RBAC:** Register, login, `GET /auth/me`, JWT guard, and `RolesGuard` (`STUDENT`, `INSTRUCTOR`, `ADMIN`).
- **Course Catalog & Details:** Search by keyword, filter by level (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`), view lessons, skills, ratings, and quizzes.
- **Learning & Progress:** Enroll in courses, view lesson content, mark lessons completed, and automatically mark enrollments `COMPLETED` when all lessons are done.
- **Assessments:** Multiple-choice quizzes with `answerIndex` stripped from client responses, server-side scoring (`POST /quizzes/:id/submit`), pass/fail evaluation, and `QuizAttempt` persistence.
- **Wishlist & Ratings:** Save/remove courses from wishlist and submit 1–5 star ratings with comments.
- **Interaction Tracking:** Logs `view`, `wishlist`, `enroll`, `lesson_start`, `lesson_complete`, and `rate` events to PostgreSQL.
- **Recommendations:** Home ("For You"), Course Details ("Similar Courses"), and Student Dashboard ("Skill Gap Recommendations") with graceful database fallbacks if `apps/reco` is offline.
- **Admin Analytics:** Live counts for students, instructors, courses, enrollments, completion rate, average rating, quiz pass rate, and top 5 popular courses.

## F. Recommendation Algorithm

Implemented in `apps/reco/app.py`:

1. **TF-IDF & Cosine Similarity (`/recommend/similar`):** Combines course `title`, `description`, `tags`, and `skills` into a text corpus, vectorizes with `TfidfVectorizer(max_features=12000, ngram_range=(1,2), stop_words='english')`, and ranks courses by cosine similarity.
2. **Collaborative Filtering (`/recommend/user`):** Identifies peer users who interacted with the target user's course history and scores candidate courses by peer interaction frequency (`count * 1.5`).
3. **Hybrid Ranking:** Combines peer co-interaction scores with content-similarity rank decay (`1.0 / sqrt(rank)`).
4. **Cold-Start Handling:** For users with no interaction history, falls back to globally popular courses by interaction count, followed by remaining catalog courses.
5. **Skill-Gap Recommendations (`/recommend/skillgap`):** Computes `missing = target_skills - user_skills` and ranks courses by overlap count with `(skills | tags)`.

## G. Database Design

Defined in `apps/api/prisma/schema.prisma`:

- `User` (`STUDENT`, `INSTRUCTOR`, `ADMIN`) — has `Enrollment[]`, `Rating[]`, `Interaction[]`, `Wishlist[]`, `Course[]`, `QuizAttempt[]`.
- `Course` — belongs to `author` (`User`), has `Lesson[]`, `Skill[]` (`CourseSkills`), `Quiz[]`, `Enrollment[]`, `Rating[]`, `Interaction[]`, `Wishlist[]`.
- `Lesson` — belongs to `Course`, has `Progress[]` and `Quiz[]`.
- `Enrollment` — links `User` and `Course` (`ACTIVE`, `COMPLETED`, `DROPPED`), has `Progress[]`.
- `Progress` — tracks `completed` and `secondsWatched` per `(enrollmentId, lessonId)`.
- `Quiz` & `QuizAttempt` — stores quiz questions (`items` JSON), `passPct`, and user attempt scores.
- `Rating`, `Wishlist`, `Interaction`, `Skill`.

## H. Installation and Setup

### Prerequisites
- Node.js 20+
- Python 3.10+
- Docker Desktop

### 1. Start Infrastructure
```powershell
docker compose up -d
```

### 2. Configure Environment
Copy `.env.example` to `apps/api/.env` and `apps/web/.env.local`. Ensure `DATABASE_URL` matches your PostgreSQL port (Docker Compose maps `5433:5432`).

### 3. Backend (`apps/api`)
```powershell
cd apps/api
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run start:dev
```

### 4. Recommendation Service (`apps/reco`)
```powershell
cd apps/reco
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app:app --reload --port 8000
```

### 5. Frontend (`apps/web`)
```powershell
cd apps/web
npm install
npm run dev
```

Open `http://localhost:3000`.

## I. Environment Variables

See `.env.example`:
- `DATABASE_URL` — PostgreSQL connection string (e.g. `postgresql://postgres:postgres@localhost:5433/lms?schema=public`)
- `JWT_SECRET` — Secret key for signing JWTs
- `RECO_URL` — FastAPI service URL (`http://localhost:8000`)
- `NEXT_PUBLIC_API_URL` — NestJS API URL (`http://localhost:3001`)

## J. API Documentation

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | API health check |
| `POST` | `/auth/register` | Public | Register a new user |
| `POST` | `/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/auth/me` | JWT | Get current user profile |
| `GET` | `/courses` | Public | List/search/filter courses |
| `GET` | `/courses/:id` | Public | Course details (quiz answers stripped) |
| `POST` | `/courses/:id/enroll` | JWT | Enroll in a course |
| `GET` | `/courses/me/enrollments` | JWT | Current user's enrollments & progress |
| `GET` | `/courses/me/wishlist` | JWT | Current user's wishlist |
| `POST` | `/courses/:id/wishlist` | JWT | Add course to wishlist |
| `DELETE` | `/courses/:id/wishlist` | JWT | Remove course from wishlist |
| `POST` | `/courses/:id/ratings` | JWT | Submit/update course rating |
| `GET` | `/courses/skills/all` | Public | List all skills |
| `POST` | `/progress` | JWT | Update lesson completion & watch time |
| `POST` | `/quizzes/:id/submit` | JWT | Submit quiz answers for server-side scoring |
| `GET` | `/quizzes/:id/attempts` | JWT | Get user's quiz attempts |
| `POST` | `/courses/:courseId/quizzes` | JWT (INSTRUCTOR/ADMIN) | Create a quiz |
| `POST` | `/interactions` | JWT | Log user interaction event |
| `GET` | `/recommendations/sync` | Public | Push courses & events to FastAPI `/_load` |
| `GET` | `/recommendations/user` | Public | Personalized / cold-start recommendations |
| `GET` | `/recommendations/similar` | Public | Similar courses |
| `GET` | `/recommendations/skillgap` | Public | Skill-gap course recommendations |
| `GET` | `/admin/analytics` | JWT (ADMIN) | Platform analytics |

## K. Demo Credentials

Created by `apps/api/prisma/seed.ts`:
- **Student:** `student@example.com` / `Student@123`
- **Instructor:** `instructor@learnhub.dev` / `Student@123`
- **Admin:** `admin@learnhub.dev` / `Student@123`

## L. Testing

- **Backend:** `npm run build` (`nest build`) in `apps/api` — passed (exit code 0).
- **Frontend:** `npx tsc --noEmit` in `apps/web` — passed (exit code 0).
- **Recommendation Service:** `python -c "import app; print('FastAPI app import OK')"` in `apps/reco` — passed (exit code 0).

## M. Screenshots

- *Home & For You Recommendations* — Placeholder
- *Course Details, Lessons & Quiz* — Placeholder
- *Student Dashboard & Skill Gap* — Placeholder
- *Admin Analytics Dashboard* — Placeholder

## N. Limitations and Future Improvements

- Redis caching and Meilisearch full-text indexing are provisioned in `docker-compose.yml` but not yet wired into `apps/api` services.
- `apps/api` and `apps/web` run locally via Node.js rather than dedicated Dockerfiles in `docker-compose.yml`.
- Automated unit/e2e test suites have not yet been added.


