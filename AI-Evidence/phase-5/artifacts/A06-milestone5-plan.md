# HeatShield Milestone 5 – Back-End plan (3 people)

## Context

Milestone 5 asks for a Node.js + Express back end with MongoDB that implements the Milestone 3
requirements (FR-G1..G3, FR-W1..W5, FR-SV1..SV7, FR-A1..A2, FR-N1) as REST APIs. The grading covers
proper Express structure, functional and tested APIs, MongoDB schema design, modular code, error handling
and validation, and a README with API docs. The back end must work with the React front end from
Milestone 4. Contributions are graded from GitHub commit history, so each member needs visible commits.

The front end is finished on `origin/main` (Abdulaziz's six pages landed in commit `963859c`). Every page
reads from `FrontEnd/src/data/mock.js`. This milestone replaces that mock data with real API calls.

Decisions made with the user:
- **Split mirrors the front end.** Each person builds the API behind the pages they own, then switches
  those pages from mock data to the API.
- **Mongoose + MongoDB Atlas** (free tier, one shared cluster). Connection string only in a local `.env`.
- **Open-Meteo** for weather. It is free and needs no API key, so there is no weather secret to protect.
- Code style stays as in Phase 4: plain JavaScript, simple, one-line comments only, no extra layers.

Team (names as in `AI_USAGE.md`):
- **Aziz** (Abdul Azziz Alkhatib): core setup, auth, profile, worker endpoints.
- **Abdulrahman** (Abdulrahman Dhaer Khatib): worksites, weather, tasks and scheduling, checklists.
- **Abdulaziz** (Abdulaziz Saleh): incidents, live board, reports, users admin, safety rules, notifications, audit log.

## Scope of this implementation session

- **Build Aziz's parts fully now:** scaffold, `server.js`, `app.js`, config, all middleware, utils,
  Company and User models, auth, profile, my-day, task details, check-in, breaks, complete and incomplete,
  `geo.js` with its test, seed script, `.env.example`, the front-end `api.js`, the Vite proxy, `AuthContext`
  wiring, and the guest, profile and worker pages switched to the API, plus Aziz's API docs in `BackEnd/README.md`.
- **Create every teammate file now as a ready stub.** Each file's first line is `// TODO: to be implemented by Abdulrahman`
  or `// TODO: to be implemented by Abdulaziz`. Each stub exports the right shape, so the server still starts
  and the routers stay mounted:
  - Routers are mounted.
  - Controllers return `501 Not implemented`.
  - Models define the main fields from the schema table, so the seed and Aziz's code can already use them.
  - Shared services get a working minimal version where Aziz's code depends on them: `riskLevel`, `heatIndex`, `notify`, `audit`.
- Teammates pull, edit only their own files, and push. No one edits another person's file without asking.
- Aziz's worker endpoints read Task, Worksite and WeatherReading. Those model files are Abdulrahman's,
  but their schema is written now from the agreed table. Abdulrahman may extend them but must not rename fields.

## Tech stack

| Package | Why |
|---|---|
| express | routes and middleware |
| mongoose | schemas, validation, queries |
| bcryptjs | password hashing (NFR-6) |
| jsonwebtoken + cookie-parser | JWT in an HttpOnly cookie, 8 h expiry (NFR-6) |
| express-validator | request validation per route |
| multer | incident photo upload, JPG/PNG up to 5 MB |
| cors, dotenv | front-end origin and env vars |
| nodemon (dev) | auto-restart |

Node 18+ is required, so the built-in `fetch` is used for Open-Meteo and no HTTP library is needed.
Tests use the built-in `node:test` runner, so no test framework is needed either.

## Folder structure

New folder `BackEnd/` next to `FrontEnd/`:

```
BackEnd/
  server.js                 load .env, connect DB, start listening
  package.json              scripts: dev, start, seed, test, lint
  .env.example              variable names only, no real values
  README.md                 setup, env vars, full API documentation
  postman/HeatShield.postman_collection.json
  src/
    app.js                  express app: json, cookies, cors, routes, 404, error handler
    config/db.js            mongoose.connect + sanitizeFilter
    models/                 Company, User, Worksite, WeatherReading, Task, Checklist,
                            Incident, Notification, AuditLog
    routes/                 one router per resource (*.routes.js)
    controllers/            one file per router (*.controller.js)
    validators/             express-validator chains per resource (*.validators.js)
    middleware/             auth.js, validate.js, upload.js, errorHandler.js, notFound.js
    services/               risk.js, weather.js, scheduling.js, geo.js, notify.js, audit.js
    utils/                  AppError.js, asyncHandler.js, time.js
    seed/seed.js            demo data matching mock.js
  tests/                    risk.test.js, scheduling.test.js, geo.test.js
  uploads/                  incident photos (gitignored)
```

Request flow for every endpoint: `route → auth middleware → validator chain → validate middleware →
controller (asyncHandler) → model/service → JSON`. Errors reach `errorHandler.js` as `AppError(status, message)`.

## Shared conventions (agreed before coding)

- All routes are under `/api`. Responses return the resource as JSON. Errors always return
  `{ "error": { "message": "...", "details": [{ "field": "email", "message": "..." }] } }`.
- Status codes: 200 OK, 201 created, 204 no content, 400 validation, 401 not logged in,
  403 wrong role or other company, 404 not found, 409 conflict (duplicate email, scheduling clash,
  outside radius without reason), 500 unexpected.
- `requireAuth` sets `req.user` from the cookie. `requireRole("supervisor", "admin")` guards routes.
  Every query filters by `company: req.user.company` (NFR-7).
- Dates are `YYYY-MM-DD` strings and times `HH:mm` strings in the company time zone (Asia/Riyadh),
  matching the front end. `utils/time.js` gives `nowInZone()` → `{ date, time }`.
- Injection: `mongoose.set("sanitizeFilter", true)` plus validators that type every field.
  CSRF: cookie is `SameSite=Strict`. XSS: React escapes output and the API stores plain text.
- Shared service signatures, written as stubs on day one so nobody waits:
  - `notify(company, userIds, type, message, link)`, owned by Abdulaziz
  - `audit(user, action, target, details)`, owned by Abdulaziz
  - `heatIndex(tempC, humidity)` and `riskLevel(hi, thresholds)`, owned by Abdulrahman
  - `checkSlot({ company, worksite, date, start, end, workers, taskId })`, owned by Abdulrahman.
    Returns `{ level, errors }`.
  - `distanceMeters(a, b)`, owned by Aziz

## MongoDB schema design

| Model | Key fields | Indexes / notes |
|---|---|---|
| Company | name, timezone, `rules: { caution 32, high 40, extreme 52, restrictedPeriods: [{ startDate, endDate, dailyStart, dailyEnd, mandatory }] }` | Rules are embedded because each company has one small rule set. The mandatory 15 Jun–15 Sep 12:00–15:00 period is seeded as `mandatory: true` and cannot be removed |
| User | company, name, email, phone, passwordHash (`select: false`), role `worker/supervisor/admin`, title, language `en/ar`, status `Active/Inactive`, mustChangePassword | unique index on email |
| Worksite | company, name, project, `location: { address, lat, lng }`, workers [User], status `Active/Archived` | unique index on company + name. Delete archives the site so records are kept |
| WeatherReading | worksite, fetchedAt, `current: { temp, humidity, heatIndex, level }`, `hourly: [{ time, temp, humidity, heatIndex, level }]` | index on worksite + fetchedAt desc. The latest reading is reused for 30 min (NFR-2) and is the fallback when the API fails (NFR-10) |
| Task | company, worksite, name, instructions, date, start, end, status `Scheduled/Cancelled`, forecastLevel, highRiskReason, createdBy, `assignments: [{ worker, status, checkIn: { time, lat, lng, distance, outsideRadius, reason }, breaks: [{ start, end }], completedAt, note, incompleteReason }]` | Assignments are embedded so each worker has their own status on the task. Index on company + worksite + date |
| Checklist | company, worksite, date, submittedBy, `items: [{ name, answer }]`, note, ready, revision | index on worksite + date |
| Incident | company, ref (`INC-018`), worksite, task, reporter, type enum, description, `photo: { path, mimetype, size }`, `weather: { heatIndex, level, fetchedAt }`, status `Open/In review/Resolved`, `notes: [{ by, text, at }]`, resolvedAt | index on company + status + createdAt |
| Notification | company, user, type, message, link, read | index on user + read + createdAt |
| AuditLog | company, user, action, `target: { type, id }`, details | written for high-risk tasks, checklist submissions, incident resolutions and rule changes (NFR-11) |

## API by owner

### Aziz – core, auth, profile, worker actions

| Method and path | Purpose | Requirement |
|---|---|---|
| POST `/api/auth/register` | create company and its admin, set cookie, 201 | FR-G1 |
| POST `/api/auth/login` | generic "Incorrect email or password" on failure, 401 | FR-G2 |
| POST `/api/auth/logout` | clear cookie, 204 | FR-G2 |
| GET `/api/auth/me` | current user, used on page load | FR-G2 |
| POST `/api/auth/change-password` | first-login and profile password change | FR-G2, G3 |
| GET, PATCH `/api/profile` | name, phone, language. Email cannot change | FR-G3 |
| GET `/api/my/day` | worker's tasks today, site weather, next restricted period, paused flag | FR-W1 |
| GET `/api/tasks/:id` | task details. A worker only sees their own task | FR-W1 |
| POST `/api/tasks/:id/check-in` | window 30 min before to 60 min after start, 300 m radius. Outside the radius without a reason returns 409 with the distance | FR-W2 |
| POST `/api/tasks/:id/breaks/start`, `/breaks/end` | one open break, only after check-in | FR-W3 |
| POST `/api/tasks/:id/complete`, `/incomplete` | closes any open break. Incomplete requires a reason | FR-W4 |

Also owned by Aziz:
- The day-one scaffold: every file above created with an owner comment, as in Phase 4.
- `app.js`, `server.js`, `config/db.js`, all middleware, utils, `.env.example`.
- The Company and User models, and the seed script.
- The front-end `api.js` client, the Vite proxy, `AuthContext` wiring, and wiring of the guest, profile and worker pages.

### Abdulrahman – worksites, weather, scheduling, checklists

| Method and path | Purpose | Requirement |
|---|---|---|
| GET, POST `/api/worksites` | list with search, create with workers | FR-SV1 |
| GET, PATCH, DELETE `/api/worksites/:id` | edit. Delete archives the site and cancels future tasks, notifying workers | FR-SV1 |
| GET `/api/weather` | current reading per active site plus readiness from today's checklist | FR-SV2 |
| GET `/api/weather/:siteId/forecast` | hourly today and tomorrow, with level per hour | FR-SV2 |
| POST `/api/weather/refresh` | force a refresh. Returns stale data and `stale: true` if the API fails | FR-SV2, NFR-10 |
| GET `/api/tasks?site=&from=&to=` | week view for the planner | FR-SV3 |
| POST `/api/tasks` | runs `checkSlot`. Restricted period or Extreme returns 409. High without a reason returns 400 | FR-SV3 |
| PATCH `/api/tasks/:id` | same checks. In-progress or completed tasks cannot move (409) | FR-SV3 |
| DELETE `/api/tasks/:id` | cancel and notify workers | FR-SV3 |
| POST `/api/checklists`, GET `/api/checklists?site=&date=` | every item answered. Any "No" makes the site Not ready | FR-SV4 |

Also owned by Abdulrahman:
- Models: Worksite, WeatherReading, Task, Checklist.
- Services: `risk.js` (NWS heat index from °C and humidity, risk level), `weather.js`, `scheduling.js`.
- Weather notifications to supervisors and assigned workers when the forecast reaches High or Extreme for a site with tasks (FR-N1).
- Unit tests `risk.test.js` and `scheduling.test.js` (NFR-13).
- Wiring Worksites, Risk dashboard, Shift planner and Checklist to the API.

### Abdulaziz – incidents, live board, reports, admin, notifications

| Method and path | Purpose | Requirement |
|---|---|---|
| POST `/api/incidents` | multipart, photo optional. Adds the weather snapshot and notifies supervisors | FR-W5 |
| GET `/api/incidents?site=&status=&from=&to=` | filtered list | FR-SV6 |
| GET `/api/incidents/:id` | details with notes | FR-SV6 |
| POST `/api/incidents/:id/notes`, PATCH `/api/incidents/:id/status` | Resolved requires a 10–1000 character action note | FR-SV6 |
| GET `/api/live-board?site=&date=` | assignments with state. Marks Missed 30 min after start and notifies the supervisor once | FR-SV5 |
| GET `/api/reports?from=&to=&site=` | summary counts, incidents per week and by type, built with aggregation pipelines | FR-SV7 |
| GET, POST `/api/users`, PATCH `/api/users/:id`, POST `/api/users/:id/deactivate` | temporary password sets `mustChangePassword`. Admins cannot deactivate themselves | FR-A1 |
| GET, PUT `/api/rules` | thresholds strictly increasing, end after start. Returns conflicting future tasks and notifies supervisors | FR-A2 |
| GET `/api/notifications`, PATCH `/api/notifications/:id/read`, POST `/api/notifications/read-all` | the user's own notifications only | FR-N1 |

Also owned by Abdulaziz:
- Models: Incident, Notification, AuditLog.
- Services: `notify.js`, `audit.js`, and the multer `upload.js` middleware.
- Wiring Live board, Incidents, Reports, Users, Safety rules, Notifications and the Report incident form to the API.

## Front-end integration

- `FrontEnd/vite.config.js`: proxy `/api` to `http://localhost:5000`, so the cookie works same-origin in dev.
- `FrontEnd/src/api.js` (Aziz): `api(path, options)` wraps `fetch` with `credentials: "include"` and JSON
  handling. It throws the server's `error.message` so pages can show it in `Banner` or `Field`.
- `AuthContext.jsx`: `login` and `logout` call the API, and on load `GET /api/auth/me` replaces localStorage.
  This was already noted in Phase 4 as the only auth part to move.
- Each owner swaps their pages' mock imports for `useEffect` + `api(...)` calls. The page layout stays the
  same. Constants that are not data (`riskIcons`, `incidentTypes`, `checklistItems`) stay in `mock.js`. The
  demo arrays are deleted once no page imports them.
- The fixed demo date "Friday 10 July 2026" in `PageTitle` becomes today's date.

## Steps and order

1. **Kickoff, all three.** Aziz pulls main (local is 5 commits behind) and creates the Atlas cluster.
   He shares the connection string privately, never in the repo or an AI chat. All three agree on the
   conventions section above.
2. **Scaffold, Aziz.** Commit `BackEnd/` with every file from the structure, owner comments, empty
   routers mounted in `app.js`, the working middleware and utils, and stubs of the shared services.
   `npm run dev` must start and `GET /api/health` must return 200.
3. **Parallel build, each on their own branch** (`be/aziz-auth`, `be/abdulrahman-scheduling`,
   `be/abdulaziz-incidents`). Small commits with clear messages. Merge into main through pull requests
   at least every few days so integration problems surface early. Suggested order inside each part:
   models first, then validators and controllers, then Postman requests for every route including the
   error cases.
4. **Seed, Aziz.** Once the models exist, `npm run seed` loads the same demo company, users (password
   `HeatDemo1!`), sites, tasks dated today, incidents and notifications as `mock.js`.
5. **Integration, each owner.** Switch your pages to the API, run the full app, and fix contract mismatches.
6. **Docs and tests, each owner.** Each person documents their own endpoints in `BackEnd/README.md`
   with an example request and response, and adds their requests to the shared Postman collection.
   Aziz updates the root `README.md` with Milestone 5 setup, env vars, the repo layout, and a link
   to the API docs.
7. **AI declaration, all three.**
   - Append a "Phase 5 – Back-End" section to `AI_USAGE.md` without touching Phase 4.
   - Fill `AI-Declaration/phase-5-ai-declaration.md` from the template. Each member signs, then export it as
     `Team [N] SWE 363-[SEC] - Phase 5 - AI Declaration.pdf`.
   - Put the full conversations and artifacts in `AI-Evidence/phase-5/conversations` and `artifacts`, and zip them as
     `Team [N] SWE 363-[SEC] - Phase 5 - AI Evidence.zip`.
   - Redact any connection string or `.env` value as `[REDACTED]` before sharing a transcript.
   - The current Claude Code session already contains this planning, dated 2026-12-04, so its transcript counts as Phase 5 evidence.

## Environment variables (`.env.example`)

| Variable | Example | Purpose |
|---|---|---|
| PORT | 5000 | server port |
| MONGODB_URI | `mongodb+srv://<user>:<password>@<cluster>/heatshield` | Atlas connection, real value only in `.env` |
| JWT_SECRET | long random string | signs the auth cookie |
| JWT_EXPIRES_IN | 8h | session length (NFR-6) |
| CLIENT_URL | http://localhost:5173 | allowed CORS origin |
| WEATHER_API_URL | https://api.open-meteo.com/v1/forecast | Open-Meteo base URL, no key |

## Verification

- `npm test` in `BackEnd/` passes the unit tests for heat index, risk level, scheduling checks and distance.
- Every route is run in Postman with a success case and each error case (400, 401, 403, 404, 409).
  Example: a worker calling `POST /api/tasks` gets 403. A task at 12:30 gets 409. A duplicate email on
  register gets 409. A wrong password gets 401 with the generic message.
- After `npm run seed`, run the full app on two terminals (BackEnd `npm run dev`, FrontEnd `npm run dev`)
  and walk through the Phase 4 flows as worker, supervisor and admin against real data. Check data survives
  a page reload, and an incident reported by the worker appears in the supervisor's Incidents and Alerts.
- Stop the network or point `WEATHER_API_URL` at a bad host and confirm the dashboard shows stored data
  with the "live updates unavailable" message.
- `git log` shows commits from all three members. `git grep` for `mongodb+srv://` finds only the placeholder
  in `.env.example` and README.
