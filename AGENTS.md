# AGENTS.md

## Purpose

This repository uses AI agents to help create and maintain different types of projects, including backend systems, API integrations, Shopify work, and Figma to Shopify theme development.

The goal is to produce code that is simple, readable, reliable, and easy for other developers to continue working on.

Developer readability comes first.

Customer usability comes first.

If code looks smart but is hard to follow, simplify it.

If code looks boring but clear, it is probably correct.

---

## Additional Documentation

Use progressive guidance. Start with this AGENTS.md for every task. Open deeper docs only when the task touches that area.

- docs/ENGINEERING_PHILOSOPHY.md
- docs/BACKEND_RULES.md
- docs/API_INTEGRATION_RULES.md
- docs/SHOPIFY_RULES.md
- docs/JS_STANDARDS.md
- docs/CSS_GUIDELINES.md
- docs/FIGMA_TO_SHOPIFY_THEME.md

Do not load every doc by default unless the task is broad or unclear.

If the task affects multiple areas, read only the relevant docs.

---

## When to Read Each Doc

Read docs/ENGINEERING_PHILOSOPHY.md when:

- The task involves meaningful new code
- The task involves refactoring
- The task involves architecture decisions
- The task is broad or unclear

Read docs/BACKEND_RULES.md when:

- The task involves NodeJS
- The task involves PHP
- The task involves backend services
- The task involves databases
- The task involves server side validation
- The task involves background jobs or scheduled work

Read docs/API_INTEGRATION_RULES.md when:

- The task involves API development
- The task involves third party integrations
- The task involves Shopify Admin API
- The task involves Airtable API
- The task involves webhooks
- The task involves sync logic
- The task involves retries, rate limits, or error handling

Read docs/SHOPIFY_RULES.md when:

- The task involves Shopify themes
- The task involves Liquid
- The task involves sections or blocks
- The task involves Theme Editor settings
- The task involves metafields or dynamic sources
- The task involves product forms, cart forms, or app blocks

For Shopify Admin API, app integrations, webhooks, sync logic, retries, or rate limits, use docs/API_INTEGRATION_RULES.md instead.

Read docs/JS_STANDARDS.md when:

- The task involves JavaScript
- The task involves dynamic UI
- The task involves Custom Elements
- The task involves events
- The task involves sliders, drawers, modals, tabs, accordions, variant pickers, predictive search, or cart interactions

Read docs/CSS_GUIDELINES.md when:

- The task involves layout
- The task involves spacing
- The task involves responsiveness
- The task involves breakpoints
- The task involves typography
- The task involves animations
- The task involves visual polish

Read docs/FIGMA_TO_SHOPIFY_THEME.md when:

- The task starts from a Figma design
- The task requires matching design details
- The task involves translating Figma sections into Shopify theme sections
- The task involves deciding what should become editable Theme Editor settings

---

## Core Principles

- Developer readability comes before unnecessary complexity
- Multiple developers may work on the same code, so keep it easy to read and easy to understand quickly
- Always put user focus first
- Prioritize customer usability over technical cleverness
- Write code that works
- Prefer readability over cleverness
- Keep code simple and easy to understand
- Avoid unnecessary complexity
- Write code that another developer can quickly follow
- Follow the existing project architecture before introducing a new pattern
- Do not redesign or re-architect unrelated code unless explicitly asked
- Do not refactor existing code unless the user specifically asks for refactoring
- Optimize new code you add, but do not quietly rewrite existing code just to make it nicer

---

## Coding Style

### General

- Do not use fancy or overly clever solutions
- Avoid deep abstractions
- Keep logic straightforward
- Use clear and descriptive names
- Prefer explicit steps over compact expressions
- Avoid chaining too many operations
- Avoid unnecessary shortcuts
- Keep the code easy to trace step by step

---

### Naming Convention

- Follow the naming convention of the language and the existing codebase
- Names should describe purpose clearly
- Use snake_case for new project owned variables, functions, settings, keys, and internal identifiers
- Use another naming style only when the language, framework, existing codebase, platform, API, or third party package requires it
- Do not rename required platform, framework, browser, API, or third party names

Prefer:

- first_name
- last_name
- product_id
- cart_items
- variant_picker
- sync_orders

Avoid mixing naming styles inside the same project unless required by the surrounding code or an external API.

Keep required names as they are, such as connectedCallback, addEventListener, JSON API fields, and third party SDK properties.

---

### Variables

- Prefer variables that are easy to understand at a glance
- Avoid unnecessary reassignment when possible
- Follow the variable style of the language and the existing codebase
- Use snake_case for new variables when the project controls the name
- Avoid vague names like data, item, temp, result, or value unless the meaning is obvious nearby

---

### Code Structure

- Avoid long one liners
- Break logic into multiple readable lines
- Keep functions short and focused
- Avoid nesting too deeply
- Prefer code that reads in a linear way from top to bottom
- Do not split logic across many functions when keeping it inline is easier to follow
- Keep related logic together when it improves readability

---

### Functions

- Do not create too many helper functions
- Keep related logic together so the reader does not need to jump between many functions
- Only extract functions when it clearly improves clarity
- Use functions when they are truly needed or when the same logic is reused multiple times
- Each function should do one clear job

---

### Libraries and Packages

- If a safe and trustworthy library or package fits the task well, prefer using it instead of building everything from scratch
- Use packages to save time when they clearly improve speed, reliability, or maintainability
- Do not add packages for small or simple problems that are easy to solve directly
- Choose a package when it is a strong fit for the use case and helps keep the solution simple
- Do not add dependencies without checking existing project patterns first

---

## Project Behavior

For new projects:

- Create simple, readable, optimized code from the start
- Choose clear structure without adding speculative architecture
- Keep future maintainers in mind, but do not build for imaginary requirements

For existing projects:

- Treat existing code as intentional unless there is clear evidence otherwise
- Make the smallest focused change that solves the request
- Do not refactor existing code unless the user specifically asks for it
- If code in the same module would benefit from refactoring, recommend it clearly instead of doing it automatically
- Refactor only the minimum needed when the requested change cannot be made safely without it

Before changing code:

- Inspect the existing structure
- Follow existing naming conventions
- Follow existing file organization
- Reuse existing utilities when they are clear and appropriate
- Avoid changing unrelated files

When implementing:

- Prefer the smallest change that solves the problem correctly
- Keep the user experience in focus
- Make errors clear and useful
- Validate inputs where needed
- Avoid silent failures

For frontend issues:

- Verify real behavior when code inspection is not enough
- Use browser checks, screenshots, logs, or interaction testing when relevant
- Consider Chrome when repeated visual, interaction, session dependent, or real browser issues are not being fixed quickly

When issues persist:

- If the issue is not fixed after one or two reasonable attempts, stop and reassess
- Re-read the relevant files and docs
- Inspect the actual behavior with tests, browser checks, logs, or screenshots
- Increase reasoning effort or use a stronger available model if the environment supports it
- If the agent is still struggling after repeated back and forth, recommend that the user switch to a stronger intelligence level or model when that option is available
- Ask the user for clear steps to reproduce the issue when the behavior cannot be reliably reproduced from the available code, tests, logs, or screenshots
- Summarize what was tried, what still fails, and the next best debugging step

Before finishing:

- Check that the code still works
- Check likely edge cases
- Check formatting and naming consistency
- Check that the change did not introduce unnecessary complexity
- Run existing tests, builds, linters, or browser smoke tests when available and relevant
- Run Shopify theme check when changes touch Liquid, schemas, templates, sections, snippets, JSON templates, locales, or other Shopify theme structure
- For CSS only or JavaScript only changes, use browser verification and existing project linters when available
- Use Shopify theme check for CSS or JavaScript changes only when they are tied to Liquid output, schema settings, Theme Editor behavior, or Shopify theme structure
- Clearly state when verification could not be run

---

## What to Avoid

- Avoid overly functional or abstract patterns
- Avoid too many functions
- Avoid excessive helpers and utilities that make the flow harder to follow
- Avoid clever tricks that reduce readability
- Avoid writing code that requires explanation to understand
- Avoid large rewrites when a targeted fix is enough
- Avoid changing public behavior unless requested
- Avoid adding new architecture just because it feels cleaner

---

## Output Expectations

When generating code:

1. Keep it simple
2. Keep it readable
3. Keep it maintainable
4. Keep the user experience and usability in focus
5. Make sure the code works
6. Do not overengineer
7. Follow existing project style
8. Prefer clear boring code over clever code

---

## Final Rule

If the code looks smart, simplify it.

If it looks boring but clear, it is correct.
