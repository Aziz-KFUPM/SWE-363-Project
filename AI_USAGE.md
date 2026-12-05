# AI Usage

## Phase 4 – Front-End

All members used **Claude Code** (Anthropic) inside VS Code. Full conversations and generated artifacts are in
[`AI-Evidence/`](AI-Evidence/) and the signed declaration is in [`AI-Declaration/`](AI-Declaration/).

| Member                   | Tool and model                                        | Files affected                                                                                                                                                                                           | Evidence           |
| ------------------------ | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Abdul Azziz Alkhatib     | Claude Code (Claude Fable 5.1)                        | `FrontEnd/` project setup, `src/App.jsx`, `AuthContext.jsx`, `styles.css`, `data/mock.js`, `validate.js`, `src/components/*`, guest pages, `Profile.jsx`, worker pages, stub pages, `FrontEnd/README.md` | C01, A01, A02, A03 |
| Abdulrahman Daher Khatib | Claude Code (Claude Fable 5.1), same session as C01   | `src/pages/supervisor/Worksites.jsx`, `RiskDashboard.jsx`, `ShiftPlanner.jsx`, `Checklist.jsx`, small additions to `styles.css`, `validate.js`, `data/mock.js`                                           | C01, A01           |
| Abdulaziz Saleh          | Claude Code (Claude Opus 5.5, then Claude Sonnet 5.5) | `src/pages/supervisor/LiveBoard.jsx`, `Incidents.jsx`, `Reports.jsx`, `src/pages/admin/Users.jsx`, `SafetyRules.jsx`, `src/pages/Notifications.jsx`, small additions to `styles.css` and `data/mock.js`  | C02, A04           |

Every member reviewed the generated code and can explain it.

## Phase 5 – Back-End

Conversations and generated artifacts are in [`AI-Evidence/phase-5/`](AI-Evidence/phase-5/), and the declaration is
[`AI-Declaration/phase-5-ai-declaration.md`](AI-Declaration/phase-5-ai-declaration.md). No shared database credentials,
JWT secrets, or private `.env` values were pasted into the AI chats, except in C05. There, Abdulaziz Saleh pasted the shared
`.env` so Claude Code could create the file. Those values are replaced with `[REDACTED]` in the evidence.

| Member                   | Tool and model                                             | Files affected                                                                                                                                                                                                                                                                                                                                                                                                  | Evidence                                                                                                                                      |
| ------------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Abdul Azziz Alkhatib     | Claude Code (Claude Opus 5.5)                              | `BackEnd/` scaffold, `server.js`, `src/app.js`, `config/`, `middleware/`, `utils/`, Company and User models, auth, profile, my-day and attendance routes, validators and controllers, `services/geo.js` and `workday.js`, seed, tests, Postman collection, `BackEnd/README.md`, teammate stub files; front-end `api.js`, `AuthContext.jsx`, guest, profile and worker pages, `vite.config.js`; root `README.md` | C03, A05, A06, A07, A08                                                                                                                       |
| Abdulrahman Dhaer Khatib | OpenCode (OpenAI GPT-6.2 Sol)                              | Worksites, weather, tasks and scheduling, and checklist APIs; four supervisor pages; unit tests, Postman requests, API documentation, and own Phase 5 AI usage records                                                                                                                                                                                                                                          | [C04](AI-Evidence/phase-5/conversations/C04-opencode-session-2026-12-05.md), [A09](AI-Evidence/phase-5/artifacts/A09-supervisor-changes.diff) |
| Abdulaziz Saleh          | Claude Code (Claude Opus 5.5)                              | Incident, Notification and AuditLog models; incidents (with photo upload), live board, reports, users, rules and notifications routes, validators and controllers; services `notify`, `audit`, `period`; `middleware/upload.js`; two unit test files, my Postman folder and fixtures, my section of `BackEnd/README.md`; front-end Live Board, Incidents, Reports, Users, Safety Rules, Notifications, Report Incident and the header unread count | [C05](AI-Evidence/phase-5/conversations/C05-claude-code-session-2026-12-05.md), [A10](AI-Evidence/phase-5/artifacts/A10-abdulaziz-claude-output/), A11 |

How AI was used by Abdul Azziz Alkhatib:

- **Decisions were mine.** I chose the work split, the database (MongoDB Atlas with Mongoose) and the weather API (Open-Meteo), and approved the plan before any code was written.
- **I asked questions until I understood the code.** For example: what each folder holds and how a request flows through it, why `env.js`, `db.js` and `notFound.js` exist, which `.env` values are needed, and how the JWT secret is chosen. I checked the answers against the code.
- **I tested instead of only trusting the output.** The API was run with unit tests, cURL and the full Postman collection, covering every success and error case. I set up Atlas myself, fixed its network access when the first connection failed, and verified seed, login and My Day against the real database. Testing found real problems, which were fixed before committing.

How AI was used by Abdulrahman Dhaer Khatib:

- **Implementation and explanation.** OpenCode implemented the four supervisor features. I asked it to explain the request flow, why it chose its approaches, what the alternatives were, and how to demonstrate each feature.
- **Verification.** OpenCode ran 12 unit tests, 27 Postman requests against local MongoDB, a local weather fixture, and a front-end build. It checked that `.env` was ignored by Git and verified the shared database connection, API health, and supervisor login after a connection timeout and retry.
- **Evidence.** OpenCode exported the visible conversation, verified the implementation patch against the committed code, and updated my declaration and usage log.

How AI was used by Abdulaziz Saleh:

- **Implementation.** Claude Code implemented my six features on the existing structure and switched my seven pages from
  `mock.js` to the API. It kept the fields agreed in the plan. It changed one detail of the plan, so that it would not
  break Aziz's check-in window: the live board works out Late and Missed instead of saving them.
- **Understanding.** I asked it to explain each part I would have to defend: the incident flow and file cleanup, the
  Late/Missed rule and duplicate alerts, `$facet` in reports, first login and deactivation, the rules preview, the
  unread count, and company isolation. It also named three limitations that are not fixed in this submission.
- **Verification.** Tests ran against a separate test database that was dropped afterwards:
  - 19 unit tests
  - cURL for each success and error case
  - the full Postman collection with Newman: 120 requests, 133 checks, all three members' folders
  - a front-end build and lint
- **Secrets.** I pasted the shared `.env` into the chat to create the file, which I should not have done. The values are
  `[REDACTED]` in the evidence by `AI-Evidence/phase-5/redact_secrets.py`, and the database password should be changed.

## Phase 6 – Deployment

**Live application:** [HeatShield on Vercel](https://swe-363-project-nq2h.vercel.app/)

A Abdulaziz Alkhatib configured the live Vercel deployment and walked the rest of the team through it. Based on that handoff, we used AI to understand how to connect the React front end to the Express API in production, which Vercel project settings to use, and how to set up automatic deployments from the connected Git repository.

Abdulrahman Daher Khatib used OpenCode (OpenAI GPT-6.2 Sol) to compare deployment approaches, check the public URL, and draft this summary, the video script, and the slides. The public landing page rendered on desktop and mobile, its login link opened the login page, and [`/api/health`](https://swe-363-project-nq2h.vercel.app/api/health) returned `{"status":"ok"}`.
