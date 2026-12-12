import { execFileSync, spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { process_export } from "../src/process_export.js";

const REVIEW_DATE = "2026-11-30";
const SAMPLE_PATH = "csv_test/random_050.csv";
const HEADER = "Candidate Name,Email,Job Title,Hiring Manager,Status,Status Date,Assessment Score";

async function fixture(t, csv) {
  const folder = await mkdtemp(join(tmpdir(), "discovered-test-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const path = join(folder, "input.csv");
  await writeFile(path, csv);
  return { path, folder };
}

test("the November 30 synthetic demo agrees with the planned reports", async () => {
  const report = await process_export(SAMPLE_PATH, REVIEW_DATE);
  assert.deepEqual(report.counts, {
    rows: 50, duplicates: 2, applications: 48, stuck: 30, unassigned: 4, unassigned_stuck: 3,
  });

  const draft = report.drafts.find((item) => item.manager === "Jordan Alvarez");
  assert.equal(draft.stuck_count, 11);
  assert.equal(draft.applications[0].candidate, "Casey Diaz");
  assert.equal(draft.applications[0].days_in_status, 29);
  assert.match(draft.body, /Casey Diaz <applicant-50-029@example[.]com> — Customer Service Rep/);

  assert.deepEqual(report.office_review.unassigned.map(({ candidate, flag }) => [candidate, flag]), [
    ["Sage Flores", "Stuck"], ["Jules Bautista", "Stuck"],
    ["Blair Rivera", "Stuck"], ["Avery Navarro", "Below threshold"],
  ]);
  assert.match(report.office_review.text, /Verify missing status date/);
  assert.match(report.office_review.text, /Exact duplicate rows removed — 2/);
});

test("report rows sort by highest age, then name, with unknown ages last", async (t) => {
  const { path } = await fixture(t, [
    HEADER,
    "Zelda,zelda@example.com,Plumber,Test Manager,Assessment Completed,2026-11-20,",
    "Missing Date,missing@example.com,Plumber,Test Manager,Interview Requested,,",
    "Alice,alice@example.com,Plumber,Test Manager,Assessment Completed,2026-11-20,",
    "Morgan,morgan@example.com,Plumber,Test Manager,Offer Sent,2026-11-17,",
    "Young,young@example.com,Plumber,,Assessment Completed,2026-11-30,",
    "Zara,zara@example.com,Plumber,,New candidate,2026-11-24,",
    "Unknown Date,unknown@example.com,Plumber,,Offer Sent,,",
    "Aaron,aaron@example.com,Plumber,,New candidate,2026-11-24,",
  ].join("\n"));
  const report = await process_export(path, REVIEW_DATE);
  assert.deepEqual(report.drafts[0].applications.map(({ candidate }) => candidate), [
    "Morgan", "Alice", "Zelda", "Missing Date",
  ]);
  assert.deepEqual(report.office_review.unassigned.map(({ candidate }) => candidate), [
    "Aaron", "Zara", "Young", "Unknown Date",
  ]);
});

test("review dates default to today and an explicit date controls the eight-day cutoff", async (t) => {
  const { path } = await fixture(t, [
    HEADER,
    "Seven,seven@example.com,Electrician,Test Manager,New candidate,2026-11-23,",
    "Eight,eight@example.com,Electrician,Test Manager,New candidate,11/22/2026,",
    "Same Day,same@example.com,Electrician,Test Manager,Assessment Completed,30 Nov 2026,",
  ].join("\n"));
  const report = await process_export(path, REVIEW_DATE);
  assert.deepEqual(report.drafts[0].applications.map((item) => [item.candidate, item.days_in_status]), [
    ["Eight", 8], ["Same Day", 0],
  ]);

  const next_day = await process_export(path, "2026-12-01");
  assert.equal(next_day.review_date, "2026-12-01");
  const seven = next_day.drafts[0].applications.find((item) => item.candidate === "Seven");
  assert.equal(seven?.days_in_status, 8);

  const local_calendar = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short" });
  const before = local_calendar.format();
  const default_report = await process_export(path);
  assert.ok([before, local_calendar.format()].includes(default_report.review_date));
});

test("invalid status dates go to review with unknown age and preserve immediate follow-up", async (t) => {
  const { path } = await fixture(t, [
    HEADER,
    "Impossible Date,impossible@example.com,Electrician,,Offer Sent,2026-11-31,",
    "Future Date,future@example.com,Electrician,Test Manager,Send Assessment,2026-12-01,",
    "Wrong Format,wrong@example.com,Electrician,Test Manager,Assessment Completed,30/11/2026,",
    "Missing Date,missing@example.com,Electrician,Test Manager,Interview Requested,,",
  ].join("\n"));
  const report = await process_export(path, REVIEW_DATE);
  const [draft] = report.drafts;
  assert.deepEqual(draft.applications.map(({ candidate, days_in_status }) => [candidate, days_in_status]), [
    ["Missing Date", null], ["Wrong Format", null],
  ]);
  assert.match(draft.body, /Assessment Completed · Age unknown/);
  assert.match(draft.body, /Interview Requested · Age unknown/);

  const [impossible] = report.office_review.unassigned;
  const [future] = report.office_review.review_items;
  for (const application of [impossible, future]) {
    assert.equal(application.days_in_status, null);
    assert.equal(application.flag, "Review status date");
    assert.equal(application.stuck, false);
  }
  const review = report.office_review.text;
  assert.match(review, /Impossible Date .* Age unknown · Review status date\n  Verify invalid status date\./);
  assert.match(review, /Future Date .* Status date is after the review date/);
  assert.match(review, /Wrong Format .* Verify invalid status date/);
  assert.match(review, /Missing Date .* Verify missing status date/);
});

test("matching uses both identity fields and the job, while rejection takes precedence", async (t) => {
  const { path } = await fixture(t, [
    HEADER,
    "Casey,casey@example.com,Plumber,Test Manager,Rejected,2026-11-05,",
    "casey,CASEY@example.com,Plumber,Test Manager,Interview Scheduled,2026-11-10,",
    "Casey,casey@example.com,Electrician,Second Manager,Interview Requested,2026-11-29,",
    "Casey,another@example.com,Plumber,Test Manager,Assessment Completed,2026-11-29,",
    "Different,casey@example.com,Electrician,Second Manager,Assessment Completed,2026-11-29,",
    "Progressed,progressed@example.com,Plumber,Test Manager,Interview Scheduled,2026-11-15,",
    "Progressed,progressed@example.com,Plumber,Test Manager,New candidate,2026-11-28,",
  ].join("\n"));
  const report = await process_export(path, REVIEW_DATE);
  assert.equal(report.counts.applications, 5);
  assert.equal(report.counts.stuck, 4);
  const draft = report.drafts.find((draft) => draft.manager === "Test Manager");
  assert.equal(draft.stuck_count, 2);
  assert.match(draft.body, /Casey <casey@example\.com> — Plumber\. Active status also listed\. Confirm whether to reopen\./);
  assert.equal(draft.applications[0].status, "Interview Scheduled");
  assert.equal(draft.applications[0].days_in_status, 15);
  assert.deepEqual(report.office_review.review_items.map(({ comment }) => comment), [
    "Active status also listed. Confirm whether to reopen.",
    "Nov 28 shows New candidate. Verify interview status.",
  ]);
});

test("email validation checks format and keeps malformed addresses separate", async (t) => {
  const { path } = await fixture(t, [
    HEADER,
    "Jordan Rivera,weekend.runner+jobs@example.com,Plumber,Second Manager,Interview Requested,2026-11-30,",
    "Invalid,wrong.example.com,Plumber,Second Manager,Assessment Completed,2026-11-28,",
    "Invalid,wrong.example.com,Plumber,Second Manager,Interview Requested,2026-11-29,",
    "Invalid Domain,bad@.example.com,Plumber,Second Manager,Assessment Completed,2026-11-29,",
    "Missing,,Plumber,Second Manager,Assessment Completed,2026-11-29,",
  ].join("\n"));
  const report = await process_export(path, REVIEW_DATE);
  assert.equal(report.counts.applications, 5);
  assert.equal(report.counts.stuck, 5);
  const alias = report.drafts[0].applications.find((item) => item.candidate === "Jordan Rivera");
  assert.equal(alias.email, "weekend.runner+jobs@example.com");
  assert.equal(alias.comment, "");
  assert.equal(report.office_review.review_items.filter((item) => item.comment === "Verify invalid email format.").length, 3);
  assert.match(report.warnings.join("\n"), /Rows with invalid email format — 3/);
});

test("same-stage rows use the latest date and ambiguous ownership goes to review", async (t) => {
  const { path } = await fixture(t, [
    HEADER,
    "Reassigned,moved@example.com,Plumber,Test Manager,Interview Scheduled,2026-11-01,",
    "Reassigned,moved@example.com,Plumber,Second Manager,Interview Scheduled,2026-11-28,",
    "Ambiguous,tie@example.com,Plumber,Test Manager,Interview Requested,2026-11-28,",
    "Ambiguous,tie@example.com,Plumber,Second Manager,Interview Requested,2026-11-28,",
    "Unknown,other@example.com,Plumber,Second Manager,Hired,2026-11-20,",
  ].join("\n"));
  const report = await process_export(path, REVIEW_DATE);
  assert.equal(report.drafts[0].manager, "Second Manager");
  assert.equal(report.drafts[0].stuck_count, 0);
  assert.equal(report.office_review.unassigned[0].flag, "Stuck");
  assert.match(report.office_review.text, /Hiring managers disagree\. Verify ownership\./);
  assert.match(report.office_review.text, /Verify missing or unfamiliar status/);
});

test("reordered and extra columns, quoted fields, BOM, and short records are visible", async (t) => {
  const { path } = await fixture(t, [
    "\ufeffStatus,Candidate Name,Job Title,Email,Note,Status Date",
    'New candidate,"Named, Applicant",Plumber,named@example.com,"A, note",2026-11-20',
    "Send Assessment,Short,Electrician,short@example.com,,",
    "Interview Requested,Shorter,Electrician,shorter@example.com",
  ].join("\r\n"));
  const report = await process_export(path, REVIEW_DATE);
  assert.equal(report.counts.unassigned, 3);
  assert.equal(report.counts.unassigned_stuck, 2);
  assert.match(report.office_review.text, /Named, Applicant/);
  assert.match(report.office_review.text, /different number of fields/);
  assert.match(report.warnings.join("\n"), /Missing CSV columns .* hiring manager/);
  assert.match(report.warnings.join("\n"), /Extra CSV columns .* note/);
  assert.match(report.warnings.join("\n"), /reordered/);
});

test("empty CSVs produce review notes and structurally invalid CSVs return a clear error", async (t) => {
  const { path } = await fixture(t, "");
  assert.match((await process_export(path, REVIEW_DATE)).office_review.text, /CSV is empty/);
  await writeFile(path, HEADER);
  assert.match((await process_export(path, REVIEW_DATE)).office_review.text, /no applicant rows/);
  await writeFile(path, "random,unrelated,headers");
  await assert.rejects(process_export(path, REVIEW_DATE), /no recognized/);
  await writeFile(path, HEADER + '\n"unclosed');
  await assert.rejects(process_export(path, REVIEW_DATE), /unclosed quotes or broken fields/);
});

test("the worker processes more than 10,000 distinct applications", async (t) => {
  const rows = Array.from({ length: 10_050 }, (_, index) =>
    `Candidate ${index},person${index}@example.com,Plumber,Test Manager,New candidate,2026-11-22,`,
  );
  const { path } = await fixture(t, [HEADER, ...rows].join("\n"));
  const report = await process_export(path, REVIEW_DATE);
  assert.equal(report.counts.applications, rows.length);
  assert.equal(report.drafts[0].stuck_count, rows.length);
});

test("the standalone worker writes the same copy-ready text by default and with --format txt", async (t) => {
  const { folder } = await fixture(t, "");
  const output_dir = join(folder, "reports");
  const args = ["src/worker.js", SAMPLE_PATH, "--output-dir", output_dir, "--review-date", REVIEW_DATE];

  const started = Math.floor(Date.now() / 1000);
  const output = execFileSync(process.execPath, args, { encoding: "utf8" });
  const finished = Math.floor(Date.now() / 1000);
  assert.match(output, /Processed 50 rows/);

  const [run_dir] = await readdir(output_dir);
  const names = await readdir(join(output_dir, run_dir));
  const timestamps = new Set();
  for (const name of names) {
    const timestamp = /_(\d{10})\.txt$/.exec(name);
    assert.ok(timestamp, `Expected a Unix timestamp in ${name}`);
    timestamps.add(Number(timestamp[1]));
  }
  assert.equal(timestamps.size, 1);
  const [timestamp] = timestamps;
  assert.ok(timestamp >= started && timestamp <= finished);

  const draft_name = names.find((name) => name.endsWith(`_jordan_alvarez_${timestamp}.txt`));
  const draft = await readFile(join(output_dir, run_dir, draft_name), "utf8");
  assert.match(draft, /^Subject: Weekly applicant follow-up/);
  assert.equal(draft.split("\n").filter((line) => line.startsWith("- ")).length, 11);

  assert.ok(names.includes(`office_manager_review_${timestamp}.txt`));

  execFileSync(process.execPath, [...args, "--format", "txt"]);
  const runs = await readdir(output_dir);
  assert.equal(runs.length, 2);
  const explicit_run = runs.find((name) => name !== run_dir);
  const explicit_names = await readdir(join(output_dir, explicit_run));
  assert.equal(explicit_names.length, names.length);
  assert.ok(explicit_names.every((name) => name.endsWith(".txt")));
  const explicit_draft = explicit_names.find((name) => /_jordan_alvarez_\d{10}\.txt$/.test(name));
  assert.equal(await readFile(join(output_dir, explicit_run, explicit_draft), "utf8"), draft);
});

test("the standalone worker rejects invalid review dates before creating reports", async (t) => {
  const { folder } = await fixture(t, "");
  const output_dir = join(folder, "reports");
  for (const review_date of ["11/30/2026", "2026-02-30"]) {
    const invalid = spawnSync(process.execPath, [
      "src/worker.js", SAMPLE_PATH, "--output-dir", output_dir, "--review-date", review_date,
    ], { encoding: "utf8" });
    assert.equal(invalid.status, 1);
    assert.match(invalid.stderr, /Enter a valid review date in YYYY-MM-DD format\./);
    await assert.rejects(readdir(output_dir), { code: "ENOENT" });
  }
});

test("the standalone worker reports a nonexistent CSV path", async (t) => {
  const { folder } = await fixture(t, "");
  const output_dir = join(folder, "reports");
  const missing = spawnSync(process.execPath, [
    "src/worker.js", join(folder, "missing.csv"), "--output-dir", output_dir,
  ], { encoding: "utf8" });

  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /CSV file or output location could not be found/);
  await assert.rejects(readdir(output_dir), { code: "ENOENT" });
});

test("HTML exports write timestamped tables and escape CSV values", async (t) => {
  const { path, folder } = await fixture(t, [
    HEADER,
    "<b>Example</b>,example@example.com,Plumber & Electrician,Test Manager,Assessment Completed,2026-11-29,",
    "Unassigned,unassigned@example.com,Plumber,,New candidate,2026-11-20,",
    "Missing Email,,Plumber,,New candidate,2026-11-20,",
    "Reopen,reopen@example.com,Plumber,Test Manager,Rejected,2026-11-20,",
    "Reopen,reopen@example.com,Plumber,Test Manager,Interview Scheduled,2026-11-28,",
  ].join("\n"));
  const output_dir = join(folder, "reports");
  const args = ["src/worker.js", path, "--output-dir", output_dir, "--review-date", REVIEW_DATE, "--format"];
  execFileSync(process.execPath, [...args, "html"]);

  const [run_dir] = await readdir(output_dir);
  const names = (await readdir(join(output_dir, run_dir))).sort();
  const [draft_name, review_name] = names;
  const stamp = /^01_test_manager_(\d{10})\.html$/.exec(draft_name)?.[1];
  assert.ok(stamp);
  assert.deepEqual(names, [draft_name, `office_manager_review_${stamp}.html`]);

  const draft = await readFile(join(output_dir, run_dir, draft_name), "utf8");
  const review = await readFile(join(output_dir, run_dir, review_name), "utf8");
  assert.match(draft, /^<!doctype html>/);
  assert.match(draft, /<table><thead>/);
  assert.match(draft, /<th scope="col">Email<\/th>/);
  assert.match(draft, /&lt;b&gt;Example&lt;\/b&gt;.*<td>example@example\.com<\/td>.*Plumber &amp; Electrician/);
  assert.doesNotMatch(draft, /<b>Example<\/b>/);
  assert.match(draft, /Reopening to verify.*<td>reopen@example\.com<\/td>/s);
  assert.match(review, /<table><thead>/);
  assert.match(review, /<td>Unassigned<\/td><td>unassigned@example\.com<\/td>.*<td>Stuck<\/td>/);
  assert.match(review, /<td>Missing Email<\/td><td>Unknown<\/td>/);

  const invalid = spawnSync(process.execPath, [...args, "pdf"], { encoding: "utf8" });
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /Choose txt or html/);
});
