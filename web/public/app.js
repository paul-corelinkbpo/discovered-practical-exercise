const upload_form = document.querySelector("#upload_form");
const run_button = upload_form.querySelector("button");
const run_status = document.querySelector("#run_status");
const results = document.querySelector("#results");
const summary = document.querySelector("#report_summary");
const drafts = document.querySelector("#drafts");
const office_review = document.querySelector("#office_review");

function report_card(title, content, button_text, opened, html) {
  const card = document.createElement("details");
  card.open = opened;

  const heading = document.createElement("summary");
  heading.textContent = title;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = button_text;

  const feedback = document.createElement("span");
  feedback.className = "copy_feedback";
  feedback.setAttribute("role", "status");

  const html_view = html
    ? new DOMParser().parseFromString(html, "text/html").querySelector(".report_body")
    : null;

  button.addEventListener("click", async () => {
    if (html_view && navigator.clipboard?.write && typeof ClipboardItem === "function") {
      try {
        await navigator.clipboard.write([new ClipboardItem({
          "text/html": new Blob([html_view.innerHTML], { type: "text/html" }),
          "text/plain": new Blob([content], { type: "text/plain" }),
        })]);
        feedback.textContent = "Copied table.";
        return;
      } catch {
        // Fall back to plain text when formatted clipboard access is unavailable.
      }
    }

    try {
      await navigator.clipboard.writeText(content);
      feedback.textContent = html_view ? "Copied as text." : "Copied.";
    } catch {
      feedback.textContent = "Select the report text to copy it.";
    }
  });

  const view = html_view ?? document.createElement("pre");
  if (!html_view) view.textContent = content;
  card.append(heading, button, feedback, view);
  return card;
}

upload_form.addEventListener("submit", async (event) => {
  event.preventDefault();
  run_button.disabled = true;
  results.hidden = true;
  run_status.textContent = "Processing CSV…";

  try {
    const upload_response = await fetch("/jobs", { method: "POST", body: new FormData(upload_form) });
    if (upload_response.status === 401) {
      window.location.replace("/login");
      return;
    }

    let job = await upload_response.json();
    if (!upload_response.ok) throw new Error(job.error);

    while (job.state === "running") {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const progress_response = await fetch(`/jobs/${job.id}`);
      if (progress_response.status === 401) {
        window.location.replace("/login");
        return;
      }
      job = await progress_response.json();
      if (!progress_response.ok) throw new Error(job.error);
    }

    if (job.state !== "completed") throw new Error(job.error);

    const report = job.report;
    const { rows, stuck, unassigned, unassigned_stuck } = report.counts;
    summary.textContent = `${report.review_date} · ${rows} rows · ${stuck} stuck · ${unassigned} unassigned (${unassigned_stuck} stuck)`;

    drafts.replaceChildren();
    for (const draft of report.drafts) {
      const title = `${draft.manager} · ${draft.stuck_count} stuck`;
      const content = `Subject: ${draft.subject}\n\n${draft.body}`;
      drafts.append(report_card(title, content, "Copy draft", false, draft.html));
    }
    if (!report.drafts.length) {
      const message = document.createElement("p");
      message.textContent = "There are no hiring manager drafts for this export.";
      drafts.append(message);
    }

    office_review.replaceChildren(report_card(
      "Review list and import warnings", report.office_review.text, "Copy review list", true, report.office_review.html,
    ));
    run_status.textContent = "Reports ready.";
    results.hidden = false;
  } catch (error) {
    run_status.textContent = `Report failed. ${error.message || "Try uploading the file again."}`;
  } finally {
    run_button.disabled = false;
  }
});
