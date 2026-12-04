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
  | 501 | Not implemented yet |
- Authentication: `POST /api/auth/login` sets a JWT in an `HttpOnly`, `SameSite=Strict` cookie that expires
  after 8 hours. Passwords are hashed with bcrypt. Every query is limited to the user's company.
- Dates are `YYYY-MM-DD` and times `HH:mm`, both in the company time zone (Asia/Riyadh).
- Request bodies are stripped of keys that start with `$` or contain `.`, and every field is type-checked,
  which blocks NoSQL operator injection.

## Testing

- `npm test` runs unit tests for distance, time and check-in window helpers. Abdulrahman's risk and scheduling tests are listed as TODO.
- Postman: import `postman/HeatShield.postman_collection.json`, run `npm run seed`, then run the collection.
  Every request checks its expected status code. Seed again before each full run, because the run changes
  data (it completes a task and changes a password). The same file runs on the command line:
  `npx newman run postman/HeatShield.postman_collection.json`.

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

> TODO: to be documented by Abdulrahman – for every route add the body, success response, errors and one example, like the sections above.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/worksites?search=` | supervisor, admin | list sites |
| POST | `/worksites` | supervisor, admin | create site with workers |
| GET | `/worksites/:id` | supervisor, admin | one site |
| PATCH | `/worksites/:id` | supervisor, admin | edit site |
| DELETE | `/worksites/:id` | supervisor, admin | archive site, cancel its future tasks |
| GET | `/weather` | supervisor, admin | dashboard cards |
| GET | `/weather/:siteId/forecast` | supervisor, admin | hourly forecast |
| POST | `/weather/refresh` | supervisor, admin | refresh from Open-Meteo |
| GET | `/tasks?site=&from=&to=` | supervisor, admin | planner week |
| POST | `/tasks` | supervisor, admin | schedule with restricted and risk checks |
| PATCH | `/tasks/:id` | supervisor, admin | edit with the same checks |
| DELETE | `/tasks/:id` | supervisor, admin | cancel |
| GET | `/checklists?site=&date=` | supervisor, admin | checklists |
| POST | `/checklists` | supervisor, admin | submit checklist |

### Incidents, live board, reports, users, rules, notifications – Abdulaziz (FR-W5, FR-SV5 to FR-SV7, FR-A1, FR-A2, FR-N1)

> TODO: to be documented by Abdulaziz – for every route add the body, success response, errors and one example, like the sections above.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/incidents` | any user | report incident, multipart with optional `photo` |
| GET | `/incidents?site=&status=&from=&to=` | supervisor, admin | list |
| GET | `/incidents/:id` | supervisor, admin | details |
| POST | `/incidents/:id/notes` | supervisor, admin | add action note |
| PATCH | `/incidents/:id/status` | supervisor, admin | review or resolve |
| GET | `/live-board?site=&date=` | supervisor, admin | check-in status per worker |
| GET | `/reports?from=&to=&site=` | supervisor, admin | compliance summary |
| GET | `/users?search=&role=` | admin | list users |
| POST | `/users` | admin | create user with temporary password |
| PATCH | `/users/:id` | admin | edit user |
| POST | `/users/:id/deactivate` | admin | deactivate user |
| GET | `/rules` | admin, supervisor | safety rules |
| PUT | `/rules` | admin | update rules |
| GET | `/notifications` | any user | own notifications |
| PATCH | `/notifications/:id/read` | any user | mark one read |
| POST | `/notifications/read-all` | any user | mark all read |

## Team workflow

Every file starts with a `// TODO: to be implemented by <name>` line until its owner finishes it. Pull, edit only your own files, and push.
Routes that are not built yet answer `501 Not implemented yet`. When the last one is done, delete `src/utils/notImplemented.js`.

| Owner | Files |
|---|---|
| Aziz | `server.js`, `src/app.js`, `src/config/*`, `src/middleware/*` except `upload.js`, `src/utils/*`, models `Company`, `User`, routes, validators and controllers for `auth`, `profile`, `my`, `attendance`, services `geo`, `workday`, `src/seed/seed.js`, `tests/geo.test.js`, `tests/time.test.js` |
| Abdulrahman | models `Worksite`, `WeatherReading`, `Task`, `Checklist`, routes, validators and controllers for `worksites`, `weather`, `tasks`, `checklists`, services `risk`, `weather`, `scheduling`, `tests/risk.test.js`, `tests/scheduling.test.js` |
| Abdulaziz | models `Incident`, `Notification`, `AuditLog`, routes, validators and controllers for `incidents`, `liveBoard`, `reports`, `users`, `rules`, `notifications`, services `notify`, `audit`, `middleware/upload.js` |

The models written for teammates already hold the agreed fields, because the seed and the worker endpoints use them.
Add validation and indexes freely, but do not rename fields without telling the team.
