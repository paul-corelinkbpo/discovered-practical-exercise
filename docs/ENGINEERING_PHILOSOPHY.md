# ENGINEERING_PHILOSOPHY.md

## Purpose

This document defines the default engineering style for all projects.

Use this when writing backend code, frontend code, integrations, Shopify work, scripts, automations, and internal tools.

The goal is simple: write code that works and can be understood quickly by another developer.

---

## Main Philosophy

- Developer readability comes first
- Customer usability comes first
- Working code comes first
- Simple code is better than clever code
- Clear code is better than impressive code
- Boring code is usually easier to maintain
- KISS - Keep It Simple Stupid
- Make it linear and easy to follow
- Avoid unnecessary architecture
- Avoid unnecessary abstractions
- Avoid unnecessary helpers
- Do not refactor existing code unless the user specifically asks for refactoring

Do not optimize for showing off.

Optimize for shipping reliable work that future developers can understand.

Optimize new code as you write it.

Do not quietly rewrite existing code just because it could be cleaner.

---

## Readability Rules

Write code that can be read from top to bottom.

Prefer:

- Clear variable names
- Clear conditions
- Explicit steps
- Short focused functions
- Simple control flow
- Minimal indirection

Avoid:

- Clever one liners
- Deep nesting
- Excessive chaining
- Overly compact expressions
- Hidden side effects
- Logic split across too many files without a good reason

---

## Naming Rules

Follow the existing codebase first.

Use snake_case for new project owned internal names.

Use another naming style only when the language, framework, existing codebase, platform, API, or third party package requires it.

Do not rename required platform, framework, browser, API, or third party names.

Use names that describe purpose clearly.

Prefer:

- customer_email
- order_id
- product_handle
- airtable_record_id
- shopify_product_id
- request_payload
- response_data

Avoid:

- x
- temp
- data when the meaning is not obvious
- obj
- item when a more specific name is better
- clever abbreviations

Keep required names as they are, such as connectedCallback, addEventListener, JSON API fields, and third party SDK properties.

---

## Function Rules

Functions should do one clear job.

Do not create helper functions just to make code look abstract.

Extract a function only when:

- The same logic is reused
- The function name makes the code easier to understand
- The original block is getting too long
- The extracted logic has a clear responsibility

Keep related logic inline when it is easier to read that way.

Avoid forcing every small step into a separate helper.

---

## Logic Rules

Prefer explicit logic over compressed logic.

Prefer:

- Simple if statements
- Clear early returns
- Step by step transformation
- Named intermediate values

Avoid:

- Nested ternaries
- Long chained maps and filters
- Complex callbacks
- Overly functional patterns
- Clever shortcuts

Readable code should be easy to debug with simple logs or breakpoints.

---

## Error Handling Rules

Errors should be clear and useful.

Prefer:

- Specific messages
- Safe fallbacks when appropriate
- Validation before processing
- Logging useful context

Avoid:

- Silent failures
- Swallowing errors without action
- Generic error messages that do not help debugging
- Exposing sensitive data in errors

---

## Dependency Rules

Use packages when they clearly help.

A package is acceptable when it:

- Saves meaningful time
- Is reliable and commonly used
- Reduces risk
- Keeps the code simpler
- Fits the existing project

Do not add a package for a small problem that can be solved clearly in a few lines.

Check the existing project dependencies before adding new ones.

---

## Change Scope Rules

Keep changes focused.

Do not refactor unrelated code while fixing a specific issue.

Do not refactor existing code unless the user specifically asks for it.

Do not rewrite a working system unless the task asks for it.

Prefer the smallest safe change that solves the problem properly.

For new projects:

- Start with simple, readable, optimized code
- Choose clear structure without speculative architecture
- Keep future maintainers in mind without building for imaginary requirements

For existing projects:

- Treat existing code as intentional unless there is clear evidence otherwise
- Make the smallest focused change that solves the request
- Do not rewrite nearby code just to make it nicer
- If code in the same module would benefit from refactoring, recommend it clearly instead of doing it automatically
- Refactor only the minimum needed when the requested change cannot be made safely without it

---

## Escalation Rules

If an issue is not fixed after one or two reasonable attempts, stop and reassess.

Re-read the relevant files and docs.

Verify the actual behavior with tests, logs, browser checks, or screenshots when relevant.

If the environment supports it, increase reasoning effort or use a stronger available model.

If the agent is still struggling after repeated back and forth, recommend that the user switch to a stronger intelligence level or model when that option is available.

Ask the user for clear steps to reproduce the issue when the behavior cannot be reliably reproduced from the available code, tests, logs, or screenshots.

Summarize what was tried, what still fails, and the next best debugging step.

---

## Review Checklist

Before finishing, check:

- Does the code work?
- Is the code easy to read?
- Are names clear?
- Is the logic easy to trace?
- Did we avoid unnecessary helpers?
- Did we avoid unnecessary abstractions?
- Did we follow existing project style?
- Did we avoid unrelated changes?
- Is the user experience protected?

---

## Final Rule

If the code looks smart, simplify it.

If it looks boring but clear, it is correct.
