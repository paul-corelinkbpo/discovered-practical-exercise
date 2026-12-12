# Discovered practical exercise

The office manager needs to turn a weekly export of applicants into a list each hiring manager can act on. The tool should show where an application needs attention and what to do next.

# In scope

- Build the standalone background processor as the main app and the production deliverable. It reads a CSV and produces each hiring manager’s draft and the office manager’s review list.

- Provide a local testing interface so reviewers can upload a CSV, run the background processor, and see the results in their browser.

- Use the generated demo CSV and account for common problems in exports.

# Input requirements

- A CSV export of weekly applicants from Discovered. Use the generated demo CSV and additional test CSVs as needed.

- The sample headers are `Candidate Name`, `Email`, `Job Title`, `Hiring Manager`, `Status`, `Status Date`, and `Assessment Score`. The score is supporting information. The status rules use the selected status and its date.

- Handle blank fields, multiple date formats, duplicates, one candidate applying to multiple jobs, reordered columns, extra columns, an empty file, and files with 10,000 or more rows. Tell the office manager when the export has problems.

- **Review date.** Default to the calendar date the report runs. Allow the office manager to specify a review date when rerunning a past export. Count calendar days from the selected status date to the review date.

# Output requirements

- Produce one copy-ready email draft per hiring manager. For each stuck application, show the candidate’s name and email, job, selected status, reason flagged, days in status, and suggested next action. Include a short review comment when needed. Email drafts fit the office manager’s existing Monday workflow of emailing each manager their own list.

- Produce a separate review list for the office manager. Its “Needs a hiring manager” section shows every unassigned application and marks the ones that are stuck. Keep review comments visible for unresolved cases.

- Use the agreed rules and sample examples as the basis for expected test results. Validate the cutoff at seven and eight days, missing dates, status conflicts, exact duplicates, and unassigned applications.

# Proposed technical design

- Use one Node.js project in plain JavaScript with two entry points. In production, a scheduler such as cron can invoke the standalone CSV worker. The worker processes one export, produces its outputs, and exits. The local testing interface starts the same worker in a child process for each upload.

- The worker takes a CSV and optional review date, parses rows with `csv-parse`, applies the agreed rules, and returns one structured report with manager drafts, office manager review items, and import warnings.

- The Express web app accepts a CSV and optional review date through a plain HTML form using Multer for uploads. It shows job status, then displays copy-ready email drafts and the office manager’s review list. It shows input warnings separately from job failures.

- For the local testing interface, keep job status and results in memory for the current server session. Release the uploaded CSV when its job finishes. Restarting the local server clears previous test runs.

- Keep the reviewer setup to one dependency install and one start command. Use the built-in Node.js test runner for the sample with its fixed review date, the agreed edge cases, a 10,000+ row input, and a browser upload smoke test.

# Build plan

Build the production worker first. The local testing page comes after the worker produces the expected outputs. Follow `AGENTS.md` with plain JavaScript, clear names, and a flow that reads from top to bottom. Extract a helper when it makes the code easier to follow or serves both entry points.

1. **Put the definition of done in the repo before coding.** Use the agreed matching, status, and timing rules and the November 30 sample outputs. Capture questions for the customer, including whether the export can include an application ID.

2. **Build the one-shot CSV worker.** Read the CSV, match rows, select the current status, apply the stuck rules, then format the results. Keep those steps together in one processing module. Use `csv-parse` for the CSV, and keep command-line arguments and file writing at the entry point. The proposed command accepts one input CSV, an output directory, and an optional review date. It writes one plain-text email draft per manager and one office manager review file, then exits with a clear result.

3. **Verify the worker on its own.** Run the sample with November 30, 2026 and check the expected 11 applications in Jordan’s draft and four unassigned applications, three marked stuck. Use `node:test` for the 7-to-8-day boundary, blank fields and unknown age, the sample’s date formats, exact duplicates, status conflicts, multiple jobs for the same candidate, reordered or extra columns, an empty file, and a file with 10,000 or more rows. Check that warnings are visible in the output.

4. **Add the local testing page.** Use one upload form with an optional review date. Start the same worker as a child process and show the formatted report it returns. Show running, completed, and failed states, with a copy button for each draft. Keep test runs temporary. Upload the same sample and confirm the browser shows the same drafts and review list as the standalone command.

5. **Check reviewer setup and prepare the submission.** Document the worker command, how a scheduler can invoke it, and how to launch the local testing page. Verify a clean setup in under ten minutes. Keep the normal and messy input evidence, the short write-up, and the full unedited AI session logs for submission.

# Output validation example

At the November 30, 2026 review, the generated 50-row demo shows 11 stuck applications for Jordan Alvarez and four unassigned applications, three marked stuck.

# Hiring status sequence

The working sequence comes from the sample status labels and the customer’s description. Confirm it with the customer before treating it as a required path.

1. `New candidate`

2. `Send Assessment`

3. `Assessment Completed`

4. `Interview Requested`

5. `Interview Scheduled`

6. `Offer Sent`

`Rejected` closes an application and can branch from any stage. `Offer Sent` can still need follow-up while the candidate considers the offer.

## How to handle conflicting rows

Match candidates by full name and email before grouping their rows by job title. Keep different jobs separate and remove exact duplicates. If rows for the same application show different active statuses, use the furthest stage in the hiring sequence. Calculate days in status from the date on the chosen row. When the export is unclear, add a one-line comment that names the discrepancy and what to verify.

# Stuck rules by status

Use the status on each application to decide what a manager should check. The export provides the date the status was recorded. Call activity, booking confirmation, interview date, and offer response are not separate fields.

- `New candidate` at eight or more calendar days in that status. Review the application and decide the next step.

- `Send Assessment` at eight or more calendar days in that status. Confirm the assessment was sent and send or resend it if needed.

- `Assessment Completed` at the next weekly review, regardless of age. Verify whether someone contacted the candidate and follow up if needed.

- `Interview Requested` at the next weekly review, regardless of age. Confirm whether the candidate booked and follow up if needed.

- `Interview Scheduled` at eight or more calendar days in that status. Verify the appointment date or check whether the outcome needs to be recorded.

- `Offer Sent` at eight or more calendar days in that status. Confirm the candidate’s response and follow up if needed.

- `Rejected` is closed and stays off the list.

# Assumptions

- **Temporary local test runs.** Job status and results are available during the current local server session. Reviewers can copy the drafts or reproduce a report by uploading the same CSV with the same review date.

- **Stuck timing.** Flag `Assessment Completed` and `Interview Requested` at the next weekly review, regardless of age. Flag other active applications once they have spent more than seven calendar days in the selected status, starting on day eight. The current version uses a fixed cutoff. A configurable cutoff is a future option if a customer needs a different follow-up window.

- **Missing or invalid status dates.** Show `Unknown` for days in status when the date is missing or invalid. If the status uses the eight-day rule, show the application for review until the date can be verified. `Assessment Completed` and `Interview Requested` still appear at the weekly review because their rules apply regardless of age.

- **Candidate identity.** Treat rows as belonging to the same candidate when both the candidate’s full name and a valid email address match. Keep rows separate and add a short review comment when a name or email is missing or an email is malformed.

- **Application identity.** Compare statuses for matching candidates only within the same job title.

- **Rejection takes precedence.** When the same candidate and job have a `Rejected` row and an active row, keep `Rejected` even if the active row is newer. Keep the application off the stuck list and include a short comment for the hiring manager to review. “Active status also listed. Confirm whether to reopen.”

- **Missing hiring manager.** Show every unassigned application in the office manager’s “Needs a hiring manager” section. Apply the same stuck rules and mark the applications that qualify. Leave ownership blank until the office manager assigns it.

# Open questions

The definition of stuck is settled. The following choices cover incomplete export data and the report.

- **Conflicts within the same stage.** Decide which row supplies the date and hiring manager when matching rows have the same status but disagree on those fields. The proposal is to use the row with the latest valid status date. If no row can settle conflicting ownership, ask the office manager to verify the assignment.

- **Missing or unfamiliar status.** The proposal is to show the row for review before applying a stuck rule.

- **Repeat applications to the same job.** The sample has no application ID. A candidate could apply to the same job again after being rejected. Ask the customer whether the export can include an application ID so a past rejection can be tied to the correct application.
