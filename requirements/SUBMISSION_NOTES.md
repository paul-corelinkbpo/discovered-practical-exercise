# Build notes

The command-line worker handles the weekly CSV in one pass through the rules, then writes one email draft per hiring manager and a separate office manager review file. Plain text is the default. HTML tables are available for a more compact view. The local upload page runs the same worker and offers both formats.

For a real customer, I would first ask for an application ID and dates for candidate contact, booking, and the scheduled interview. The ID would separate a new application from an older rejection for the same job. The extra dates would let the report distinguish a missed follow-up from an appointment that is still upcoming. I would also confirm who should review conflicting ownership and reopening notes.

Once those fields are confirmed, I would connect the worker to the customer's normal export and run it on their weekly schedule. The CSV validation, grouping, date handling, and draft formatting are reusable across customers. Their stage names, follow-up timing, and review instructions are the parts I would expect to vary.

## Verification

- At the November 30, 2026 review, the generated 50-row demo shows 11 stuck applications for Jordan Alvarez and four unassigned applications, three marked stuck.
- The automated checks cover the seven-to-eight-day boundary, immediate follow-up, missing dates, several date formats, duplicates, multiple jobs, status conflicts, extra and reordered columns, empty input, invalid input, and 10,050 distinct applications.
- The web integration test compares the uploaded sample's structured report with the worker report and verifies that a failed upload displays an error.
- A fresh dependency install and local startup were checked with Node.js already installed. The worker also processed the sample after an install that omitted the local web dependencies.

See the [test output](../output/test-results.txt).
