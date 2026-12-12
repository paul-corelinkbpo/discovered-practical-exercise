# Discovered practical exercise

The app reads a weekly Discovered CSV and prepares an email draft for each hiring manager. Each draft shows who needs follow-up, why, how long they’ve been in that status, and what to do next. The office manager gets a separate list of unassigned applications and items to verify.

## Try it in your browser

1. Install [Node.js 22 or newer](https://nodejs.org/en/download). Open a terminal in the project folder, where `package.json` is located.
2. Install the dependencies and start the local upload page.

   ```sh
   npm ci
   npm start
   ```

3. Open [the upload page](http://127.0.0.1:3000) and choose [random_050.csv](csv_test/random_050.csv) from `csv_test`.
4. Set **Review date** to **November 30, 2026**. Leave **Report format** on **Plain text** or choose **HTML tables** for a compact view. Click **Generate reports**.
5. Open **Jordan Alvarez’s draft**. It should show **11 stuck applications**, starting with Casey Diaz (`applicant-50-029@example.com`) at **29 days in status**. The **Office manager review** should show **4 unassigned applications**, with **3 marked stuck**.
6. Click **Copy draft** to paste a draft into an email. Press **Ctrl+C** in the terminal when you’re done.

The upload page accepts CSVs up to **25 MB**. The results stay on the page until you start another run or stop the server. Use the terminal command below to save report files.

### Optional browser settings

The upload page starts with the defaults below. To change them, copy [`.env.example`](.env.example) to `.env` beside `package.json`. If you already have a `.env` file, edit that copy.

```sh
cp -n .env.example .env
```

| Setting | Default | How to change it |
| --- | --- | --- |
| `PORT` | `3000` | Set a different port if needed, then open the address printed in the terminal. |
| `APP_PASSWORD` | Blank for direct access | Set a password in `.env` to turn on sign-in. The sign-in lasts one hour. |

Restart the upload page after editing `.env`.

When deploying the upload page in Coolify, run `npm start`, expose container port `3000`, and set the runtime environment variable `HOST=0.0.0.0`. Route the app through HTTPS and set `APP_PASSWORD` to require sign-in. Set `TRUST_PROXY=1` when Traefik is the only proxy hop to the container so Express can mark the session cookie as Secure. Leave the container port unmapped on the host.

## Run the worker from the terminal

The Node.js worker is the app you deploy. It reads one CSV, saves the reports, and exits. Run this from the project folder after `npm ci`.

```sh
node src/worker.js csv_test/random_050.csv --review-date 2026-11-30
```

| Argument | What it does |
| --- | --- |
| `<csv-path>` | The required path to the CSV export. |
| `--review-date YYYY-MM-DD` | Sets the date used to count days in status. Defaults to the day the worker runs. |
| `--output-dir <folder>` | Sets where reports are saved. The default is `reports/` under the folder where you ran the command. |
| `--format txt` or `--format html` | Saves plain text (`txt`, the default) or HTML tables (`html`) you can open in a browser. |
| `--help` or `-h` | Shows the available arguments. |

Open the folder printed after **Reports saved to …**. Each run creates a new subfolder named for its review date. Inside, you’ll find one draft per hiring manager and an office manager review file. Each filename ends in the run’s Unix timestamp in seconds, as in `office_manager_review_<timestamp>.txt`.

The drafts include each candidate’s email when supplied. Within each report section, the longest waits appear first. If two candidates have waited the same number of days, they’re sorted by name. Rows with unknown ages appear last.

## How the worker flags applications

- **Assessment Completed** and **Interview Requested** need follow-up at the weekly review, even when their age is unknown. Other active statuses are flagged once they’ve been in that status for **8 calendar days or more**.
- If the same full name and valid email appear on multiple rows for the same job, the worker keeps the furthest stage reached. It removes exact duplicates and keeps applications for different jobs separate. `Rejected` takes priority, with a note to verify whether to reopen if another row shows an active status.
- The office manager sees all unassigned applications, including those that are stuck. The review list also shows conflicts, invalid email formats, and import warnings.

Use a Discovered CSV with these seven column names.

```text
Candidate Name,Email,Job Title,Hiring Manager,Status,Status Date,Assessment Score
```

The worker matches columns by name and reports any extra, missing, or reordered columns. The assessment score is included in the export for context. Follow-up is based on the selected status and its date.

### Supported date formats

| Where you enter the date | Accepted formats |
| --- | --- |
| **Status Date** in the CSV | `2026-11-30`, `11/30/2026` (month first), or an English month name such as `30 Nov 2026` or `30 November 2026`. The month and day can use one or two digits in the slash format. |
| **Review date** on the upload page or `--review-date` in the terminal | Use a valid `YYYY-MM-DD` date, such as `2026-11-30`. Leave it blank on the page or omit the option to use the worker machine’s local date. |

A blank or invalid **status date**, or one after the review date, goes to the office manager for review. The worker continues and treats the age as unknown. Applications that use the eight-day rule wait for a verified date. The two weekly follow-up statuses still qualify.

An invalid **review date** stops the run before it generates reports. The upload page displays the error. In the terminal, the worker prints the error and exits with code `1`.

## Run the tests

Run `npm test` after installing the full dependencies with `npm ci`. Expect **22 passing tests**. The tests check the sample counts, browser and terminal reports, review dates, missing fields, duplicates, unusual columns, invalid input, a file with more than 10,000 rows, and optional sign-in. [Saved test results](output/test-results.txt)

All supplied CSVs use synthetic data and `example.com` addresses. Try these files with the review date set to `2026-11-30`.

| File | What to expect |
| --- | --- |
| [50 rows](csv_test/random_050.csv), [150 rows](csv_test/random_150.csv), [300 rows](csv_test/random_300.csv), or [500 rows](csv_test/random_500.csv) | The worker processes the listed number of rows and writes reports. |
| [15,000 rows](csv_test/random_15000.csv) | The worker processes all 15,000 rows and writes 10 hiring manager drafts and one office manager review list. |
| [Invalid CSV syntax](csv_test/invalid_csv_syntax.csv) | The worker reports a broken field or an unclosed quote. |
| [Invalid column structure](csv_test/invalid_csv_structure.csv) | The worker reports repeated column headers. |

For an invalid file, the worker exits with code `1` and produces no reports. A completed run exits with code `0` and lists any warnings in the office manager’s review file.

## Schedule the worker

1. On a machine with Node.js 22 or newer, copy `src/`, `package.json`, and `package-lock.json`. Copy `csv_test/random_050.csv` as well if you want to verify the installation.
2. Run `npm ci --omit=dev` on that machine, then run the sample command above. Check the reports against the browser sample counts. The scheduled job only needs the standalone worker.
3. Put the weekly export at a known path before the job starts. Give the account that runs the job permission to read the CSV and write the reports and log.
4. If the machine uses cron, run `crontab -e` as that account and adapt the example below. Use `command -v node` to find the full path to Node.js. Replace the example project, CSV, reports, and log paths with your own.

   ```cron
   0 9 * * 1 /usr/bin/node /srv/discovered-worker/src/worker.js /srv/discovered-worker/inbox/weekly.csv --output-dir /srv/discovered-worker/reports >> /srv/discovered-worker/worker.log 2>&1
   ```

   This runs every Monday at 9 a.m. in the scheduler’s time zone. Choose a time after the export is ready. Check the log and report folder after the first scheduled run.

## Submission materials

- [Definition of done and customer questions](requirements/DEFINITION_OF_DONE.md)
- [Planning brief and assumptions](requirements/PLANNING_BRIEF.md)
- [Build notes, next steps, and verification](requirements/SUBMISSION_NOTES.md)
