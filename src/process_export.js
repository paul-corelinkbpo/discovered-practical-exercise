import { readFile } from "node:fs/promises";
import { text } from "node:stream/consumers";
import { parse } from "csv-parse/sync";

const DAY = 86_400_000;
const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

const HEADERS = {
  "candidate name": "name",
  email: "email",
  "job title": "job",
  "hiring manager": "manager",
  status: "input_status",
  "status date": "date_text",
  "assessment score": "score",
};

const RULES = {
  "New candidate": {
    next: "Review the application and decide the next step.",
    verify: "application status",
  },
  "Send Assessment": {
    next: "Confirm the assessment was sent and resend it if needed.",
    verify: "assessment status",
  },
  "Assessment Completed": {
    immediate: true,
    reason: "Assessment follow-up is due.",
    next: "Verify whether someone contacted the candidate and follow up if needed.",
    verify: "assessment status",
  },
  "Interview Requested": {
    immediate: true,
    reason: "Booking follow-up is due.",
    next: "Check whether the candidate booked and send a reminder if needed.",
    verify: "interview status",
  },
  "Interview Scheduled": {
    next: "Verify the appointment date or record the outcome.",
    verify: "interview status",
  },
  "Offer Sent": {
    next: "Check for a response and follow up if needed.",
    verify: "offer status",
  },
  Rejected: {},
};

const STAGES = Object.keys(RULES);
const DISPLAY_DATE = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });
const SHORT_DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const CANDIDATE_NAMES = new Intl.Collator("en", { sensitivity: "base" });

function age_label(days) {
  if (days === null) return "Age unknown";
  return days === 1 ? "1 day in status" : `${days} days in status`;
}

function candidate_label(item) {
  const email = item.email ? `<${item.email}>` : "(email unknown)";
  return `${item.candidate} ${email} — ${item.job}`;
}

function valid_email_format(email) {
  const [local, domain, extra] = email.split("@");
  if (!local || !domain || extra !== undefined) return false;
  if (/[\s<>()\[\]\\,;:"]/.test(local) ||
      local.startsWith(".") || local.endsWith(".") || local.includes("..")) return false;

  const labels = domain.split(".");
  return labels.length > 1 && labels.every((label) => /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label));
}

function compare_report_items(first, second) {
  const days_difference = (second.days_in_status ?? -1) - (first.days_in_status ?? -1);
  return days_difference || CANDIDATE_NAMES.compare(first.candidate, second.candidate);
}

function date_day(text) {
  let year, month, day;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const numeric = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const named = /^(\d{1,2}) ([a-z]+) (\d{4})$/i.exec(text);

  if (iso) [, year, month, day] = iso.map(Number);
  else if (numeric) [, month, day, year] = numeric.map(Number);
  else if (named) {
    day = Number(named[1]);
    const month_name = named[2].toLowerCase();
    month = MONTHS.findIndex((name) => name === month_name || name.slice(0, 3) === month_name) + 1;
    year = Number(named[3]);
  } else return null;

  const timestamp = Date.UTC(year, month - 1, day);
  const date = new Date(timestamp);

  if (date.getUTCFullYear() !== year || date.getUTCMonth() + 1 !== month || date.getUTCDate() !== day) {
    return null;
  }

  return timestamp;
}

async function read_export(csv_path, review_day) {
  const csv = csv_path === "-" ? await text(process.stdin) : await readFile(csv_path, "utf8");
  const warnings = [];
  const groups = new Map();
  let records;

  try {
    records = csv.trim()
      ? parse(csv, { bom: true, skip_empty_lines: true, relax_column_count: true, info: true })
      : [];
  } catch (error) {
    throw new Error(`The CSV could not be read near line ${error.lines ?? 1}. Check for unclosed quotes or broken fields.`);
  }

  if (records.length === 0) {
    warnings.push("The CSV is empty.");
    return { groups, warnings, rows: 0, duplicates: 0 };
  }

  const header = records.shift().record.map((value) => value.trim().toLowerCase());

  if (!header.some((name) => Object.hasOwn(HEADERS, name))) {
    throw new Error("The CSV has no recognized Discovered column headers.");
  }
  if (new Set(header).size !== header.length) {
    throw new Error("The CSV contains repeated column headers. Give each column a unique name and try again.");
  }

  const positions = new Map(header.map((name, index) => [name, index]));
  const missing = Object.keys(HEADERS).filter((name) => !positions.has(name));
  const extra = header.filter((name) => !Object.hasOwn(HEADERS, name));
  const known = header.filter((name) => Object.hasOwn(HEADERS, name));
  const expected = Object.keys(HEADERS).filter((name) => positions.has(name));

  if (missing.length) warnings.push(`Missing CSV columns — ${missing.join(", ")}.`);
  if (extra.length) warnings.push(`Extra CSV columns — ${extra.map((name) => name || "(blank)").join(", ")}.`);
  if (known.some((name, index) => name !== expected[index])) {
    warnings.push("CSV columns were reordered and matched by header name.");
  }
  if (!records.length) warnings.push("The CSV has headers and no applicant rows.");

  const seen = new Set();
  let duplicates = 0;
  let missing_manager = 0;
  let invalid_email = 0;
  let unusable_date = 0;

  for (const { record, info } of records) {
    const exact_key = JSON.stringify(record);
    if (seen.has(exact_key)) {
      duplicates++;
      continue;
    }
    seen.add(exact_key);

    const row = { comments: [], line: info.lines };
    for (const [name, key] of Object.entries(HEADERS)) {
      row[key] = (record[positions.get(name)] ?? "").trim().replace(/\s+/g, " ");
    }

    if (record.length !== header.length) row.comments.push(`CSV line ${row.line} has a different number of fields.`);
    if (!row.manager) missing_manager++;

    row.rank = STAGES.findIndex((status) => status.toLowerCase() === row.input_status.toLowerCase());
    row.status = STAGES[row.rank] ?? (row.input_status || "Unknown status");
    if (row.rank === -1) row.comments.push("Verify missing or unfamiliar status.");

    row.status_day = date_day(row.date_text);
    if (row.status_day !== null && row.status_day > review_day) {
      row.status_day = null;
      row.comments.push("Status date is after the review date. Verify date.");
    } else if (row.status_day === null) {
      const reason = row.date_text ? "invalid" : "missing";
      row.comments.push(`Verify ${reason} status date.`);
    }
    if (row.status_day === null) unusable_date++;

    const name_key = row.name.toLowerCase();
    const email_valid = valid_email_format(row.email);
    const email_key = email_valid ? row.email.toLowerCase() : "";
    const job_key = row.job.toLowerCase();

    if (row.email && !email_valid) {
      row.comments.push("Verify invalid email format.");
      invalid_email++;
    }
    if (!name_key || !row.email || !job_key) {
      row.comments.push(`Verify candidate name, email, or job on line ${row.line}.`);
    }

    const application_key = name_key && email_key && job_key
      ? JSON.stringify([name_key, email_key, job_key])
      : row.line;
    if (!groups.has(application_key)) groups.set(application_key, []);
    groups.get(application_key).push(row);
  }

  if (duplicates) warnings.push(`Exact duplicate rows removed — ${duplicates}.`);
  if (missing_manager) warnings.push(`Rows with no hiring manager — ${missing_manager}.`);
  if (invalid_email) warnings.push(`Rows with invalid email format — ${invalid_email}.`);
  if (unusable_date) warnings.push(`Rows with a missing or unusable status date — ${unusable_date}.`);

  return { groups, warnings, rows: records.length, duplicates };
}

export async function process_export(csv_path, review_date) {
  if (review_date === undefined) {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    review_date = `${today.getFullYear()}-${month}-${day}`;
  }

  const review_day = date_day(review_date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(review_date) || review_day === null) {
    throw new Error("Enter a valid review date in YYYY-MM-DD format.");
  }

  const { groups, warnings, rows, duplicates } = await read_export(csv_path, review_day);
  const managers = new Map();
  const unassigned = [];
  const review_items = [];
  let stuck_total = 0;

  for (const group of groups.values()) {
    group.sort((a, b) => b.rank - a.rank ||
      (b.status_day ?? Number.MIN_SAFE_INTEGER) - (a.status_day ?? Number.MIN_SAFE_INTEGER));

    const selected = group[0];
    const comments = new Set(selected.comments);
    const rejected = selected.status === "Rejected";
    const active_conflict = group.find((row) => row.rank >= 0 && row.status !== selected.status);
    const unknown_status = group.some((row) => row.rank === -1);

    if (active_conflict) {
      if (rejected) {
        comments.add("Active status also listed. Confirm whether to reopen.");
      } else {
        const other_date = date_day(active_conflict.date_text);
        const label = other_date === null ? "Another row" : SHORT_DATE.format(other_date);
        comments.add(`${label} shows ${active_conflict.status}. Verify ${RULES[selected.status].verify}.`);
      }
    }
    if (unknown_status) comments.add("Verify missing or unfamiliar status.");

    let manager = selected.manager;
    const owners = new Set(
      group.filter((row) => row.status === selected.status &&
        (row.status_day === selected.status_day || row.status_day === null))
        .map((row) => row.manager.toLowerCase()).filter(Boolean),
    );
    if (owners.size > 1) {
      manager = "";
      comments.add("Hiring managers disagree. Verify ownership.");
    }

    const days = selected.status_day === null ? null : (review_day - selected.status_day) / DAY;
    const rule = RULES[selected.status];
    const stuck = !rejected && !unknown_status && (rule.immediate === true || (days !== null && days >= 8));

    let flag = "Below threshold";
    if (rejected) flag = "Closed";
    else if (unknown_status) flag = "Review status";
    else if (stuck) flag = "Stuck";
    else if (days === null) flag = "Review status date";

    const item = {
      candidate: selected.name || `Unnamed candidate (line ${selected.line})`,
      email: selected.email,
      job: selected.job || "Unknown job",
      manager,
      status: selected.status,
      rank: selected.rank,
      days_in_status: days,
      stuck,
      flag,
      reason: stuck ? (rule.reason ?? "In this stage for 8+ days.") : "",
      next_action: stuck ? rule.next : "",
      comment: [...comments].join(" "),
    };

    if (stuck) stuck_total++;
    if (!manager) {
      unassigned.push(item);
      continue;
    }

    const manager_key = manager.toLowerCase();
    if (!managers.has(manager_key)) managers.set(manager_key, { manager, stuck: [], reopen: [] });
    if (stuck) managers.get(manager_key).stuck.push(item);
    if (rejected && active_conflict) managers.get(manager_key).reopen.push(item);
    if (item.comment) review_items.push(item);
  }

  const review_label = DISPLAY_DATE.format(review_day);
  unassigned.sort(compare_report_items);
  review_items.sort(compare_report_items);

  const drafts = [];
  for (const manager of managers.values()) {
    const subject = `Weekly applicant follow-up for ${review_label}`;
    const lines = [`Hi ${manager.manager.split(" ")[0]},`, ""];
    if (manager.stuck.length) lines.push("Could you review these applications this week?", "");
    else lines.push("There are no stuck applications for this review.", "");

    manager.stuck.sort(compare_report_items);
    manager.reopen.sort(compare_report_items);

    for (const item of manager.stuck) {
      lines.push(
        `- ${candidate_label(item)}`,
        `  ${item.status} · ${age_label(item.days_in_status)}`,
        `  ${item.reason} ${item.next_action}`,
      );
      if (item.comment) lines.push(`  ${item.comment}`);
      lines.push("");
    }

    if (manager.reopen.length) lines.push("Reopening to verify", "");
    for (const item of manager.reopen) lines.push(`- ${candidate_label(item)}. ${item.comment}`);
    if (manager.reopen.length) lines.push("");
    lines.push("Thanks!");

    drafts.push({
      manager: manager.manager,
      subject,
      body: lines.join("\n"),
      stuck_count: manager.stuck.length,
      applications: manager.stuck,
      review_items: manager.reopen,
    });
  }

  const review_title = `Office manager review — ${review_label}`;
  const review_lines = [review_title, "", "Needs a hiring manager", ""];
  if (!unassigned.length) review_lines.push("There are no unassigned applications.");
  for (const item of unassigned) {
    review_lines.push(`- ${candidate_label(item)} · ${item.status} · ${age_label(item.days_in_status)} · ${item.flag}`);
    if (item.comment) review_lines.push(`  ${item.comment}`);
  }

  if (review_items.length) review_lines.push("", "Other items to verify", "");
  for (const item of review_items) {
    review_lines.push(`- ${candidate_label(item)} (${item.manager}). ${item.comment}`);
  }

  if (warnings.length) review_lines.push("", "Import warnings", "", ...warnings.map((warning) => `- ${warning}`));

  return {
    review_date,
    counts: {
      rows, duplicates, applications: groups.size, stuck: stuck_total,
      unassigned: unassigned.length, unassigned_stuck: unassigned.filter((item) => item.stuck).length,
    },
    drafts,
    office_review: { title: review_title, unassigned, review_items, text: review_lines.join("\n") },
    warnings,
  };
}
