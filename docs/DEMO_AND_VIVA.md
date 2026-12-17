# Demo and implementation understanding

## Demo recording (about 2–3 minutes)

1. Introduce the problem: small engineering teams lose track of outages across messages and spreadsheets. OpsDesk centralizes service incidents and their lifecycle.
2. Show dashboard totals with seeded data. Explain the difference between severity (impact) and status (progress).
3. Create a Critical incident for a payment API. Assign a demo engineer and enter the description. Show the new row and changed counts.
4. Search and filter the incident, edit the owner, move it to Investigating, then Resolved. Show updated dashboard totals. Reopen if desired.
5. Show a validation error, then refresh the page to demonstrate persistence. Show the health endpoint and actual passing test output if verified.
6. Briefly show architecture and your real Code0 log. Mention the demo's limitations, including no authentication.

Capture the running dashboard, create form and resolved row with Win+Shift+S. Save under `docs/screenshots/` (never include secrets). Add relative image links in README, e.g. `![Dashboard](docs/screenshots/dashboard.png)` once the file exists. A short screen recording can also be linked from README.

## Explain the implementation

- **React:** renders UI as components. `useState` tracks filters, form values and request states; `useEffect` loads incidents. An AbortController cancels stale requests. `api.js` centralizes HTTP communication.
- **Node.js:** executes JavaScript on the server. **Express:** routes HTTP requests and sends JSON. Express 5 forwards rejected async route handlers to the error middleware.
- **MongoDB:** stores incidents as documents. **Mongoose:** defines the schema, validation and indexes and maps JS objects to MongoDB queries. `timestamps` creates `createdAt` and `updatedAt` automatically.
- **Create flow:** React form → `api.create` → POST `/api/incidents` → `validateIncident` → `Incident.create` → HTTP 201 → dashboard refresh. No direct browser-to-database connection.
- **Update flow:** PATCH finds incident by ObjectId, validates fields, checks status transitions, updates `resolvedAt` and saves. Invalid transitions return 409.
- **Search:** the API accepts only known query fields and escapes regex metacharacters, so search input is treated as literal text. Filters are combined with MongoDB's normal AND semantics; search fields are OR-ed.
- **Pagination:** API skips `(page - 1) * 20` records and returns at most 20. Total matching count controls navigation. Dashboard stats count all records, not only the current page.
- **Errors:** browser shows loading, error or empty states. The server returns meaningful HTTP statuses and generic unexpected error messages instead of stack traces.
- **Testing:** unit tests cover pure rules without a database; integration tests use a real isolated MongoDB and HTTP requests; manual tests cover actual browser workflows.
- **Security:** `.env` stays out of Git. Input validation, field allowlisting, Helmet and bounded payload sizes are a baseline, not a substitute for authorization.

## Common interview questions

**Why this project?** It solves a practical cloud operations problem with a small, understandable scope aligned with DevOps. It demonstrates CRUD, data modeling, business rules, testing and UI design without pretending to be a production platform.

**Why MongoDB?** Each incident is naturally a document with related fields and a unique ID. Mongoose adds schema constraints. A relational database could also work; MongoDB is required by the assessment.

**POST vs PATCH?** POST creates a new incident; PATCH changes selected fields on an existing incident. DELETE removes an incident and GET reads it.

**How do you prevent invalid data?** Client controls guide input; the server independently validates field names, types, lengths and enum values; schema validation adds defense in depth.

**Why validate on the server if React already validates?** Anyone can bypass React and call the API directly. The backend is the authoritative enforcement point.

**What is the difference between 400 and 409?** 400 indicates invalid input. 409 indicates a request conflicts with the current state, such as moving a resolved incident straight to Investigating.

**How would you scale it?** Add authenticated tenant-aware access, audit trail, monitoring integrations, rate limiting, indexing/search strategy and deployment automation; avoid unnecessary complexity until traffic justifies it.

**What did Code0 do?** Answer from your real activity log. Describe the precise change, how you verified it, and what you rejected or corrected. Do not claim unperformed work.
