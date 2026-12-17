# Code0 development activities — complete before submission

This is a guide and blank evidence log, not a claim of completed Code0 work. The internship assessment requires the actual Code0 extension, independent understanding and 3–5 documented activities. Perform these tasks in your own VS Code session, review every diff, and keep the final code understandable. The exact extension interface can vary by version.

## Set up

1. Install VS Code and open the `opsdesk` project. Install Code0 (extension ID `frigga.code0`) from https://marketplace.visualstudio.com/items?itemName=frigga.code0 or run `code --install-extension frigga.code0` if the `code` command is available.
2. Run `git init -b main`, install dependencies and create a baseline commit after verifying no secrets are staged. If Git asks for a name/email, set your own Git identity.
3. Open Code0 / CodeZero from the Activity Bar. Sign in, add the local repository to its graph if requested, and choose an available chat provider. Follow the extension's setup screen; do not paste secrets into chat.
4. Start a branch such as `git switch -c code0-review`. Use Code0 to perform the following activities, one at a time. Inspect `git diff` or the Git history before accepting results. If the tool auto-commits, review those commits too.

## Suggested activities

### 1. Understand and trace the application

Prompt: `Trace the creation of an incident from the React form through the fetch client, Express route, validation, Mongoose schema and MongoDB. Identify the relevant functions and explain error propagation. Do not edit files yet.`

Independent verification: Open every referenced source file; reproduce a POST via PowerShell or the browser; confirm the persisted record. Explain the request/response in your own words.

### 2. Improve the frontend workflow

Prompt: `Plan and implement a Clear filters button for the incident register. It must reset search, status, severity and pagination, be keyboard-accessible, and preserve the existing dashboard styles. Show the diff and suggest manual acceptance tests.`

Independent verification: Filter by two criteria and search, then click Clear filters; confirm all results return and page becomes 1. Review the changed React state and styles. Run the build.

### 3. Improve API error handling or concurrency

Prompt: `Review PATCH and DELETE for stale editor state and concurrent updates. Propose the smallest understandable improvement using the existing version field, without adding authentication or new dependencies. Explain HTTP 409 behavior and show a regression test. Do not modify until I approve the plan.`

Independent verification: Open the same incident in two browser tabs and attempt conflicting edits. Verify the expected behavior according to the approved implementation, rerun unit and integration tests and document actual results. If the proposal is too complex, use Code0 to implement and verify a simpler error-handling improvement instead.

### 4. Extend automated tests

Prompt: `Review the existing Node test runner suites. Add tests for pagination with more than 20 incidents, combined filters, and rejection of unexpected MongoDB operator fields. Use the isolated test database and do not access production data.`

Independent verification: Read the assertions, run the tests with a local test database, and explain what failure each test would detect. Record before/after counts and outputs.

### 5. Final code and security review

Prompt: `Review the project for leaked secrets, validation gaps, dependency problems, confusing code, and README discrepancies. Separate findings into fixes and known demo limitations. Do not add large features. Help me correct verified issues and update documentation.`

Independent verification: Inspect `.gitignore`, `git status`, staged file list and `npm audit`; run `npm test`, `npm run test:integration`, `npm run build`, and manually test the major workflows. Accept only changes you understand. Never record credentials.

## Actual activity log (fill in 3–5 rows)

| Activity and date | Actual Code0 prompt / provider | Actual assistance and files changed | What I independently checked | Actual outcome / commit / evidence |
|---|---|---|---|---|
| 1 | Pending | Pending | Pending | Pending |
| 2 | Pending | Pending | Pending | Pending |
| 3 | Pending | Pending | Pending | Pending |
| 4 | Pending | Pending | Pending | Pending |
| 5 (optional) | Pending | Pending | Pending | Pending |

For the final README, summarize the completed entries honestly in first person. Include actual test counts, concrete code changes and links to the commits. If a Code0 suggestion was rejected, explain why; that demonstrates independent judgment. Evidence can include screenshots of Code0 prompts and reviewed diffs, with secrets removed.
