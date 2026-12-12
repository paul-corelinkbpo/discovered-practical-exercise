import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";
import test from "node:test";
import express from "express";
import { process_export } from "../src/process_export.js";
import { enable_password_lock } from "../web/password_lock.js";

async function start_server(t, password = "") {
  const server = spawn(process.execPath, ["web/server.js"], {
    env: { ...process.env, PORT: "0", APP_PASSWORD: password },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const exit = once(server, "exit");
  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null) server.kill();
    await exit;
  });
  const [start] = await once(server.stdout, "data");
  return String(start).match(/http:\/\/127\.0\.0\.1:\d+/)[0];
}

function sign_in(origin, password) {
  return fetch(`${origin}/login`, {
    method: "POST",
    body: new URLSearchParams({ password }),
    redirect: "manual",
  });
}

test("local upload works without a password and surfaces failed uploads", { timeout: 10_000 }, async (t) => {
  const origin = await start_server(t);
  const page = await fetch(origin, { redirect: "manual" });
  assert.equal(page.status, 200);
  assert.match(await page.text(), /CSV upload/);

  async function upload_and_wait(content, format, review_date = "2026-11-30") {
    const form = new FormData();
    form.set("review_date", review_date);
    form.set("csv", new Blob([content], { type: "text/csv" }), "sample.csv");
    if (format) form.set("format", format);

    const response = await fetch(`${origin}/jobs`, { method: "POST", body: form });
    assert.equal(response.status, 202);

    let job = await response.json();
    while (job.state === "running") {
      await wait(20);
      job = await (await fetch(`${origin}/jobs/${job.id}`)).json();
    }
    return job;
  }

  const sample = await readFile("csv_test/random_050.csv", "utf8");
  const job = await upload_and_wait(sample, "txt");
  assert.equal(job.state, "completed");
  assert.deepEqual(job.report, await process_export("csv_test/random_050.csv", "2026-11-30"));

  await t.test("the HTML option returns table versions of the same reports", async () => {
    const html_job = await upload_and_wait(sample, "html");
    assert.equal(html_job.state, "completed");
    assert.deepEqual(html_job.report.counts, job.report.counts);
    const jordan = html_job.report.drafts.find((draft) => draft.manager === "Jordan Alvarez");
    assert.equal(jordan.stuck_count, 11);
    assert.match(jordan.html, /<table><thead>/);
    assert.match(jordan.html, /<td>Casey Diaz<\/td><td>applicant-50-029@example\.com<\/td>/);
    assert.match(html_job.report.office_review.html, /Needs a hiring manager.*<table><thead>/s);
  });

  const failure = await upload_and_wait("wrong,headers");
  assert.equal(failure.state, "failed");
  assert.match(failure.error, /no recognized Discovered column headers/);
  assert.equal((await fetch(`${origin}/jobs/${job.id}`)).status, 404);

  const empty = await upload_and_wait("");
  assert.equal(empty.state, "completed");
  assert.match(empty.report.office_review.text, /CSV is empty/);

  await t.test("rejects invalid review dates and returns validation errors", async () => {
    const form = new FormData();
    form.set("csv", new Blob([sample], { type: "text/csv" }), "sample.csv");
    form.set("review_date", "11/30/2026");
    const response = await fetch(`${origin}/jobs`, { method: "POST", body: form });
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, /Enter a review date in YYYY-MM-DD format\./);

    const failed_job = await upload_and_wait(sample, "txt", "2026-02-30");
    assert.equal(failed_job.state, "failed");
    assert.match(failed_job.error, /Enter a valid review date in YYYY-MM-DD format\./);
    assert.equal(failed_job.report, undefined);
  });

  await t.test("rejects an upload with a wrong file extension", async () => {
    const form = new FormData();
    form.set("csv", new Blob([sample], { type: "text/csv" }), "sample.txt");
    const response = await fetch(`${origin}/jobs`, { method: "POST", body: form });
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, /Choose a CSV file/);
  });

  await t.test("rejects a missing upload", async () => {
    const form = new FormData();
    form.set("review_date", "2026-11-30");
    const response = await fetch(`${origin}/jobs`, { method: "POST", body: form });
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, /Choose a CSV file/);
  });

  await t.test("rejects an upload over 25 MB", async () => {
    const form = new FormData();
    const oversized = Buffer.alloc(25 * 1024 * 1024 + 1);
    form.set("csv", new Blob([oversized], { type: "text/csv" }), "oversized.csv");
    const response = await fetch(`${origin}/jobs`, { method: "POST", body: form });
    assert.equal(response.status, 413);
    assert.match((await response.json()).error, /smaller than 25 MB/);
  });
});

test("the configured password protects the page and upload routes with a one-hour cookie", async (t) => {
  const password = "test-web-password";
  const origin = await start_server(t, password);

  const locked = await fetch(origin, { redirect: "manual" });
  assert.equal(locked.status, 302);
  assert.equal(locked.headers.get("location"), "/login");

  const login_page = await fetch(`${origin}/login`);
  assert.match(await login_page.text(), /type="password"/);
  assert.equal((await fetch(`${origin}/jobs`, { method: "POST" })).status, 401);
  assert.equal((await fetch(`${origin}/jobs/unknown`)).status, 401);

  const wrong = await sign_in(origin, "wrong-password");
  assert.equal(wrong.status, 401);
  assert.match(await wrong.text(), /Incorrect password/);
  assert.equal(wrong.headers.get("set-cookie"), null);

  const signed_in = await sign_in(origin, password);
  assert.equal(signed_in.status, 303);
  assert.equal(signed_in.headers.get("location"), "/");
  const session = signed_in.headers.get("set-cookie");
  assert.match(session, /Max-Age=3600/i);
  assert.match(session, /HttpOnly/i);
  assert.match(session, /SameSite=Strict/i);

  const headers = { Cookie: session.split(";")[0] };
  const page = await fetch(origin, { headers, redirect: "manual" });
  assert.equal(page.status, 200);
  assert.match(await page.text(), /CSV upload/);
  assert.equal((await fetch(`${origin}/jobs/unknown`, { headers })).status, 404);
});

test("the server rejects an expired session even if the cookie is still sent", async (t) => {
  const expires_in = 60 * 60 * 1000;
  let now = Date.parse("2026-11-30T00:00:00Z");
  t.mock.method(Date, "now", () => now);

  const app = express();
  enable_password_lock(app, "test-web-password");
  app.get("/jobs/example", (_request, response) => response.sendStatus(200));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => new Promise((resolve_close) => server.close(resolve_close)));
  await once(server, "listening");
  const origin = `http://127.0.0.1:${server.address().port}`;
  const signed_in = await sign_in(origin, "test-web-password");
  assert.equal(signed_in.status, 303);
  const headers = { Cookie: signed_in.headers.get("set-cookie").split(";")[0] };
  now += expires_in - 1;
  assert.equal((await fetch(`${origin}/jobs/example`, { headers })).status, 200);
  now += 1;
  assert.equal((await fetch(`${origin}/jobs/example`, { headers })).status, 401);
});
