# Test plan and evidence

## Automated verification

| Check | Initial result | Final local result |
|---|---|---|
| `npm test` | PASS: 16/16 pure domain tests | Record after running |
| JS syntax (`node --check`) | PASS for server/client .js files | Record after edits |
| JSX syntax | PASS: App.jsx and main.jsx parsed by TypeScript transpiler | Record after edits |
| `npm run test:integration` | Not run: no installed dependencies/MongoDB | Record after running |
| `npm run build` | Not run: dependency registry unavailable | Record after running |
| Manual browser test | Not run | Record after running |

Initial unit-test output is saved in `INITIAL_UNIT_TEST_OUTPUT.txt`. Do not describe unexecuted tests as passed.

## Manual acceptance checklist

Start the application using README instructions. Use sample data only. Record pass/fail, actual observations and fixes.

| ID | Action | Expected outcome | Actual |
|---|---|---|---|
| M01 | Open dashboard with seeded DB | Six incidents; 2 open, 2 investigating, 2 resolved; 1 active critical | Pending |
| M02 | Create Critical incident with valid inputs | Success message, new row and updated counts | Pending |
| M03 | Submit missing or short title | Form blocks submission or API returns 400 | Pending |
| M04 | Edit owner | New owner visible after refresh | Pending |
| M05 | Search for title / service / owner | Matching rows only | Pending |
| M06 | Filter by status and severity | Intersection of matching records | Pending |
| M07 | Open → Investigating → Resolved | Status and counters change; resolvedAt exists | Pending |
| M08 | Reopen resolved incident | Status Open; resolvedAt cleared | Pending |
| M09 | Cancel deletion, then confirm deletion | First keeps record; second removes record | Pending |
| M10 | Restart server and reload browser | Previously saved records persist | Pending |
| M11 | Stop backend while frontend is open; refresh | Visible error; retry works after server resumes | Pending |
| M12 | Search for nonexistent text | Friendly empty state | Pending |
| M13 | Use narrow browser viewport and keyboard | Filters/forms accessible, table scrolls | Pending |
| M14 | Create 21+ test records | Pagination shows next page; page resets on filter | Pending |
| M15 | API malformed JSON / invalid ID / unknown ID | Appropriate JSON 400/404 responses | Pending |

Example PowerShell API calls (with app running):

```powershell
Invoke-RestMethod http://localhost:4000/api/health
Invoke-RestMethod http://localhost:4000/api/incidents/stats
$body = @{title='API unavailable';service='Gateway';description='Synthetic outage for testing only.';severity='High';assignee='Demo'} | ConvertTo-Json
$item = Invoke-RestMethod http://localhost:4000/api/incidents -Method Post -ContentType 'application/json' -Body $body
$id = $item._id
Invoke-RestMethod "http://localhost:4000/api/incidents/$id" -Method Patch -ContentType 'application/json' -Body '{"status":"Resolved"}'
Invoke-RestMethod "http://localhost:4000/api/incidents/$id" -Method Delete
```

## Bug log

Add one row for each real issue encountered. Record reproduction steps, root cause, correction and retest.

| Issue | Reproduction | Root cause | Fix / commit | Retest |
|---|---|---|---|---|
| Pending | | | | |
