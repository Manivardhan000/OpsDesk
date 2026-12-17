# Testing and verification record

## Latest automated verification

The following commands were run from the repository root after the dependency upgrade to Mongoose 9.13.6 and MongoDB driver 7.9.1:

| Command | Result |
|---|---|
| `npm audit` | Passed; 0 vulnerabilities reported. |
| `npm test` | Passed; 16 tests, 16 passed, 0 failed. |
| `npm run test:integration` | Passed; 7 tests total, 7 passed, 0 failed (the parent lifecycle test and six nested regression cases). |
| `npm run build` | Passed; Vite transformed 30 modules. This documentation-session run completed in 717 ms. |

The user separately reported a successful post-upgrade production build in 752 ms, along with zero audit findings and the same unit/integration counts. The 752 ms result is user-reported; the 717 ms result above is from the later command execution in this session. No screenshots or manual observations are represented as automated test output.

The version upgrade was performed manually and is recorded separately from the Code0 activities in [CODE0_LOG.md](CODE0_LOG.md): Mongoose 8.24.15 → 9.13.6, MongoDB Node.js driver 6.20.0 → 7.9.1, commit `c4fdc99`. The audit result records the current post-upgrade dependency tree; the earlier vulnerable tree is no longer the current audit result.

## Integration database isolation

The integration test requires `TEST_MONGODB_URI` to identify a dedicated database whose name ends in `_test`. It connects to a unique database name derived from this URI and drops only that generated database during cleanup. The MongoDB account must be able to create and drop that generated database. Never point this setting at a production or data-bearing database.

Example using a local MongoDB instance:

```powershell
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017/opsdesk_test'
npm run test:integration
```

The automated integration suite covers:

- Incident create/read/update/delete lifecycle, status transitions, and statistics.
- Successful current-version PATCH and DELETE, rejection of missing/invalid `__v`, and HTTP 409 for stale mutations without overwriting/deleting the newer record.
- More than 20 matching incidents across two pages, without overlap.
- Combined severity, status, and search filters.
- Rejection of unexpected MongoDB operator fields.
- Invalid incident IDs for mutation routes and malformed JSON for POST, PATCH, and DELETE.

## Browser checks and screenshots

The user confirmed the dashboard, editing an incident owner, and seeing the stale-edit conflict in the browser. The screenshots in `screenshots/` were supplied by the user; they are visual artifacts and are not represented as independently captured or as proof that every listed workflow was exercised.

All other suggested manual acceptance items remain **pending** unless updated with direct evidence:

| Check | Status |
|---|---|
| Clear filters resets search, status, severity, and page | Pending |
| Create/delete confirmation, status workflow, and resolved timestamp | Pending |
| Combined filters and empty search state in the browser | Pending |
| Narrow viewport, keyboard navigation, and screen-reader behavior | Pending |
| API/network failure recovery and persistence after restart | Pending |

## Known limitations and review notes

- The API has no authentication or authorization and listens on all interfaces by default. Keep the demo in a trusted local environment; before network exposure, add access controls and restrict network access.
- The seed command writes sample incidents to whichever configured database is empty. Check `MONGODB_URI` before running it.
- Dashboard counts are separate queries and are not a transactional snapshot or live stream.
- Search is a literal substring search intended for small datasets. Deletes are permanent.
- `.gitignore` excludes `.env` and `.env.*` while permitting `.env.example`. Never commit credentials.
- This was a focused code/security review, not a penetration test or a formal accessibility audit.

## Reproduce the main automated checks

```powershell
npm audit
npm test
npm run test:integration
npm run build
```
