# OpsDesk — Cloud Incident Management

A lightweight MERN application for small engineering teams to report cloud service incidents, assign ownership, prioritize severity and track resolution in one dashboard. It replaces scattered messages and spreadsheets with a searchable incident register and a simple lifecycle. Designed as a local demonstration for the Frigga Cloud Software Developer Intern assessment.

## Features

- Create, view, edit and delete incidents, with confirmation before deletion.
- Four severity levels: Critical, High, Medium and Low.
- Assign an owner, record service impact and add a description.
- Controlled lifecycle: Open → Investigating → Resolved; reopen a resolved incident before investigating it again. An open incident can also be resolved directly.
- Dashboard totals, active critical incident count and resolution percentage (resolved / total, rounded; zero when empty).
- Case-insensitive search by incident title, service or owner; combine severity and status filters; pagination (20 per page) with a Clear filters control that resets search, severity, status and page.
- Dashboard statistics are global and do not change when the register is filtered.
- Server-side validation, JSON error responses, malformed JSON handling, loading/empty states and basic keyboard-accessible dialogs.
- Optimistic concurrency for updates and deletes: requests must include the incident's originally loaded `__v`; stale writes return HTTP 409 instead of silently overwriting another user's changes.
- MongoDB persistence, timestamps, optional demo data and automated tests.

## Technology

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| API | Node.js, Express 5 |
| Database | MongoDB, Mongoose 8 |
| Security baseline | Helmet, request body size limit, allowlisted input fields, escaped search terms |
| Tests | Node.js built-in test runner, native HTTP fetch, dedicated MongoDB test database |
| CI | GitHub Actions |

## Architecture

```mermaid
flowchart LR
  U[User] --> R[React UI]
  R --> F[Fetch API client]
  F --> E[Express REST API]
  E --> V[Validation and lifecycle rules]
  V --> M[Mongoose model]
  M --> D[(MongoDB)]
  D --> M --> E --> F --> R
```

In development Vite proxies `/api` to Express at port 4000. In production Express serves the compiled React bundle and the API from the same origin. The database URI stays server-side. This avoids unnecessary cross-origin configuration for the demo. Mongoose schema validation, request validation, and transition rules live in the server; Mongoose's `__v` version key and optimistic concurrency protect mutations.

```text
opsdesk/
├── client/                React frontend
│   ├── src/App.jsx        dashboard and incident editor
│   ├── src/api.js         HTTP client
│   ├── src/styles.css     responsive UI
│   └── vite.config.js     development proxy
├── server/
│   ├── src/app.js         Express configuration
│   ├── src/index.js       MongoDB connection and HTTP startup
│   ├── src/domain/        pure validation and workflow rules
│   ├── src/models/        Mongoose schema
│   ├── src/routes/        incident API handlers
│   ├── src/middleware/    error handling
│   ├── src/seed.js        non-destructive demo seed
│   └── test/              unit and database-backed API tests
├── docs/                  testing, Code0 log, demo and viva guide
└── .github/workflows/     automated build and tests
```

## Getting started (Windows PowerShell)

Requirements: Node.js 22 or newer, npm, VS Code, and either a running MongoDB server or a MongoDB Atlas cluster. Git is needed for submission.

Open the extracted `opsdesk` folder in VS Code. In its terminal:

```powershell
node -v
npm -v
npm install
Copy-Item server/.env.example server/.env
```

`npm install` creates `package-lock.json`; commit that generated lockfile to make future installs reproducible. If using local MongoDB, start its service first. Alternatively, if Docker is installed, start a local development database:

```powershell
docker run --name opsdesk-mongo -d -p 127.0.0.1:27017:27017 mongo:7
```

For Atlas, create a database user with appropriate permissions, allow your current IP address, copy the driver connection string and edit `server/.env`. Select a database such as `opsdesk` in the URI. URL-encode special characters in the password. Never commit `.env` or share your credentials.

```dotenv
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/opsdesk
```

Keep `PORT=4000` in development to match Vite's proxy. Start the application:

```powershell
npm run seed
npm run dev
```

Seeding is optional and skips databases that already contain records. Visit <http://localhost:5173> for the app and <http://localhost:4000/api/health> for the API health check. Stop development with Ctrl+C.

### Production build (local demonstration)

```powershell
npm run build
npm start
```

Open <http://localhost:4000>. Set environment variables through your hosting provider if you choose to deploy. This demo has no authentication; do not expose it as a public writable service with real incident data. A public source repository and a recorded demo are enough to show the project without exposing the live API.

## API reference

| Method | Route | Purpose | Success |
|---|---|---|---|
| GET | `/api/health` | Database readiness | 200 |
| GET | `/api/incidents` | List, search, filter, paginate | 200 |
| GET | `/api/incidents/stats` | Global dashboard counts | 200 |
| GET | `/api/incidents/:id` | Read one | 200 |
| POST | `/api/incidents` | Create an incident | 201 |
| PATCH | `/api/incidents/:id` | Update fields or status | 200 |
| DELETE | `/api/incidents/:id` | Delete one | 204 |

List query parameters: `q`, `status`, `severity`, `page`. Example: `/api/incidents?severity=High&status=Open&page=1`. Response: `{ items, total, page, limit }`. Errors use `{ message }` and appropriate HTTP status (400 invalid request, 404 missing resource, 409 conflicting workflow or concurrent write, 413 oversized payload, 500 unexpected error, 503 unavailable database health). Both PATCH and DELETE require the integer `__v` value returned by GET or POST; missing or invalid values receive 400, and stale values receive 409. Reopen the incident to load the latest version before retrying.

Example POST body:

```json
{
  "title": "Checkout API unavailable",
  "service": "Payments",
  "description": "Customers cannot complete checkout due to upstream timeouts.",
  "severity": "Critical",
  "assignee": "DevOps team"
}
```

MongoDB document fields: `_id`, `title`, `service`, `description`, `severity`, `status`, `assignee`, `createdAt`, `updatedAt`, `resolvedAt` and Mongoose's version field. `resolvedAt` is populated on resolution and cleared on reopening. Status and severity indexes support common filters.

Example versioned mutation flow in PowerShell:

```powershell
$item = Invoke-RestMethod "http://localhost:4000/api/incidents/<incident-id>"
$patch = @{title=$item.title;service=$item.service;description=$item.description;assignee=$item.assignee;severity=$item.severity;status='Investigating';__v=$item.__v} | ConvertTo-Json
 $item = Invoke-RestMethod "http://localhost:4000/api/incidents/$($item._id)" -Method Patch -ContentType 'application/json' -Body $patch

$delete = @{__v=$item.__v} | ConvertTo-Json
Invoke-RestMethod "http://localhost:4000/api/incidents/$($item._id)" -Method Delete -ContentType 'application/json' -Body $delete
```

After a successful PATCH, `$item` contains the incremented version returned by the API, so the subsequent DELETE uses the current version. If another client updates it first, DELETE returns 409 and the incident must be fetched again.

## Testing

```powershell
npm test
```

The current verified run passed 16 unit tests, 7 integration test cases, and the production build; `npm audit` reported two critical transitive MongoDB driver vulnerabilities. See [testing guide](docs/TESTING.md) for the actual command results and database setup. The integration suite requires `TEST_MONGODB_URI` to name a dedicated database ending in `_test`; it connects to a unique suffixed database and drops only that database afterward. The MongoDB account must have permission to create and drop it.

```powershell
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017/opsdesk_test'
npm run test:integration
npm run build
```

GitHub Actions runs unit tests, API integration and the React build after dependency installation using the committed lockfile.

## Screenshots / demo

**Submission checklist:** after running the real application, add actual screenshots to `docs/screenshots/` (dashboard, new incident form, resolved incident) and replace this note with relative Markdown image links, or add a short recorded demo link. See [demo guide](docs/DEMO_AND_VIVA.md). Do not represent a mockup as a tested application.

## AI development experience — Code0

The starter implementation was prepared with ChatGPT. Code0 usage has not yet been performed in the starter environment. The required 3–5 development activities must be completed using the actual Frigga Code0 VS Code extension and recorded with real prompts, changes and independent verification. See [Code0 activity guide and log](docs/CODE0_LOG.md). Before submission, summarize your completed activities here, with links to relevant commits and evidence. Do not claim that a task was done if it was not.

## Known limitations

- Single shared local workspace; no authentication, roles, authorization, audit history or multi-tenant isolation.
- The API currently listens on all interfaces and mutation endpoints have no authentication. Run only in a trusted local environment; before network exposure, bind to loopback or add authentication/authorization and restrict network access.
- The demo seed command inserts sample incidents into whichever configured database is empty. Verify `MONGODB_URI` carefully before running `npm run seed`; an explicit demo-only opt-in or environment guard is recommended before broader use.
- Incident entry is manual; no external cloud monitoring integration or automated remediation.
- Dashboard statistics are global and refreshed on query changes or explicit refresh, not live-streamed.
- Search is a literal case-insensitive substring match across three fields; appropriate for small datasets, not a large production search workload.
- PATCH and DELETE require `__v`; clients predating versioned mutations must be updated. Stale mutations return 409 and must be retried after reloading the incident. Dashboard counts are separate queries and are not a transactional snapshot.
- Deletes are permanent. Use sample data only. Production use requires authentication, authorization, rate limiting, audit logging, backup/restore and monitoring.
- The verified `npm audit` reported two critical advisories in the transitive `mongodb` Node.js driver used by Mongoose. npm's proposed automatic fix requires a breaking Mongoose 9 upgrade; no dependency changes were made. Review compatibility and apply a tested, non-breaking patched dependency path when available.

## Submission

Create a public repository after removing any secrets. Commit the lockfile, source, test results, real Code0 activity log and screenshots. Confirm the GitHub Actions workflow passes. The assessment asks for a link within 72 hours of email receipt; calculate the deadline using the actual received timestamp. The submission address/link is not specified in the supplied email excerpt; use the original recruitment thread or verified submission link.
