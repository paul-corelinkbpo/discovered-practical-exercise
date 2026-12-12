#!/usr/bin/env node

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { add_html_reports } from "./html_reports.js";
import { process_export } from "./process_export.js";

const USAGE = "Usage: node src/worker.js <csv-path> [--output-dir reports] [--review-date YYYY-MM-DD] [--format txt|html]";
const child_run = typeof process.send === "function";
let response;

async function write_reports(report, output_dir, format) {
  const parent = resolve(output_dir);
  await mkdir(parent, { recursive: true });
  const run_dir = await mkdtemp(join(parent, `${report.review_date}-`));
  const export_timestamp = Math.floor(Date.now() / 1000);

  try {
    for (const [index, draft] of report.drafts.entries()) {
      const name = draft.manager.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 60);
      const filename = `${String(index + 1).padStart(2, "0")}_${name || "manager"}_${export_timestamp}.${format}`;
      const content = draft.html ?? `Subject: ${draft.subject}\n\n${draft.body}\n`;
      await writeFile(join(run_dir, filename), content);
    }

    const review_filename = `office_manager_review_${export_timestamp}.${format}`;
    const review_content = report.office_review.html ?? `${report.office_review.text}\n`;
    await writeFile(join(run_dir, review_filename), review_content);
  } catch (error) {
    await rm(run_dir, { recursive: true, force: true });
    throw error;
  }

  return run_dir;
}

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      "output-dir": { type: "string", default: "reports" },
      "review-date": { type: "string" },
      format: { type: "string", default: "txt" },
      help: { type: "boolean", short: "h" },
    },
  });

  if (values.help) {
    console.log(USAGE);
  } else {
    if (positionals.length !== 1) throw new Error(USAGE);
    const { format } = values;
    if (format !== "txt" && format !== "html") throw new Error("Choose txt or html for --format.");

    const report = await process_export(positionals[0], values["review-date"]);
    if (format === "html") add_html_reports(report);

    if (child_run) {
      response = { report };
    } else {
      const output_path = await write_reports(report, values["output-dir"], format);
      const { rows, stuck, unassigned } = report.counts;

      console.log(`Processed ${rows} rows. Flagged ${stuck} stuck and ${unassigned} unassigned applications.`);
      for (const warning of report.warnings) console.log(`- ${warning}`);
      console.log(`Reports saved to ${output_path}`);
    }
  }
} catch (error) {
  const message = error.code === "ENOENT" ? "The CSV file or output location could not be found." : error.message;
  if (child_run) response = { error: message };
  else console.error(message);
  process.exitCode = 1;
}

if (child_run && process.connected) {
  if (response) {
    await new Promise((resolve_send) => {
      process.send(response, (error) => {
        if (error) process.exitCode = 1;
        resolve_send();
      });
    });
  }

  if (process.connected) process.disconnect();
}
