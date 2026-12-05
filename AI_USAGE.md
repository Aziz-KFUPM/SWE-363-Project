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
JWT secrets, or private `.env` values were pasted into the AI chats.

| Member                   | Tool and model                                             | Files affected                                                                                                                                                                                                                                                                                                                                                                                                  | Evidence                                                                                                                                      |
| ------------------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Abdul Azziz Alkhatib     | Claude Code (Claude Opus 5.5)                              | `BackEnd/` scaffold, `server.js`, `src/app.js`, `config/`, `middleware/`, `utils/`, Company and User models, auth, profile, my-day and attendance routes, validators and controllers, `services/geo.js` and `workday.js`, seed, tests, Postman collection, `BackEnd/README.md`, teammate stub files; front-end `api.js`, `AuthContext.jsx`, guest, profile and worker pages, `vite.config.js`; root `README.md` | C03, A05, A06, A07, A08                                                                                                                       |
| Abdulrahman Dhaer Khatib | OpenCode (OpenAI GPT-6.2 Sol)                              | Worksites, weather, tasks and scheduling, and checklist APIs; four supervisor pages; unit tests, Postman requests, API documentation, and own Phase 5 AI usage records                                                                                                                                                                                                                                          | [C04](AI-Evidence/phase-5/conversations/C04-opencode-session-2026-12-05.md), [A09](AI-Evidence/phase-5/artifacts/A09-supervisor-changes.diff) |
| Abdulaziz Saleh          | <!-- TODO (Abdulaziz): tool and model, or "No AI used" --> | <!-- TODO -->                                                                                                                                                                                                                                                                                                                                                                                                   | <!-- TODO -->                                                                                                                                 |

How AI was used by Abdul Azziz Alkhatib:

- **Decisions were mine.** I chose the work split, the database (MongoDB Atlas with Mongoose) and the weather API (Open-Meteo), and approved the plan before any code was written.
- **I asked questions until I understood the code.** For example: what each folder holds and how a request flows through it, why `env.js`, `db.js` and `notFound.js` exist, which `.env` values are needed, and how the JWT secret is chosen. I checked the answers against the code.
- **I tested instead of only trusting the output.** The API was run with unit tests, cURL and the full Postman collection, covering every success and error case. I set up Atlas myself, fixed its network access when the first connection failed, and verified seed, login and My Day against the real database. Testing found real problems, which were fixed before committing.

How AI was used by Abdulrahman Dhaer Khatib:

- **Implementation and explanation.** OpenCode implemented the four supervisor features. I asked it to explain the request flow, why it chose its approaches, what the alternatives were, and how to demonstrate each feature.
- **Verification.** OpenCode ran 12 unit tests, 27 Postman requests against local MongoDB, a local weather fixture, and a front-end build. It checked that `.env` was ignored by Git and verified the shared database connection, API health, and supervisor login after a connection timeout and retry.
- **Evidence.** OpenCode exported the visible conversation, verified the implementation patch against the committed code, and updated my declaration and usage log.
