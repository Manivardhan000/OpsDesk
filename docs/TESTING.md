# Test plan and evidence

## Automated verification

Verified from the repository root on 2026-12-17:

| Command | Result |
|---|---|
| `npm audit` | **Failed (exit 1):** reported 2 critical vulnerabilities in the transitive `mongodb` Node.js driver used by Mongoose, associated with GHSA-qmhq-mh7j-xr7c, GHSA-77w5-j825-v4qm and GHSA-c5cf-gf4q-92vj. npm's proposed fix requires `mongoose@9` with `--force`, a breaking upgrade. No dependency changes were made. |
| `npm test` | **Passed:** 16 tests, 16 passed, 0 failed. |
| `npm run test:integration` | **Passed:** 7 tests total (1 lifecycle parent and 6 nested regression cases), 7 passed, 0 failed. Uses an isolated MongoDB test database. |
| `npm run build` | **Passed:** Vite production build; 30 modules transformed. |
| Manual browser acceptance | **Not run.** No screenshots or manual UI verification are claimed. |

Integration test coverage includes versioned PATCH/DELETE success and stale conflicts, pagination across more than 20 records, combined search/severity/status filters, rejection of MongoDB operator fields and invalid versions, invalid IDs on mutation methods, and malformed JSON on POST/PATCH/DELETE. The suite also exercises the existing API lifecycle, error responses, and statistics.

The integration test requires `TEST_MONGODB_URI` to contain a dedicated database name ending in `_test`. It connects to a unique database name derived from that URI and drops only that generated database during cleanup. The MongoDB account used by the test must be allowed to create and drop databases. Never point this variable at a production or data-bearing database.

Example setup with a local MongoDB instance:

```powershell
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017/opsdesk_test'
npm run test:integration
```

The dependency audit finding remains unresolved: do not use `npm audit fix --force` without a separately reviewed compatibility change. Reassess the transitive MongoDB driver vulnerability and a compatible patched version before deployment.

## Manual acceptance checklist

The following checks are suggestions only; **none were performed** during the verification above. Use disposable sample records and record actual results before claiming manual verification.

| ID | Action | Expected outcome |
|---|---|---|
| M01 | Open dashboard with seeded DB | Six incidents; 2 open, 2 investigating, 2 resolved; 1 active critical |
| M02 | Create Critical incident with valid inputs | Success message, new row and updated counts |
| M03 | Submit missing or short title | Form blocks submission or API returns 400 |
| M04 | Edit owner | New owner visible after refresh |
| M05 | Search for title / service / owner | Matching rows only |
| M06 | Combine status, severity and search | Only records matching all active criteria |
| M07 | Use Clear filters after changing filters and page | Search, status, severity reset; results return to page one |
| M08 | Open → Investigating → Resolved | Status and counters change; resolvedAt exists |
| M09 | Reopen resolved incident | Status Open; resolvedAt cleared |
| M10 | Open an incident in two browser contexts; save one, then save/delete from the other | Second stale mutation returns 409 and displays reload guidance; newer record remains |
| M11 | Cancel deletion, then confirm deletion | First keeps record; second removes record |
| M12 | Restart server and reload browser | Previously saved records persist |
| M13 | Stop backend while frontend is open; refresh | Visible error; retry works after server resumes |
| M14 | Search for nonexistent text | Friendly empty state |
| M15 | Use narrow browser viewport and keyboard | Filters/forms accessible, table scrolls |
| M16 | API malformed JSON / invalid ID / unknown ID | Appropriate JSON 400/404 responses |

## API examples

These are illustrative PowerShell commands for a locally running API and disposable test data. Mutations require the `__v` version returned by GET/POST. Refresh the record after each successful mutation before sending another one.

```powershell
Invoke-RestMethod http://localhost:4000/api/health
Invoke-RestMethod http://localhost:4000/api/incidents/stats

$body = @{title='API unavailable';service='Gateway';description='Synthetic outage for testing only.';severity='High';assignee='Demo'} | ConvertTo-Json
$item = Invoke-RestMethod http://localhost:4000/api/incidents -Method Post -ContentType 'application/json' -Body $body
$id = $item._id

$patch = @{status='Investigating';__v=$item.__v} | ConvertTo-Json
$item = Invoke-RestMethod "http://localhost:4000/api/incidents/$id" -Method Patch -ContentType 'application/json' -Body $patch

$delete = @{__v=$item.__v} | ConvertTo-Json
Invoke-RestMethod "http://localhost:4000/api/incidents/$id" -Method Delete -ContentType 'application/json' -Body $delete
```

If a second client changed the record after it was loaded, PATCH/DELETE returns HTTP 409. Re-fetch the incident before retrying. Older API clients that omit `__v` receive HTTP 400.

## Review findings and limitations

- `npm audit` reported two critical transitive MongoDB driver vulnerabilities; no upgrade was applied because npm's suggested route is a breaking Mongoose major upgrade.
- The API has no authentication or authorization and currently listens on all interfaces. Keep it in a trusted local environment; before network exposure, bind to loopback or implement authentication/authorization and network restrictions.
- The seed script can insert sample records into any configured empty database. Confirm `MONGODB_URI` before running it; an explicit demo-only opt-in or environment guard is recommended.
- `.gitignore` excludes `.env` and `.env.*` while allowing `.env.example`; do not commit real credentials. No credential values are included in this guide.
- Dialog controls use accessible labels and visible focus styling; the close button now explicitly has `type="button"` so it will not submit the form. Keyboard and narrow-viewport behavior still need manual browser verification.
- Dashboard statistics are separate database queries, not a transactional snapshot; counts may differ briefly during concurrent writes.

## Bug log

No new production behavior defect was confirmed by the automated regression run. The verified close-dialog button submit behavior was corrected by setting its button type explicitly. No dependency or backend security remediation was applied.
