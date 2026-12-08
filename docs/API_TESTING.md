# Manual smoke test

1. `GET http://localhost:3001/courses` should return seeded courses.
2. `POST /auth/register` with `{ "email":"demo@example.com", "password":"DemoPass123", "name":"Demo" }`.
3. Copy `token` from response and send `Authorization: Bearer TOKEN`.
4. `POST /courses/<course-id>/enroll` to enroll.
5. `POST /interactions` with `{ "courseId":"<course-id>", "event":"view" }`.
6. `GET /recommendations/sync` to refresh FastAPI's in-memory model.
7. `GET /recommendations/user?user_id=<user-id>` and `GET /recommendations/similar?course_id=<course-id>`.
8. Reco docs are available at `http://localhost:8000/docs`.
