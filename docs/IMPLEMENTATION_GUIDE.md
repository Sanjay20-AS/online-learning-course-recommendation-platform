# Step-by-step implementation guide

This repository is an executable MVP for the 10-step project brief. Follow the phases in order.

## Phase 1 — Requirements and architecture
The monorepo separates the browser app (`apps/web`), transactional LMS API (`apps/api`) and Python recommendation service (`apps/reco`). PostgreSQL stores durable records. Redis and Meilisearch are included in local infrastructure for subsequent cache/queue and search-index integrations. The current catalog search uses a PostgreSQL contains query as a reliable fallback; Meilisearch is available in Compose but is not yet wired into the API's search path.

## Phase 2 — Data model
`apps/api/prisma/schema.prisma` defines users and roles, courses, lessons, enrollments, lesson progress, ratings, skills, interaction events, wishlists, quizzes and quiz attempts. Run Prisma generation and migration after starting PostgreSQL.

## Phase 3 — API and authentication
NestJS exposes `/auth/register` and `/auth/login`. Passwords are bcrypt-hashed and the login response contains a JWT. Protected routes accept `Authorization: Bearer <token>`. DTO validation and Helmet are enabled globally. Change `JWT_SECRET` before any public deployment.

## Phase 4 — Search and filters
`GET /courses?q=&level=` supports title/description/tag search and level filtering using PostgreSQL. Meilisearch runs in Docker as the planned dedicated search engine; production indexing and filterable attributes are a follow-up integration, not falsely represented as complete.

## Phase 5 — Recommender microservice
FastAPI `POST /_load` accepts course metadata and interaction events. TF-IDF vectorization builds a content matrix. `/recommend/similar` returns content-similar courses; `/recommend/user` combines peer co-interaction counts with TF-IDF similarity and handles cold-start users. `/recommend/skillgap` compares owned and target skills. This is a baseline hybrid recommender, not a trained ALS model.

## Phase 6 — Events and ETL
Authenticated `POST /interactions` records views, wishlists, enrollments or lesson events. `GET /recommendations/sync` exports courses and interactions to FastAPI and reloads its in-memory index. For a production deployment, schedule this endpoint or replace it with a durable queue/batch job. Redis is provisioned but a background queue is not claimed as implemented.

## Phase 7 — Frontend
Next.js pages include a landing page, searchable course catalog, course detail/lesson list and login/register. The frontend calls the NestJS API using `NEXT_PUBLIC_API_URL`.

## Phase 8 — Progress and quizzes
The API includes a protected progress upsert endpoint and marks an enrollment complete when every lesson is marked complete. Quiz and quiz-attempt data models are present; a complete quiz-taking UI and scoring endpoint remain an extension point. Lesson playback currently presents lesson content rather than a hosted video player.

## Phase 9 — Recommendation surfaces
The API exposes user and similar-course recommendation routes and a skill-gap endpoint on the Python service. A dedicated recommendation carousel/skill-goal page is an extension point; the API/service logic is available for integration.

## Phase 10 — Hardening and QA
Docker Compose provisions PostgreSQL 16, Redis 7 and Meilisearch. Run API build and web build before committing. Add automated Jest/Playwright coverage, analytics dashboards, scheduled ETL and email digests before describing the system as production-ready.

## Local setup (Windows PowerShell)
1. Install Node.js 20 LTS or newer, Python 3.10+, Docker Desktop and Git.
2. Copy `.env.example` to `apps/api/.env` and also to `apps/web/.env.local`. Keep the values aligned; the API reads its local `.env`, and Next.js reads `.env.local`.
3. Start infrastructure: `docker compose up -d`.
4. In `apps/api`, run `npm install`, then `npx prisma generate`, then `npx prisma migrate dev --name init`, then `npm run seed`, then `npm run start:dev`.
5. In `apps/reco`, create a venv (`py -m venv .venv`), activate it (`.venv\Scripts\Activate.ps1`), run `pip install -r requirements.txt`, then `uvicorn app:app --reload --port 8000`.
6. In `apps/web`, run `npm install` and `npm run dev`.
7. Open `http://localhost:3000`. API: `http://localhost:3001`; reco docs: `http://localhost:8000/docs`.

## Demo credentials
After seeding, instructor account: `instructor@learnhub.dev` / `Student@123`. Register a student from `/login` to test student flows. The seed script creates six courses, lessons and sample quizzes.

## Useful API routes
- `POST /auth/register`, `POST /auth/login`
- `GET /courses`, `GET /courses/:id`, `POST /courses/:id/enroll` (JWT)
- `GET /courses/me/enrollments` (JWT)
- `POST /progress` (JWT)
- `POST /interactions` (JWT)
- `GET /recommendations/sync`, `GET /recommendations/user?user_id=...`, `GET /recommendations/similar?course_id=...`, `GET /recommendations/skillgap?user_skills=Python,SQL&target_skills=Python,SQL,ML`
- Reco: `GET /health`, `POST /_load`, `GET /recommend/user`, `GET /recommend/similar`, `POST /recommend/skillgap`

## Known implementation boundaries
This is a portfolio-ready starting implementation, not a claim that every aspirational item in the brief is production-complete. Meilisearch indexing, Redis-backed queues/cache, complete quiz submission/scoring UI, certificate generation, instructor/admin management screens, analytics dashboards, email digests, and Playwright/Jest suites are documented next phases. The current code provides the core schema and service boundaries without pretending those integrations already work.
