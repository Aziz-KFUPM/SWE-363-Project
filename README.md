# HeatShield: Outdoor Work Safety Planner

SWE 363 term project. HeatShield helps outdoor-work companies plan shifts around heat risk.
Workers see their tasks and conditions, supervisors plan shifts, check sites and follow incidents,
and administrators manage users and safety rules.

- **Milestone 4 (front end):** React app in `FrontEnd/`.
- **Milestone 5 (back end):** Node.js, Express and MongoDB REST API in `BackEnd/`. The front end calls it through `FrontEnd/src/api.js`.
  Full setup, environment variables and API documentation are in [BackEnd/README.md](BackEnd/README.md).

## Setup and run

Requires Node.js 18 or newer and a MongoDB database (MongoDB Atlas or local).

```bash
# 1. Back end (terminal 1)
cd BackEnd
npm install
cp .env.example .env        # fill in MONGODB_URI and JWT_SECRET, never commit .env
npm run seed                # demo data
npm run dev                 # http://localhost:5050

# 2. Front end (terminal 2)
cd FrontEnd
npm install
npm run dev                 # http://localhost:5173, /api is forwarded to port 5050
```

Environment variables (details in [BackEnd/README.md](BackEnd/README.md#environment-variables)):

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | signs the login cookie |
| `PORT` | no | API port, default 5050 |
| `JWT_EXPIRES_IN` | no | session length, default 8h |
| `CLIENT_URL` | no | front-end origin for CORS |
| `WEATHER_API_URL` | no | Open-Meteo forecast URL, no key needed |

Tests: `cd BackEnd && npm test` for unit tests. The Postman collection in `BackEnd/postman/` holds a request with an expected status for every route.

## Usage

After `npm run seed`, log in with one of the demo accounts (password for all: `HeatDemo1!`):

| Email | Role | Home page |
|---|---|---|
| worker@heatshield.test | Worker | /my-day |
| supervisor@heatshield.test | Supervisor | /dashboard |
| safety@heatshield.test | Safety Officer | /dashboard |
| admin@heatshield.test | Administrator | /users |
| new.worker@heatshield.test | Worker, must change the temporary password first | /first-login |

Example flow: log in as the worker, open the first task (it starts a few minutes after seeding), check in,
start and end a break, then mark it complete. Reload the page: the status is kept in MongoDB.

## Screens and requirements

| Area | Screens | Requirements |
|---|---|---|
| Guest | Landing, Register, Login, First login | FR-G1, FR-G2 |
| All users | Profile, Notifications | FR-G3, FR-N1 |
| Worker | My Day, Work conditions, Task details, Report incident | FR-W1 to FR-W5 |
| Supervisor | Worksites, Risk dashboard, Shift planner, Checklist, Live board, Incidents, Reports | FR-SV1 to FR-SV7 |
| Administrator | User management, Safety rules | FR-A1, FR-A2 |

The design reference is the 18 Figma wireframes from the Phase 3 requirements document:
[HeatShield Figma designs](https://www.figma.com/design/CYMV4CboQ1SK9QHGyVE2XN) (view only).

## Responsive design

One stylesheet serves desktop and phone. Below 768 px the sidebar stacks above the content, forms and
card grids collapse to one column, tables scroll sideways inside their container, and all buttons are at
least 44 px tall with 16 px text.

## Interactive features

Every screen is interactive: form validation with inline errors, modals for confirmations,
filters and search, status changes (check in, break, complete), charts drawn with plain SVG and divs,
print-friendly reports, and notifications that mark as read and link to their pages.
Login, registration, profile and the worker screens are saved in MongoDB through the API. The remaining
screens are being switched from `mock.js` to the API by their owners during Milestone 5.

## Built with

Front end: React 19, React Router 7, Vite, one plain CSS file (`src/styles.css`). No UI or chart libraries.
See [FrontEnd/README.md](FrontEnd/README.md) for the folder structure and coding rules.

Back end: Node.js, Express 5, MongoDB with Mongoose, bcryptjs, jsonwebtoken (HttpOnly cookie), express-validator,
multer, Open-Meteo for weather. See [BackEnd/README.md](BackEnd/README.md).

## Repository layout

```
BackEnd/         Express API (src/routes, controllers, models, middleware, services), see BackEnd/README.md
FrontEnd/        React app (src/pages, src/components, src/api.js, src/data/mock.js)
AI-Declaration/  AI usage declaration
AI-Evidence/     AI conversations and generated artifacts
AI_USAGE.md      AI tools used and files affected
```

## Team

| Member | KFUPM ID | Role and files |
|---|---|---|
| Abdul Azziz Alkhatib | 202372090 | App shell, routing, shared components, mock data, guest pages, Profile, worker pages |
| Abdulrahman Dhaer Khatib | 202460820 | Supervisor pages: Worksites, Risk dashboard, Shift planner, Checklist |
| Abdulaziz Saleh | 202456880 | Live board, Incidents, Reports, User management, Safety rules, Notifications |
