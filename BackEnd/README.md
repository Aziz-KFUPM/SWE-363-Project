# HeatShield – Back end (Milestone 5)

REST API for HeatShield, built with **Node.js, Express 5 and MongoDB (Mongoose)**. It serves the React
front end in `../FrontEnd` and implements the Milestone 3 requirements.

## Setup

Requires Node.js 18 or newer and a MongoDB database (MongoDB Atlas free tier or a local MongoDB).

```bash
cd BackEnd
npm install
cp .env.example .env     # then fill in the real values
npm run seed             # load the demo company, users, sites, tasks, incidents
npm run dev              # http://localhost:5050 (restarts on changes)
```

Run the front end in a second terminal: `cd FrontEnd && npm run dev`, then open http://localhost:5173.
Vite forwards every `/api` call to port 5050, so the login cookie works without extra setup.

| Script | What it does |
|---|---|
| `npm run dev` | start with nodemon |
| `npm start` | start with node |
| `npm run seed` | **delete all data** and load the demo data (refuses when `NODE_ENV=production`) |
| `npm test` | unit tests with the built-in `node:test` runner |
| `npm run lint` | oxlint |

## Environment variables

Put these in `BackEnd/.env`. The file is in `.gitignore`, so it is never committed. Never paste the real values into AI tools or chats.

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `MONGODB_URI` | yes | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/heatshield` | database connection |
| `JWT_SECRET` | yes | a long random string | signs the login cookie |
| `PORT` | no | `5050` | API port. Avoid 5000, which macOS uses for AirPlay |
| `JWT_EXPIRES_IN` | no | `8h` | session length (NFR-6) |
| `CLIENT_URL` | no | `http://localhost:5173` | origin allowed by CORS |
| `WEATHER_API_URL` | no | `https://api.open-meteo.com/v1/forecast` | Open-Meteo, no API key needed |

The server stops at startup with a clear message when `MONGODB_URI` or `JWT_SECRET` is missing.

## Demo accounts (after `npm run seed`)

Password for all: `HeatDemo1!`

| Email | Role |
|---|---|
| worker@heatshield.test | Worker (Ali Hassan) |
| supervisor@heatshield.test | Supervisor |
| safety@heatshield.test | Supervisor (Safety Officer) |
| admin@heatshield.test | Administrator |
| new.worker@heatshield.test | Worker who must change the temporary password first |

The seed dates every task relative to the current time in Asia/Riyadh, so the first worker task can be checked into right after seeding.

## Folder structure

```
BackEnd/
  server.js              loads .env, connects to MongoDB, starts Express
  src/
    app.js               middleware, all routers under /api, 404 and error handler
    config/              env.js (loads and checks .env), db.js (mongoose.connect)
    models/              Mongoose schemas: Company, User, Worksite, WeatherReading, Task,
                         Checklist, Incident, Notification, AuditLog
    routes/              one Express router per resource
    validators/          express-validator rules per resource
    controllers/         request handlers, one file per router
    middleware/          auth (JWT cookie, roles), validate, sanitize, upload, notFound, errorHandler
    services/            shared logic: geo, risk, weather, scheduling, notify, audit, workday
    utils/               AppError, time helpers, JSON options
    seed/seed.js         demo data
  tests/                 unit tests (node:test)
  postman/               Postman collection with tests for every route
```

Every request follows the same path: **router → `requireAuth` / `requireRole` → validator rules →
`validate` → controller → model or service → JSON**. Express 5 forwards errors thrown in async handlers
to `errorHandler`, so controllers simply `throw new AppError(status, message)`.

## Conventions

- All routes start with `/api` and return JSON.
- Errors always have this shape. `details` appears for validation errors, one entry per field:
  ```json
  { "error": { "message": "Validation failed", "details": [{ "field": "email", "message": "Enter a valid email address" }] } }
  ```
- Status codes:

  | Code | Meaning |
  |---|---|
  | 200 | OK |
  | 201 | Created |
  | 204 | Done, no body |
  | 400 | Invalid input |
  | 401 | Not logged in, or wrong credentials |
  | 403 | Wrong role, or the temporary password must be changed first |
  | 404 | Not found, or belongs to another company |
  | 409 | Conflicts with the current state |
  | 500 | Unexpected server error |
- Authentication: `POST /api/auth/login` sets a JWT in an `HttpOnly`, `SameSite=Strict` cookie that expires
  after 8 hours. Passwords are hashed with bcrypt. Every query is limited to the user's company.
- Dates are `YYYY-MM-DD` and times `HH:mm`, both in the company time zone (Asia/Riyadh).
- Request bodies are stripped of keys that start with `$` or contain `.`, and every field is type-checked,
  which blocks NoSQL operator injection.

## Testing

- `npm test` runs unit tests for distance, time, check-in windows, heat index, scheduling checks, live-board states and date ranges.
- Postman: import `postman/HeatShield.postman_collection.json`, run `npm run seed`, then run the collection.
  Every request checks its expected status code. Seed again before each full run, because the run changes
  data (it completes a task and changes a password). The same file runs on the command line:
  `npx newman run postman/HeatShield.postman_collection.json`, from the `BackEnd` folder so the photo files in
  `postman/fixtures/` are found.

---

## API reference

Base URL: `http://localhost:5050/api`. "Auth" lists who may call the route.

### Health

| Method | Path | Auth | Response |
|---|---|---|---|
| GET | `/health` | none | `200 { "status": "ok" }` |

### Auth – Aziz (FR-G1, FR-G2)

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| POST | `/auth/register` | none | `companyName, name, email, phone, password, confirmPassword` | 201 user, sets cookie | 400 fields, 409 email taken |
| POST | `/auth/login` | none | `email, password` | 200 user, sets cookie | 400 missing, 401 "Incorrect email or password" |
| POST | `/auth/logout` | none | – | 204, clears cookie | – |
| GET | `/auth/me` | any user | – | 200 user | 401 |
| POST | `/auth/change-password` | any user, also during first login | `currentPassword, newPassword, confirmPassword` | 200 | 400 weak, mismatch or wrong current password |

Rules:
- Email must be valid and unique.
- Phone must be `+9665XXXXXXXX`.
- Passwords must be 8–64 characters with an uppercase letter, a lowercase letter and a digit.
- Users created with a temporary password get `403 "Change your temporary password first"` on every other route until they change it.

Example: log in

```bash
curl -i -X POST http://localhost:5050/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"worker@heatshield.test","password":"HeatDemo1!"}'
```

```http
HTTP/1.1 200 OK
Set-Cookie: token=eyJhbGciOi...; Max-Age=28800; Path=/; HttpOnly; SameSite=Strict

{
  "user": {
    "id": "6b133414397bcd287baebaad",
    "name": "Ali Hassan",
    "email": "worker@heatshield.test",
    "phone": "+966512345678",
    "role": "worker",
    "language": "English",
    "status": "Active",
    "mustChangePassword": false,
    "company": { "id": "6b133414397bcd287baebaaa", "name": "Desert Maintenance Co.", "timezone": "Asia/Riyadh" }
  }
}
```

Example: register with invalid fields

```bash
curl -X POST http://localhost:5050/api/auth/register -H "Content-Type: application/json" \
  -d '{"companyName":"","name":"Sara","email":"bad","phone":"0551","password":"short","confirmPassword":"x"}'
```

```json
{
  "error": {
    "message": "Validation failed",
    "details": [
      { "field": "companyName", "message": "Company name is required (max 100 characters)" },
      { "field": "email", "message": "Enter a valid email address" },
      { "field": "phone", "message": "Use the Saudi mobile format +9665XXXXXXXX" },
      { "field": "password", "message": "Password must be 8-64 characters with an uppercase letter, a lowercase letter and a digit" },
      { "field": "confirmPassword", "message": "Passwords do not match" }
    ]
  }
}
```

### Profile – Aziz (FR-G3)

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| GET | `/profile` | any user | – | 200 user | 401 |
| PATCH | `/profile` | any user | any of `name, phone, language` (`English` or `Arabic`) | 200 `{ message: "Profile updated", user }` | 400 bad value, or `email`/`role` sent |

```bash
curl -X PATCH http://localhost:5050/api/profile -b cookies.txt -H "Content-Type: application/json" -d '{"email":"x@y.z"}'
# 400 { "error": { "message": "Validation failed", "details": [{ "field": "email", "message": "Email cannot be changed" }] } }
```

### Worker day and task actions – Aziz (FR-W1 to FR-W4)

| Method | Path | Auth | Body | Success | Errors |
|---|---|---|---|---|---|
| GET | `/my/day` | worker | – | 200 day summary | 401, 403 |
| GET | `/tasks/:id` | worker (own tasks), supervisor, admin | – | 200 `{ task, weather, ready }` | 400 bad id, 404 |
| POST | `/tasks/:id/check-in` | worker | `lat, lng` (optional), `reason` | 200 `{ message, task }` | 400 outside the time window or bad coordinates, 409 already checked in, cancelled, or outside 300 m without a reason |
| POST | `/tasks/:id/breaks/start` | worker | – | 200 | 409 not checked in, or a break is already open |
| POST | `/tasks/:id/breaks/end` | worker | – | 200 | 409 no open break |
| POST | `/tasks/:id/complete` | worker | `note` (optional, max 500) | 200, closes any open break | 409 not checked in |
| POST | `/tasks/:id/incomplete` | worker | `reason` (required, max 300) | 200, status `Incomplete` | 400 no reason, 409 not checked in |

Check-in rules (FR-W2):
- Check-in is allowed from 30 minutes before to 60 minutes after the task start, on the task date only.
- The worker must be within 300 m of the site.
- Outside that radius, or with no location, the API returns 409 with the distance and asks for a `reason`. Sending the reason records the check-in as flagged for the supervisor.

Assignment statuses move `Scheduled → In progress ⇄ On break → Completed | Incomplete`.

Example: My Day

```bash
curl http://localhost:5050/api/my/day -b cookies.txt
```

```json
{
  "date": "2026-12-05",
  "time": "00:44",
  "site": { "id": "6b133414397bcd287baebab4", "name": "Worksite B", "project": "Pump Station" },
  "weather": { "temp": 35, "humidity": 42, "heatIndex": 37, "level": "Caution", "fetchedAt": "2026-12-04T21:43:48.644Z" },
  "ready": true,
  "restriction": null,
  "thresholds": { "caution": 32, "high": 40, "extreme": 52 },
  "paused": false,
  "tasks": [
    { "id": "6b133414397bcd287baebab8", "name": "Pump maintenance", "site": { "id": "6b133414397bcd287baebab4", "name": "Worksite B" }, "start": "00:55", "end": "02:55", "status": "Scheduled" }
  ]
}
```

`paused` is true during a restricted period or when the site's level is High or Extreme. `ready` is the result of today's checklist: `true`, `false`, or `null` if it is not submitted yet.

Example: check in 1.1 km from the site without a reason

```bash
curl -X POST http://localhost:5050/api/tasks/6b133414397bcd287baebab8/check-in -b cookies.txt \
  -H "Content-Type: application/json" -d '{"lat":26.315,"lng":50.152}'
```

```json
{ "error": { "message": "You appear to be 1.1 km from the site", "details": [{ "field": "reason", "message": "A reason is required to check in outside the 300 m radius" }] } }
```

Sending the same request with `"reason": "Gate locked, waiting at side entrance"` returns 200:

```json
{
  "message": "Checked in at 00:45 (flagged for your supervisor)",
  "task": {
    "id": "6b133414397bcd287baebab8",
    "name": "Pump maintenance",
    "start": "00:55",
    "end": "02:55",
    "checkInWindow": { "from": "00:25", "to": "01:55" },
    "site": { "id": "6b133414397bcd287baebab4", "name": "Worksite B", "location": { "lat": 26.306, "lng": 50.147 } },
    "myAssignment": {
      "status": "In progress",
      "checkIn": { "time": "00:45", "lat": 26.315, "lng": 50.152, "distance": 1118, "outsideRadius": true, "reason": "Gate locked, waiting at side entrance" },
      "breaks": []
    }
  }
}
```

### Worksites, weather, tasks, checklists – Abdulrahman (FR-SV1 to FR-SV4)

All routes in this section require a supervisor or admin cookie (401 without login, 403 for other roles).
Invalid IDs, inputs or date ranges return 400; records from another company return 404.

| Method and path | Body or query example | Success | Other errors |
|---|---|---|---|
| GET `/worksites?search=Pump` | Optional name or project search | 200 active site array | |
| GET `/worksites/workers` | – | 200 active company workers as `[{id, name}]` | |
| POST `/worksites` | `{"name":"Pump station","location":{"lat":26.306,"lng":50.147},"workers":[]}` | 201 site with `id`, `name`, `location`, `workers`, `status`; optional `project` and `location.address` | 400 invalid workers, 409 duplicate name |
| GET `/worksites/:id` | – | 200 site plus `futureTasks` count | 404 |
| PATCH `/worksites/:id` | `{"project":"Pump replacement"}` | 200 updated site | 404, 409 duplicate name or archived |
| DELETE `/worksites/:id` | – | 200 `{"cancelledTasks":1}`; archives site and notifies affected workers | 404 |
| GET `/weather` | – | 200 `{date, restriction, sites, stale}`; each site contains `site`, `current`, `fetchedAt`, `ready`, `stale` | |
| GET `/weather/:siteId/forecast` | – | 200 `{worksite, date, hourly, fetchedAt, restrictedPeriods, stale}` | 404 missing or archived site |
| POST `/weather/refresh` | – | 200 same as `/weather`; requests live data when the cache is due | |
| GET `/tasks?site=<id>&from=2026-12-07&to=2026-12-13` | Each filter optional | 200 scheduled task array | 404 site |
| POST `/tasks` | `{"name":"Inspect pumps","worksite":"<id>","date":"2026-12-07","start":"07:00","end":"08:00","workers":["<worker-id>"]}` | 201 task with `id`, `assignments`, and `forecastLevel` | 400 invalid time/date or workers, or missing `highRiskReason` for High; 404 site; 409 restricted, Extreme or double-booked |
| PATCH `/tasks/:id` | `{"end":"08:30","highRiskReason":"Supervisor approved the revised plan."}` | 200 updated task | Same checks as create; 404 task or 409 started/cancelled task |
| DELETE `/tasks/:id` | – | 204; cancels the task and notifies assigned workers | 404 task, 409 started task |
| GET `/checklists?site=<id>&date=2026-12-05` | Each filter optional | 200 checklist array, newest date and revision first | 404 site |
| POST `/checklists` | `worksite`, `items: [{name, answer}]`, optional `note` (example below) | 201 checklist with `date`, `ready`, `revision`, and `submittedBy` | 400 incomplete or invalid answers; 404 missing or archived site |

Weather fields include `temp` and `heatIndex` in °C, `humidity` as a percentage, and `level`. If Open-Meteo
is unavailable, `stale` is true and the most recent available reading retains its `fetchedAt` timestamp.
For a task without hourly data, `forecastLevel` is `null`; restricted periods and worker conflicts still apply.

Example: submit today's checklist. Any No sets `ready` to `false` on the saved revision.

```json
{
  "worksite": "<site-id>",
  "items": [
    { "name": "Drinking water", "answer": "No" },
    { "name": "Shaded area", "answer": "Yes" },
    { "name": "Separate rest area", "answer": "Yes" },
    { "name": "Protective equipment", "answer": "Yes" },
    { "name": "First-aid kit", "answer": "Yes" }
  ],
  "note": "Water supply needs replenishment."
}
```

### Incidents, live board, reports, users, rules, notifications – Abdulaziz (FR-W5, FR-SV5 to FR-SV7, FR-A1, FR-A2, FR-N1)

All routes in this section need a login cookie (401 without one). Invalid IDs, inputs or date ranges return 400 with
one message per field; records of another company return 404.

#### Incidents (FR-W5, FR-SV6)

| Method and path | Auth | Body or query | Success | Errors |
|---|---|---|---|---|
| POST `/incidents` | any user | multipart: `worksite`, `type`, `description` (max 1000), optional `task` and `photo` (JPG or PNG, max 5 MB) | 201 `{ message, incident }` with the next `ref` (`INC-018`) and the site's latest `weather` snapshot; supervisors are notified | 400 missing fields or wrong file type/size, 404 unknown site or task not at that site |
| GET `/incidents?site=&status=&from=&to=` | supervisor, admin | all filters optional; `status` is `Open`, `In review` or `Resolved`; dates are report dates in the company time zone | 200 array, newest first | 400 bad filter or end before start |
| GET `/incidents/:id` | supervisor, admin | – | 200 incident with `worksite`, `task`, `reporter`, `notes[]`, `reported: {date, time}` and `photo: {url}` or `null` | 404 |
| GET `/incidents/:id/photo` | supervisor, admin | – | 200 the image | 404 no photo |
| POST `/incidents/:id/notes` | supervisor, admin | `{ "text": "..." }` (1-1000) | 201 updated incident | 400 empty note, 409 already resolved |
| PATCH `/incidents/:id/status` | supervisor, admin | `{ "status": "In review" }` or `{ "status": "Resolved", "note": "..." }` (10-1000) | 200 updated incident; the change is added to `notes`, written to the audit log, and resolving notifies the reporter | 400 missing or short note, 409 already in that status or resolved |

Photos are saved in `uploads/` with a random file name and are only served through the photo route, so other
companies and logged-out users cannot open them. If a report fails after the upload, the file is deleted.

Example: resolve without an action note

```bash
curl -X PATCH http://localhost:5050/api/incidents/6b143c942c4bd8337ebab709/status -b cookies.txt \
  -H "Content-Type: application/json" -d '{"status":"Resolved","note":"ok"}'
# 400 { "error": { "message": "Validation failed", "details": [{ "field": "note", "message": "Enter the action taken (10-1000 characters)" }] } }
```

#### Live board (FR-SV5)

| Method and path | Auth | Query | Success | Errors |
|---|---|---|---|---|
| GET `/live-board?site=&date=` | supervisor, admin | both optional; `date` defaults to today | 200 `{ date, time, rows, counts }` | 400 bad date, 404 unknown site |

Each row is one worker on one task: `worker`, `task`, `site`, `state`, `event`, `checkIn`, `breaks` and `flags`
(`Outside radius`, `Late check-in`). States:

| State | When |
|---|---|
| Not checked in | before the task start |
| Late | start passed, less than 30 minutes, no check-in |
| Missed | 30 minutes after the start with no check-in; supervisors get one `missed-check-in` notification per worker and task, however often the board is opened |
| In progress, On break, Completed, Incomplete | the worker's saved status |

Late and Missed are worked out from the clock and not saved, so a worker can still check in during the rest of
the check-in window (up to 60 minutes after the start); the row then changes to In progress with a `Late check-in` flag.

```json
{
  "date": "2026-12-05",
  "time": "19:30",
  "rows": [
    {
      "id": "6b143c06a93e493069e35233-6b143c03a93e493069e3522a",
      "worker": { "id": "6b143c03a93e493069e3522a", "name": "Fahad Aziz" },
      "task": { "id": "6b143c06a93e493069e35233", "name": "Site inspection", "start": "17:59", "end": "18:59" },
      "site": { "id": "6b143c05a93e493069e3522d", "name": "Worksite B" },
      "state": "In progress",
      "event": "Check-in 18:04",
      "checkIn": { "time": "18:04", "distance": 1120, "reason": "Gate was locked, waited at the side entrance" },
      "breaks": [],
      "flags": ["Outside radius", "Late check-in"]
    }
  ],
  "counts": { "Missed": 1, "In progress": 1, "Not checked in": 3 }
}
```

#### Reports (FR-SV7)

| Method and path | Auth | Query | Success | Errors |
|---|---|---|---|---|
| GET `/reports?from=&to=&site=` | supervisor, admin | `from` and `to` required, `site` optional | 200 summary (below) | 400 missing dates or end before start, 404 unknown site |

The numbers come from two aggregation pipelines (`$facet`, `$unwind`, `$group`, `$lookup`, `$isoWeek`):
- `tasks.scheduled`, `tasks.completed`: worker assignments on scheduled tasks in the range, and how many were completed.
- `tasks.missed`: saved as Missed, or still not checked in 30 minutes after the start (same rule as the live board).
- `tasks.highAuthorizations`: tasks saved at High risk with a written reason.
- `tasks.checklistDone` / `checklistTotal`: site-days up to today with at least one task, and how many had a checklist.
- `incidents.perWeek`, `incidents.byType`, `incidents.byStatus`: incident counts in the company time zone.

```json
{
  "from": "2026-11-01", "to": "2026-12-31", "site": null,
  "tasks": { "scheduled": 7, "completed": 0, "missed": 1, "highAuthorizations": 0, "checklistDone": 1, "checklistTotal": 1 },
  "incidents": {
    "total": 3,
    "perWeek": [{ "year": 2026, "week": "W49", "count": 3 }],
    "byType": [{ "type": "Equipment failure", "count": 1 }, { "type": "Heat-related", "count": 1 }, { "type": "Missing water or shade", "count": 1 }],
    "byStatus": { "Open": 1, "Resolved": 2 }
  },
  "empty": false
}
```

#### Users (FR-A1)

All user routes are for administrators only (403 for other roles).

| Method and path | Body or query | Success | Errors |
|---|---|---|---|
| GET `/users?search=&role=` | optional name/email search and `worker`, `supervisor` or `admin` | 200 array, active users first | 400 bad role |
| POST `/users` | `name`, `email`, `role`, `password` (temporary, strong), optional `title` and `phone` | 201 `{ message, user }` with `mustChangePassword: true` | 400 invalid fields, 409 email in use |
| PATCH `/users/:id` | any of `name`, `email`, `role`, `title` (`""` removes it), `phone` | 200 `{ message, user }` | 400 invalid fields or `password`/`status` sent, 404, 409 email in use or changing your own role |
| POST `/users/:id/deactivate` | – | 200 `{ message, user }`; the user can no longer log in and is removed from worksite crews; past records stay | 404, 409 your own account or already inactive |

A Safety Officer is a `supervisor` with `"title": "Safety Officer"`. Creating, editing and deactivating users is written to the audit log.

```bash
curl -X POST http://localhost:5050/api/users -b admin-cookies.txt -H "Content-Type: application/json" \
  -d '{"name":"Test Worker","email":"test.worker@heatshield.test","role":"worker","password":"TempPass1"}'
# 201 { "message": "User created. Give the temporary password in person; it must be changed at first login.", "user": { ..., "mustChangePassword": true } }
```

#### Safety rules (FR-A2)

| Method and path | Auth | Body | Success | Errors |
|---|---|---|---|---|
| GET `/rules` | admin, supervisor | – | 200 `{ caution, high, extreme, restrictedPeriods, mandatory }` | |
| PUT `/rules` | admin | `caution`, `high`, `extreme` (whole numbers 20-70, strictly increasing) and optional `restrictedPeriods: [{startDate, endDate, dailyStart, dailyEnd}]` (max 10) | 200 `{ saved: true, rules, conflicts }`; supervisors are notified, and again if tasks conflict; written to the audit log | 400 thresholds not increasing, end date before start, or daily end not after daily start; 403 supervisor |
| PUT `/rules?dryRun=true` | admin | same | 200 `{ saved: false, rules, conflicts }`, nothing is saved | 400 as above |

`mandatory` is the national ban (15 June to 15 September, 12:00-15:00). It is always applied and cannot be
changed or removed. `restrictedPeriods` holds only the company's extra periods. `conflicts` lists upcoming scheduled tasks
that fall inside any restricted period, so the administrator sees them in the preview before saving.

```bash
curl -X PUT "http://localhost:5050/api/rules?dryRun=true" -b admin-cookies.txt -H "Content-Type: application/json" \
  -d '{"caution":33,"high":41,"extreme":53,"restrictedPeriods":[{"startDate":"2026-12-06","endDate":"2026-12-06","dailyStart":"06:00","dailyEnd":"09:00"}]}'
```

```json
{
  "saved": false,
  "rules": { "caution": 33, "high": 41, "extreme": 53, "restrictedPeriods": [{ "startDate": "2026-12-06", "endDate": "2026-12-06", "dailyStart": "06:00", "dailyEnd": "09:00" }], "mandatory": { "startDate": "2026-06-15", "endDate": "2026-09-15", "dailyStart": "12:00", "dailyEnd": "15:00" } },
  "conflicts": [{ "id": "6b143c06a93e493069e35234", "name": "Road patching", "date": "2026-12-06", "start": "07:00", "end": "10:00", "site": "Worksite A" }]
}
```

#### Notifications (FR-N1)

| Method and path | Auth | Success | Errors |
|---|---|---|---|
| GET `/notifications` | any user | 200 `{ unread, notifications }`, newest 50 | |
| PATCH `/notifications/:id/read` | any user | 200 the notification with `read: true` | 400 bad id, 404 not found or not yours |
| POST `/notifications/read-all` | any user | 200 `{ updated }` | |

Notifications are created by the server for: new and changed task assignments (`task`), new incidents and resolved
incidents (`incident`), missed check-ins (`missed-check-in`) and rule changes (`rules`). Each has a `link` to the page
that shows it. Other modules send them through `services/notify.js`.

## Team workflow

Every route is implemented. Each member owns the files below: pull, edit only your own files, and push.

| Owner | Files |
|---|---|
| Aziz | `server.js`, `src/app.js`, `src/config/*`, `src/middleware/*` except `upload.js`, `src/utils/*`, models `Company`, `User`, routes, validators and controllers for `auth`, `profile`, `my`, `attendance`, services `geo`, `workday`, `src/seed/seed.js`, `tests/geo.test.js`, `tests/time.test.js` |
| Abdulrahman | models `Worksite`, `WeatherReading`, `Task`, `Checklist`, routes, validators and controllers for `worksites`, `weather`, `tasks`, `checklists`, services `risk`, `weather`, `scheduling`, `tests/risk.test.js`, `tests/scheduling.test.js` |
| Abdulaziz | models `Incident`, `Notification`, `AuditLog`, routes, validators and controllers for `incidents`, `liveBoard`, `reports`, `users`, `rules`, `notifications`, services `notify`, `audit`, `period`, `middleware/upload.js`, `tests/liveBoard.test.js`, `tests/period.test.js`, `postman/fixtures/` |

The models written for teammates already hold the agreed fields, because the seed and the worker endpoints use them.
Add validation and indexes freely, but do not rename fields without telling the team.
