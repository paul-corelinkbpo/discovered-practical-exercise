const HTML_ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escape_html(value) {
  return String(value).replace(/[&<>"']/g, (character) => HTML_ENTITIES[character]);
}

function table(columns, rows) {
  const headings = columns.map((column) => `<th scope="col">${escape_html(column)}</th>`).join("");
  const body = rows.map((row) => {
    const cells = row.map((cell) => `<td>${escape_html(cell)}</td>`).join("");
    return `<tr>${cells}</tr>`;
  }).join("\n");

  return `<div class="report_table"><table><thead><tr>${headings}</tr></thead><tbody>\n${body}\n</tbody></table></div>`;
}

function document_html(title, body) {
  const heading = escape_html(title);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${heading}</title>
  <style>
    body { margin: 0; color: #142322; font: 16px/1.45 system-ui, sans-serif; }
    article { max-width: 72rem; margin: 2rem auto; padding: 0 1rem; }
    h1 { font-size: 1.5rem; margin-bottom: .75rem; }
    h2 { font-size: 1.125rem; }
    .report_table { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: .875rem; }
    th, td { padding: .4rem .6rem; border: 1px solid #c9d6d3; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
    th { background: #eaf2ef; }
    tbody tr:nth-child(even) { background: #f5f8f7; }
  </style>
</head>
<body><article class="report_body">
<h1>${heading}</h1>
${body}
</article></body>
</html>
`;
}

export function add_html_reports(report) {
  for (const draft of report.drafts) {
    const first_name = escape_html(draft.manager.split(" ")[0]);
    let body = `<p>Hi ${first_name},</p>`;

    if (draft.applications.length) {
      body += "<p>Could you review these applications this week?</p>";
      body += table(["Candidate", "Email", "Job", "Status", "Days", "Reason and next action"],
        draft.applications.map((item) => [
          item.candidate, item.email || "Unknown", item.job, item.status, item.days_in_status ?? "Unknown",
          [item.reason, item.next_action, item.comment].filter(Boolean).join(" "),
        ]));
    } else {
      body += "<p>There are no stuck applications for this review.</p>";
    }

    if (draft.review_items.length) {
      body += "<h2>Reopening to verify</h2>";
      body += table(["Candidate", "Email", "Job", "Review note"], draft.review_items.map((item) =>
        [item.candidate, item.email || "Unknown", item.job, item.comment]));
    }

    draft.html = document_html(draft.subject, body + "<p>Thanks!</p>");
  }

  const review = report.office_review;
  let body = "<h2>Needs a hiring manager</h2>";

  if (review.unassigned.length) {
    body += table(["Candidate", "Email", "Job", "Status", "Days", "Flag", "Review note"],
      review.unassigned.map((item) => [
        item.candidate, item.email || "Unknown", item.job, item.status,
        item.days_in_status ?? "Unknown", item.flag, item.comment || "—",
      ]));
  } else {
    body += "<p>There are no unassigned applications.</p>";
  }

  if (review.review_items.length) {
    body += "<h2>Other items to verify</h2>";
    body += table(["Candidate", "Email", "Job", "Hiring manager", "Review note"], review.review_items.map((item) =>
      [item.candidate, item.email || "Unknown", item.job, item.manager, item.comment]));
  }

  if (report.warnings.length) {
    body += "<h2>Import warnings</h2>";
    body += `<ul>${report.warnings.map((warning) => `<li>${escape_html(warning)}</li>`).join("")}</ul>`;
  }

  review.html = document_html(review.title, body);
}
