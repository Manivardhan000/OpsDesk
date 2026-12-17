# OpsDesk — Cloud Incident Management

OpsDesk is a small MERN application for recording and tracking cloud service incidents. It provides a searchable incident register, severity and status workflows, ownership, global dashboard statistics, pagination, and optimistic concurrency for edits and deletes.

## Features

- Create, view, edit, and delete incident records.
- Four severity levels: Critical, High, Medium, and Low.
- Lifecycle transitions between Open, Investigating, and Resolved; resolved records can be reopened.
- Case-insensitive search across title, service, and owner, combined severity/status filters, 20-item pagination, and a Clear filters control.
- Global dashboard counts and resolution progress; register filters do not change these statistics.
- Versioned PATCH and DELETE requests use Mongoose `__v`. Stale changes return HTTP 409 with reload guidance rather than silently overwriting newer values.
- Responsive dark interface, validation, JSON error responses, and a MongoDB-backed API.

## Technology and architecture

| Layer | Technology |
|---|---|
| Client | React 19, Vite 6, JavaScript, CSS |
| API | Node.js 22+, Express 5 |
| Persistence | MongoDB, Mongoose 9.13.6 |
| Security controls | Helmet, 16 KB JSON body limit, allowlisted/validated fields, escaped search terms, Mongoose version checks |
| Tests | Node.js built-in test runner and isolated MongoDB integration database |

```mermaid
flowchart LR
  Browser --> React
  React --> FetchClient
  FetchClient --> Express
  Express --> ValidationAndWorkflow
  ValidationAndWorkflow --> Mongoose
  Mongoose --> MongoDB
```

In development, Vite proxies `/api` to the Express server on port 4000. In the production configuration, Express serves the built client and API from one origin. See `client/src`, `server/src`, and `server/test` for implementation details.

## Screenshots

These project screenshots were supplied in `docs/screenshots/`; they illustrate the UI but do not replace the automated or manual verification record in [docs/TESTING.md](docs/TESTING.md).

![OpsDesk dashboard](docs/screenshots/dashboard.png)

![New incident form](docs/screenshots/new-incident.png)

![Incident register with filters](docs/screenshots/filtered-incidents.png)

![Resolved incident](docs/screenshots/resolved-incident.png)

![Stale edit conflict message](docs/screenshots/concurrency-conflict.png)

## Run locally

Requirements: Node.js 22 or newer, npm, and a MongoDB instance.

```powershell
npm install
Copy-Item server/.env.example server/.env
```

Configure `MONGODB_URI` in `server/.env` for a local development database. Keep `PORT=4000` for the Vite proxy. Example values are in `server/.env.example`; do not commit real `.env` files or credentials.

```powershell
npm run seed
npm run dev
```

Open <http://localhost:5173>. Seeding is optional; the seed command inserts demo data only when the configured database is empty. Verify the configured database before running it.

Build and run the local production configuration:

```powershell
npm run build
npm start
```

Open <http://localhost:4000>.

## API

| Method | Route | Description |
|---|---|---|
| GET | `/api/health` | Database readiness |
| GET | `/api/incidents?q=&status=&severity=&page=` | Search, filter, and paginate |
| GET | `/api/incidents/stats` | Global dashboard statistics |
| GET | `/api/incidents/:id` | Read one incident |
| POST | `/api/incidents` | Create an incident |
| PATCH | `/api/incidents/:id` | Update an incident |
| DELETE | `/api/incidents/:id` | Delete an incident |

List responses contain `{ items, total, page, limit }`. POST responses include the Mongoose version field `__v`. PATCH and DELETE require the integer `__v` originally loaded by the client: missing or invalid values receive 400, stale values receive 409, and valid mutations succeed with 200 or 204 respectively. After a conflict, fetch the incident again before retrying. Errors use a JSON `{ "message": "..." }` response.

Example create request:

```json
{
  "title": "Checkout API unavailable",
  "service": "Payments",
  "description": "Customers cannot complete checkout due to upstream timeouts.",
  "severity": "Critical",
  "assignee": "Operations"
}
```

For versioned mutations, obtain the current record first and carry its returned `__v` into PATCH/DELETE. The web client does this automatically.

## Verification

After the dependency update recorded in commit [`c4fdc99`](https://github.com/Manivardhan000/OpsDesk/commit/c4fdc990c5c8bc2ab9bd0d5aea4461d6ef262847), `npm audit` reported zero vulnerabilities. The current documented run passed all 16 unit tests, all 7 integration tests (including the parent lifecycle test), and the production build. See [docs/TESTING.md](docs/TESTING.md) for the execution record, integration database requirements, and manual checks.

To run integration tests locally, set `TEST_MONGODB_URI` to a dedicated database name ending in `_test`. The suite connects to a unique database derived from it and drops only that generated database at cleanup.

```powershell
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017/opsdesk_test'
npm test
npm run test:integration
npm run build
npm audit
```

## AI Development Experience — Code0

I used Frigga Cloud's Code0 VS Code extension during the development and improvement of OpsDesk. The workflow involved AI-assisted planning, human approval, implementation, testing, and independent verification.

1. **Architecture analysis:** Traced the React, Express, and MongoDB data flow and identified improvement opportunities.
2. **Frontend development:** Implemented Clear filters, improved sidebar highlighting, and clarified global dashboard statistics.
3. **Backend reliability:** Implemented version-based concurrency protection to prevent stale updates and deletions.
4. **Automated testing:** Added six focused integration regression cases covering pagination, filtering, validation, and malformed requests.
5. **Security and code quality review:** Reviewed dependency vulnerabilities, error handling, accessibility, secret exclusion, and project documentation.

I reviewed the changes and ran the automated tests locally. I also independently verified dashboard functionality, owner editing, and stale-edit conflict handling in the browser. Following the security review, I manually upgraded Mongoose and the MongoDB driver and confirmed that npm audit reported zero vulnerabilities.

For detailed activity records, verification results, and commit references, see [Code0 Development Log](docs/CODE0_LOG.md) and [Testing Documentation](docs/TESTING.md).
## Known limitations

- This demo has no authentication, authorization, roles, audit trail, or tenant isolation. The API listens on all interfaces by default; do not expose it as a public writable service. Add authentication/authorization and restrict network access before deployment.
- The seed script targets whichever database `MONGODB_URI` selects and inserts sample records if it is empty. Verify the URI before use.
- Dashboard totals are issued as separate database queries, not a transactional snapshot, and are not live-streamed.
- Search is a literal substring search intended for small datasets.
- Deletes are permanent. Production use needs suitable access controls, audit logging, backups, monitoring, and operational safeguards.
- Only the dashboard, owner editing, and stale edit conflict were confirmed in the browser by the user. Other manual checks remain pending; see the testing guide.
