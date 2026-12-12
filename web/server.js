import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import express from "express";
import multer from "multer";
import { enable_password_lock } from "./password_lock.js";

try {
  loadEnvFile(new URL("../.env", import.meta.url));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const app = express();
const worker_path = fileURLToPath(new URL("../src/worker.js", import.meta.url));
const worker_env = { ...process.env };
delete worker_env.APP_PASSWORD;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 1, fields: 2, fieldSize: 16 },
});

let current_job;

app.disable("x-powered-by");
if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
enable_password_lock(app, process.env.APP_PASSWORD);
app.use(express.static(fileURLToPath(new URL("./public/", import.meta.url))));

app.post("/jobs", upload.single("csv"), (request, response) => {
  if (!request.file || !/\.csv$/i.test(request.file.originalname)) {
    return response.status(400).json({ error: "Choose a CSV file to upload." });
  }
  if (current_job?.state === "running") {
    return response.status(409).json({ error: "A report is still running. Wait for it to finish." });
  }

  const review_date = request.body.review_date || "";
  if (typeof review_date !== "string" || (review_date && !/^\d{4}-\d{2}-\d{2}$/.test(review_date))) {
    return response.status(400).json({ error: "Enter a review date in YYYY-MM-DD format." });
  }

  const format = request.body.format ?? "txt";
  if (format !== "txt" && format !== "html") {
    return response.status(400).json({ error: "Choose Text or HTML tables for the report format." });
  }

  const args = ["-", "--format", format];
  if (review_date) args.push("--review-date", review_date);

  const child = fork(worker_path, args, { env: worker_env, execArgv: [], stdio: ["pipe", "ignore", "ignore", "ipc"] });
  const job = { id: randomUUID(), state: "running" };
  current_job = job;
  let result;

  child.once("message", (message) => { result = message; });
  child.once("error", () => {
    job.state = "failed";
    job.error = "The CSV worker could not start. Try uploading the file again.";
  });
  child.once("close", (code) => {
    if (job.state === "failed") return;
    if (code === 0 && result?.report) {
      job.report = result.report;
      job.state = "completed";
    } else {
      job.error = result?.error || "The CSV worker stopped before producing a report. Try again.";
      job.state = "failed";
    }
  });
  child.stdin.on("error", () => {
    // The close event reports a failure if the worker stops while reading the upload.
  });

  child.stdin.end(request.file.buffer);
  response.status(202).json(job);
});

app.get("/jobs/:id", (request, response) => {
  response.set("Cache-Control", "no-store");
  if (request.params.id !== current_job?.id) {
    return response.status(404).json({ error: "This run is no longer available. Upload the CSV again." });
  }
  response.json(current_job);
});

app.use((error, _request, response, _next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return response.status(413).json({ error: "Choose a CSV smaller than 25 MB." });
    }
    return response.status(400).json({ error: "Upload one CSV with an optional review date and report format." });
  }

  console.error(error.code || error.name);
  response.status(500).json({ error: "The upload could not be processed. Try again." });
});

const host = process.env.HOST ?? "127.0.0.1";
const server = app.listen(Number(process.env.PORT ?? 3000), host, () => {
  console.log(`Open http://127.0.0.1:${server.address().port} to test a CSV.`);
});
