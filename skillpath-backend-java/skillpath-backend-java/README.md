# SkillPath Backend (pure Java)

The complete SkillPath backend written in Java 17: web server, routing, JSON, JWT login,
password hashing, database access (JDBC), resume reading, matching engine, admin panel.
It exposes the **same URLs and JSON** as the earlier Python backend, so the React website
works without any change.

## 1. Run it (Windows)

You need **JDK 17 or newer** (check with `javac -version`). Nothing else: the three
libraries it uses (H2 database, PostgreSQL driver, PDF reader) are already in the `lib` folder.

```
build.bat      compiles everything            (creates the "out" folder)
test.bat       runs the self tests            (39 checks, should end with ALL TESTS PASSED)
run.bat        starts the server on http://localhost:8000
```

Mac / Linux: use `./build.sh`, `./test.sh`, `./run.sh` instead.

Open http://localhost:8000 and you should see `{"status":"ok","app":"SkillPath API","backend":"Java",...}`.

First start creates the database (a file in the `data` folder), the admin account and the
starter data. Admin login: `admin@skillpath.com` / `Admin@12345` (change it in `.env`).

Stop the old Python backend first if it is running: both use port 8000.
The React website needs no change: its `VITE_API_URL` is already `http://localhost:8000`.

## 2. Settings (all optional)

Copy `.env.example` to `.env`. Real environment variables override it.

| Name | Default | Meaning |
|---|---|---|
| PORT | 8000 | server port |
| SECRET_KEY | dev value | signs login tokens: use a long random text in production |
| ADMIN_EMAIL / ADMIN_PASSWORD | admin@skillpath.com / Admin@12345 | admin created on first start |
| CORS_ORIGINS | localhost:5173,3000 | website addresses allowed to call the API |
| DATABASE_URL | local H2 file | `postgresql://user:pass@host/db?sslmode=require` for the cloud |
| SEED_JAVA_EXTRAS | true | adds Java quiz, Java Developer role |
| MAX_RESUME_MB | 5 | largest resume upload |

## 3. How the code is organised

```
src/main/java/com/skillpath/
  Main.java                  start here: config -> database -> seed -> routes -> server
  config/Config.java         settings from environment / .env, DATABASE_URL conversion
  util/                      Json (own parser + writer), Jwt (HS256), Passwords (PBKDF2), Times
  web/                       WebServer (JDK HttpServer), Router, Request, Response, Handler,
                             Auth (login check), Validation, Multipart (file upload), ApiException
  db/                        Database (connection pool, transactions, ThreadLocal), Schema (tables), Rs
  model/Models.java          records: User, Profile, Skill, Role, Requirement, Question, ...
  repo/                      one class per area, holds the SQL (UserRepo, CatalogRepo, QuizRepo, ...)
  service/                   Engine (matching, skill gap, roadmap planning), RoadmapService,
                             SkillExtractor (resume skills), ResumeReader (PDF / DOCX / TXT)
  controller/                one class per module: Auth, Profile, Resume, Assessment, Career,
                             Roadmap, Progress, Flag, Admin, Health
  seed/Seeder.java           starter admin, skills, roles, questions, resources
  SelfTest.java              39 quick checks
```

Request flow: `WebServer` -> `Router` -> (`Auth` check) -> a `controller` -> `repo` (SQL) / `service` (logic) -> JSON.

## 4. Java concepts used (handy for the viva)

| Concept | Where |
|---|---|
| Classes, objects, encapsulation (private final fields, getters) | `WebServer`, `Database`, `Config`, `Request` |
| Interfaces and lambdas | `Handler`, `Database.RowMapper`, routes like `r.get("/x", req -> ...)` |
| Records (immutable data classes) | `model/Models.java` |
| Enums / switch expressions | `Json` parser, `Request.queryBool` |
| Collections: List, Map, Set, Deque; Streams | `Engine`, `CatalogRepo`, `AdminController` (cycle check) |
| Generics | `Database.query<T>`, `RowMapper<T>`, `transaction<T>` |
| Exception handling, custom exceptions | `ApiException`, `JsonException`, `DataAccessException` |
| JDBC: PreparedStatement, ResultSet, transactions | `db/Database.java`, `repo/*` |
| Multithreading: thread pool, Semaphore, ThreadLocal | `WebServer` (16 threads), `Database` (connection pool) |
| Algorithms: depth-first search, sorting, regex | roadmap order, prerequisite loop check, resume skill finder |
| Security: PBKDF2 hashing, HMAC-SHA256 tokens, constant-time compare | `Passwords`, `Jwt` |
| File I/O and ZIP/XML parsing | `ResumeReader` (DOCX is a ZIP of XML) |
| Design patterns: Strategy-style engine, Repository, Router/front controller | `Engine`, `repo/*`, `Router` |

External libraries: **H2** and **PostgreSQL** JDBC drivers (database connection) and **Apache PDFBox**
(reading text from PDF files). Everything else is plain Java.

## 5. The URLs (same as the website expects)

| Module | Endpoints |
|---|---|
| Login | POST /auth/register, /auth/login, /auth/token; GET /auth/me; POST /auth/change-password |
| Profile | GET/PUT /profile; GET/POST /profile/skills; DELETE /profile/skills/{id} |
| Resume | POST /resume/upload; GET /resume, /resume/{id} |
| Tests | GET /assessments/skills, /assessments/history; POST /assessments/{skill}/start, /assessments/attempts/{id}/submit |
| Careers | GET /careers/skills, /careers/roles, /careers/recommendations, /careers/{id}, /careers/{id}/gap; POST /careers/{id}/what-if |
| Roadmap | POST /roadmap/{role}/generate; GET /roadmap; PATCH /roadmap/items/{id} |
| Progress | GET /progress/dashboard, /progress/passport, /public/passport/{slug}; PUT /progress/passport/visibility |
| Reports | POST /flags |
| Admin | /admin/skills, /admin/roles, /admin/questions (+ /bulk), /admin/resources, /admin/stats, /admin/users, /admin/flags |

Send the login token as `Authorization: Bearer <token>`.

## 6. Deploying (Render + Neon)

1. Create a **new, empty database** in Neon (Databases -> New database). Do not reuse the
   old Python database: its tables have a different layout and passwords are hashed differently.
2. Push this folder to GitHub (inside your repository, next to `frontend`).
3. Render -> New -> Web Service -> your repo:
   - Root Directory: `backend-java`
   - Runtime: **Docker** (it finds the `Dockerfile`)
   - Instance type: Free
   - Environment variables: `DATABASE_URL` (the new Neon database), `SECRET_KEY`,
     `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CORS_ORIGINS` (your Vercel address)
4. When it is live, open its address: you should see `"backend":"Java"`.
5. Vercel -> your project -> Settings -> Environment Variables: change `VITE_API_URL` to the new
   Render address, then Deployments -> Redeploy.

## 7. Troubleshooting

* `javac is not recognized`: install JDK 17+ and reopen the terminal.
* `BUILD FAILED`: run `javac -version`; it must say 17 or higher.
* `Address already in use`: another program (the old Python backend?) uses port 8000.
* Reset local data: stop the server and delete the `data` folder.
* The website says "Cannot reach the server": the backend is not running, or CORS_ORIGINS does not
  contain the website address.
