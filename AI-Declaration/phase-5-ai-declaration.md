# AI Usage Declaration – SWE 363 Term Project

<!-- Team: each member fills their own block and Usage Log rows, signs Part D, then the last member exports this file to PDF as "Team [N] SWE 363-[SEC] - Phase 5 - AI Declaration.pdf". -->

---

## Part A – Team Information

| Field             | Value                                                         |
| ----------------- | ------------------------------------------------------------- |
| Team numbers      | 202372090, 202460820, 202456880                               |
| Section           | 2                                                             |
| Project title     | HeatShield: Outdoor Work Safety Planner                       |
| Milestone (Phase) | Phase 5 – Back-end implementation (Node.js, Express, MongoDB) |
| Submission date   | 2026-12-05                                                    |

## Part B – Individual Declarations

_Each member completes one block and ticks one option. Repeat for every member._

**Member: Abdul Azziz Alkhatib – 202372090 – Back-end core, authentication, profile and worker APIs; front-end integration**

[x] **Option 1 – I used AI tools in this milestone.**

- Tools and models: Claude Code (Anthropic, model Claude Opus 5.5) running inside VS Code.
- Purposes:
  - **Planning.** I gave Claude Code the Milestone 5 brief and asked for a plan for three people. Before it wrote the plan, I answered its questions and made the decisions myself: the work split mirrors our front-end split, Mongoose with MongoDB Atlas for the database, and Open-Meteo for weather. I reviewed and approved the plan before any code was written.
  - **Implementation.** I asked Claude Code to implement only my part and to create my teammates' files as ready stubs marked `// TODO: to be implemented by <name>`, so each of us edits only our own files. My part covers the Express structure, configuration, middleware, Company and User models, authentication, profile, My Day, task details, check-in, breaks, complete and incomplete, the seed script, tests, the Postman collection and the README API docs. It also covers wiring the guest, profile and worker pages to the API.
  - **Asking questions to understand the code, not just accepting it.** I asked Claude Code to explain:
    - the folder structure, what each directory holds, and how a request travels through it
    - why `config/env.js` and `config/db.js` exist and that they run once at startup
    - why there is a separate `notFound.js` middleware
    - which `.env` values are really required
    - whether the database must be created by hand
    - how the JWT secret should be written and how its value is chosen

    I checked each answer against the code.

  - **Setting up and testing, not only trusting the AI.** I created the MongoDB Atlas cluster and my own `.env` myself, and never pasted its values into the AI. Then I had Claude Code check the `.env` with a script that printed only pass/fail results.
    - The first connection test to Atlas failed. I fixed the Network Access setting in Atlas and asked for the test to be run again.
    - It then connected, the seed loaded the demo data, and logging in as a worker and loading My Day returned the right site, tasks and weather from Atlas.
    - Earlier in the session, the code was tested with the unit tests, cURL requests for every success and error case, and a full run of the Postman collection with Newman against a local MongoDB.
    - That testing found real problems, which were fixed before I committed:
      - port 5000 was blocked by macOS AirPlay, so the API moved to 5050
      - the root `.gitignore` was hiding `.env.example`
      - validation errors showed a generic "Invalid value" message
      - the test command did not find the test files
  - **Documentation.** I had Claude Code draft this declaration, the Phase 5 section of `AI_USAGE.md` and the evidence folder.
- Parts of the deliverable affected:
  - `project-code/BackEnd/` (commit `f720f58`):
    - `server.js`, `src/app.js`
    - `src/config/*`, `src/middleware/*`, `src/utils/*`
    - `src/models/Company.js`, `User.js`
    - auth, profile, my and attendance routes, validators and controllers
    - `src/services/geo.js`, `workday.js`
    - `src/seed/seed.js`, `tests/geo.test.js`, `time.test.js`
    - `postman/HeatShield.postman_collection.json`, `README.md`, `.env.example`
    - the teammate stub files
  - `project-code/FrontEnd/`: `src/api.js`, `AuthContext.jsx`, `App.jsx`, `Layout.jsx`, `PageTitle.jsx`, guest pages, `Profile.jsx`, worker pages, `vite.config.js`, `README.md`.
  - Root `README.md` and `.gitignore`.
- Usage Log IDs (Part C): C03, A05, A06, A07, A08

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[ ] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: Abdul Azziz Alkhatib Date: 2026-12-05

---

**Member: Abdulrahman Dhaer Khatib – 202460820 – Worksites, weather, tasks and scheduling, checklists APIs**

[x] **Option 1 – I used AI tools in this milestone.**

- Tools and models: OpenCode (OpenAI GPT-6.2 Sol).
- Purposes:
  - Implement my assigned Milestone 5 features using the existing project structure. I asked OpenCode to explain the request flow, its design choices and alternatives, and how to demonstrate the main features.
  - Verify the implementation. OpenCode ran 12 unit tests, 27 supervisor Postman requests against local MongoDB, and the front-end build. It also checked weather caching and fallback, High/Extreme scheduling, and checklist readiness with a local weather fixture.
  - Check my local `.env` without displaying its values. OpenCode confirmed Git ignores it and diagnosed an initial connection timeout to the shared MongoDB cluster. A later retry passed, and OpenCode verified the site loaded and the demo supervisor could log in through the running front end.
  - Update my AI declaration and evidence from the same OpenCode session.
- Parts of the deliverable affected: Worksites, weather, tasks and checklists in `BackEnd/`, their four supervisor pages in `FrontEnd/`, the corresponding tests and API documentation, and my Phase 5 AI usage records.
- Usage Log IDs (Part C): C04, A09.

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[ ] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: Abdulrahman Daher Khatib Date: 2026/12/05

---

**Member: Abdulaziz Saleh – 202456880 – Incidents, live board, reports, users, safety rules, notifications APIs**

[x] **Option 1 – I used AI tools in this milestone.**

- Tools and models: Claude Code (Anthropic, model Claude Opus 5.5) running inside VS Code.
- Purposes:
  - **Finding what was left.** I asked Claude Code what remained for my part. It listed my stub routes, the pages still on `mock.js`, my Postman folder, my API docs and my AI records.
  - **Setup.** I created `BackEnd/.env` with the shared values from my teammates. Git already ignored it, and Claude Code confirmed that with `git check-ignore`. The first connection to Atlas failed. Claude Code traced it to my network blocking the DNS lookup that `mongodb+srv://` links need, and rewrote my local link in the plain `mongodb://` form for the same cluster. That change is only in my own `.env`.
  - **Implementation.** Claude Code implemented my part on the existing structure, without renaming the fields agreed in the plan:
    - Incidents with photo upload (multer), live board, reports (aggregation pipelines with `$facet`), users, safety rules and notifications.
    - The `Incident`, `Notification` and `AuditLog` models, and the `notify`, `audit` and `period` services.
    - My seven front-end pages and the header's unread count, switched from `mock.js` to the API.
    - It also deleted the `notImplemented.js` placeholder.
  - **One design decision.** The plan said the live board should save "Missed" 30 minutes after the start. Claude Code pointed out that this would block Aziz's check-in, which allows check-in up to 60 minutes after the start. So Late and Missed are worked out from the clock and not saved. A keyed notification makes sure supervisors are alerted only once per missed check-in.
  - **Asking questions to understand the code.** I asked Claude Code to explain:
    - the path of an incident report from the React form to MongoDB, and what happens to the uploaded file when validation fails
    - what the live board shows at 29 and at 30 minutes, and how duplicate alerts are prevented
    - what `$facet` does in the reports controller and why it is used
    - how first-login password change is enforced, and what deactivation does to worksite memberships
    - how `dryRun=true` previews rule conflicts, and what saving the rules does
    - why the unread count is calculated separately from the newest 50 notifications
    - how a supervisor is kept to their own company's incidents
  - **Limitations found.** While answering, Claude Code pointed out three limitations that are not fixed in this submission:
    - A photo can be deleted if an error happens after the incident is already saved.
    - A deactivated worker's upcoming tasks stay assigned to them.
    - Saving new thresholds does not flag tasks that become Extreme.
  - **Testing.** Claude Code tested the code against a separate database on the same cluster (`heatshield_abdulaziz_test`), which it dropped afterwards, so my teammates' data was not touched:
    - 19 unit tests pass, including 7 new ones for live-board states and date ranges.
    - cURL checks covered each success and error case.
    - The full Postman collection passed with Newman: 120 requests and 133 checks, including Aziz's and Abdulrahman's folders.
    - The front end builds, and lint shows no warnings in my files.
    - Testing found and fixed one problem: the checklist rate in reports counted future days.
  - **Secrets.** I pasted the contents of the shared `.env` into the chat so Claude Code could create the file. Following the rule in `AI-Evidence/phase-5/README.md`, those values are replaced with `[REDACTED]` in the evidence by `redact_secrets.py`. Nothing else in the conversation was changed.
  - **Documentation.** I had Claude Code draft my part of this declaration, my rows in `AI_USAGE.md` and Part C, and my entries in the evidence folder. I reviewed them before signing.
- Parts of the deliverable affected:
  - `BackEnd/`:
    - models `Incident.js`, `Notification.js`, `AuditLog.js`
    - routes, validators and controllers for `incidents`, `liveBoard`, `reports`, `users`, `rules`, `notifications`
    - `src/services/notify.js`, `audit.js`, `period.js`, and `src/middleware/upload.js`
    - `tests/liveBoard.test.js`, `tests/period.test.js`
    - my folder in `postman/HeatShield.postman_collection.json`, and `postman/fixtures/`
    - my section of `README.md`
    - deleted `src/utils/notImplemented.js`
  - `FrontEnd/src/`: `components/Layout.jsx` (unread count), `pages/Notifications.jsx`, `pages/supervisor/LiveBoard.jsx`, `Incidents.jsx`, `Reports.jsx`, `pages/admin/Users.jsx`, `SafetyRules.jsx`, `pages/worker/ReportIncident.jsx`.
  - One line in the root `README.md`.
- Usage Log IDs (Part C): C05, A10, A11

> I declare that the Usage Log and the attached evidence contain **all** of my AI use in this milestone, with complete and unedited conversations, and that I understand and can explain all AI-assisted content I contributed.

[ ] **Option 2 – I did not use any AI tools in this milestone.**

> I declare that I did **not** use any generative AI tool in my contribution to this milestone. I understand that if this is found to be false, the case will be treated as **plagiarism** according to KFUPM regulations.

Signature: Abdulaziz Saleh Date: 2026-12-05

## Part C – AI Usage Log

_One row per conversation (`C03`, `C04`, ...) or AI-generated artifact (`A05`, `A06`, ...). IDs continue from Phase 4._

| ID  | Member                   | Tool (model)                  | Date(s)                  | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Part of deliverable affected                                                        | What you changed and how you verified it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Evidence file                                                                                             |
| --- | ------------------------ | ----------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| C03 | Abdul Azziz Alkhatib     | Claude Code (Claude Opus 5.5) | 2026-12-04 to 2026-12-05 | Gave Claude Code the Milestone 5 brief. Answered its planning questions and made the key decisions myself: the split mirrors the front end, Mongoose + MongoDB Atlas, Open-Meteo. Had it implement my part and create ready stubs for my teammates' files. Then asked it to explain the folder structure, the request flow, `config/env.js` and `config/db.js`, `notFound.js`, the `.env` values and the JWT secret, and to check my `.env` without showing its values.                                                                                                                         | `BackEnd/`, front-end API wiring, READMEs, `.gitignore`                             | Reviewed and approved the plan before coding. Reviewed the generated code and asked follow-up questions until I could explain each part, checking the answers against the code. Tested rather than trusted: unit tests, cURL for every success and error case (400, 401, 403, 404, 409, 501), a Postman/Newman run of all 37 requests, a NoSQL-injection attempt, and company-isolation checks on a local MongoDB. Then I set up Atlas myself. The first connection failed, I fixed Atlas Network Access, and re-tested: connection, seed, worker login and My Day all worked against Atlas. Testing found problems that were fixed before committing (port 5000 taken by macOS AirPlay, `.env.example` hidden by `.gitignore`, generic validation messages, the test command). No secrets were shared with the AI. | `AI-Evidence/phase-5/conversations/C03-claude-code-session-2026-12-04.md`, `-phase5-only.md` and `.jsonl` |
| A05 | Abdul Azziz Alkhatib     | Claude Code (Claude Opus 5.5) | 2026-12-04 to 2026-12-05 | Back end generated in C03: scaffold, my working code, teammate stubs, seed, tests, Postman collection, README.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `project-code/BackEnd/`                                                             | Reviewed and tested as described in C03. No manual edits after review; identical to commit `f720f58`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `AI-Evidence/phase-5/artifacts/A05-backend-claude-output/`                                                |
| A06 | Abdul Azziz Alkhatib     | Claude Code (Claude Opus 5.5) | 2026-12-04               | Milestone 5 plan for three people (stack, folder structure, conventions, schema design, API per owner, steps, verification), written from the brief and my answers.                                                                                                                                                                                                                                                                                                                                                                                                                             | Back-end design and team split                                                      | Read in full and approved before coding; used to assign the back-end work.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `AI-Evidence/phase-5/artifacts/A06-milestone5-plan.md`                                                    |
| A07 | Abdul Azziz Alkhatib     | Claude Code (Claude Opus 5.5) | 2026-12-04 to 2026-12-05 | Front-end changes connecting my pages to the API (`api.js`, Vite proxy, `AuthContext`, guest, profile and worker pages) and README updates.                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `project-code/FrontEnd/`, root `README.md`, `.gitignore`                            | Checked through the Vite proxy with the login cookie and against the API responses. `changes.diff` shows the exact change from the Phase 4 version. No manual edits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `AI-Evidence/phase-5/artifacts/A07-frontend-and-docs-changes/`                                            |
| A08 | Abdul Azziz Alkhatib     | Claude Code (Claude Opus 5.5) | 2026-12-05               | First draft of this declaration, the Phase 5 section of `AI_USAGE.md`, and the `AI-Evidence/phase-5/` folder.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `AI-Declaration/phase-5-ai-declaration.md`, `AI_USAGE.md`, `AI-Evidence/phase-5/`   | Reviewed by me. Teammates complete their own blocks, rows and signatures before the PDF export.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `AI-Evidence/phase-5/conversations/C03-claude-code-session-2026-12-04.md`                                 |
| C04 | Abdulrahman Dhaer Khatib | OpenCode (OpenAI GPT-6.2 Sol) | 2026-12-05               | Implement my features, explain the design and alternatives, check my local setup, run the site, and update my AI records.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Worksites, Risk Dashboard, Shift Planner, Daily Checklist, Phase 5 AI documentation | OpenCode verified the implementation locally with tests and a build, then confirmed shared MongoDB connectivity, API health, and demo supervisor login after an initial timeout. It confirmed that `.env` is ignored and displayed no secret values.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `AI-Evidence/phase-5/conversations/C04-opencode-session-2026-12-05.md`                                    |
| A09 | Abdulrahman Dhaer Khatib | OpenCode (OpenAI GPT-6.2 Sol) | 2026-12-05               | Implement the supervisor APIs and connect the existing screens; add API tests and documentation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `BackEnd/` and `FrontEnd/`                                                          | The recorded patch matches the `BackEnd/` and `FrontEnd/` changes in commit `c71b0fc` against `8b00c90`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `AI-Evidence/phase-5/artifacts/A09-supervisor-changes.diff`                                               |
| C05 | Abdulaziz Saleh          | Claude Code (Claude Opus 5.5) | 2026-12-05               | Asked what remained for my part. Set up `BackEnd/.env` and had Claude Code fix the Atlas connection: my network blocks the DNS lookup `mongodb+srv://` needs, so my local link uses the `mongodb://` form. Had it implement incidents with photo upload, live board, reports, users, safety rules and notifications, switch my pages to the API, add my Postman folder and API docs. Then asked it to explain the incident flow and file cleanup, the Late/Missed rule and duplicate alerts, `$facet`, first-login and deactivation, the rules preview, the unread count and company isolation. | `BackEnd/`, `FrontEnd/src/`, root `README.md`                                       | Testing used a separate test database on the same cluster, dropped afterwards. Results: 19 unit tests, cURL for each success and error case, and the full Postman collection with Newman (120 requests, 133 checks, all three folders). The front end builds and lints with no warnings in my files. Testing found and fixed a wrong checklist rate in reports. Claude Code named three limitations that are not fixed: photo cleanup after a failed notification, upcoming tasks of deactivated workers, and tasks that become Extreme under new thresholds. I pasted the shared `.env` values into the chat; they are `[REDACTED]` in the evidence.                                                                                                                                                               | `AI-Evidence/phase-5/conversations/C05-claude-code-session-2026-12-05.md` and `.jsonl`                    |
| A10 | Abdulaziz Saleh          | Claude Code (Claude Opus 5.5) | 2026-12-05               | Code generated in C05: my back-end routes, validators, controllers, models and services, photo upload, unit tests, Postman folder and fixtures, API docs, and the switch of my front-end pages to the API.                                                                                                                                                                                                                                                                                                                                                                                      | `BackEnd/`, `FrontEnd/src/`, root `README.md`                                       | Reviewed and tested as described in C05. No manual edits after review; `changes.diff` is the exact change from commit `ae82837`, and `after/` holds the final files.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `AI-Evidence/phase-5/artifacts/A10-abdulaziz-claude-output/`                                              |
| A11 | Abdulaziz Saleh          | Claude Code (Claude Opus 5.5) | 2026-12-05               | Drafts of my declaration block, my rows in Part C and `AI_USAGE.md`, my evidence entries, and `redact_secrets.py`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `AI-Declaration/phase-5-ai-declaration.md`, `AI_USAGE.md`, `AI-Evidence/phase-5/`   | Reviewed by me before signing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `AI-Evidence/phase-5/conversations/C05-claude-code-session-2026-12-05.md`                                 |

## Part D – Team Statement

> We confirm that this declaration is complete and accurate. We take full responsibility for our submission, including AI-assisted parts, and understand that AI errors are not an excuse. We understand that a missing declaration results in a grade of zero, and that a false or incomplete declaration is an academic integrity violation.

| Member name              | KFUPM ID  | Signature                | Date       |
| ------------------------ | --------- | ------------------------ | ---------- |
| Abdul Azziz Alkhatib     | 202372090 | Abdul Azziz Alkhatib     | 2026-12-05 |
| Abdulrahman Daher Khatib | 202460820 | Abdulrahman Daher Khatib | 2026-12-05 |
| Abdulaziz Saleh          | 202456880 | Abdulaziz Saleh          | 2026-12-05 |
