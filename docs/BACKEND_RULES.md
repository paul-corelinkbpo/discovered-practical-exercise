# BACKEND_RULES.md

## Purpose

Use this document for backend projects using NodeJS, PHP, or similar server side stacks.

Backend code should be simple, reliable, secure, and easy to debug.

Follow AGENTS.md and ENGINEERING_PHILOSOPHY.md first.

---

## Backend Philosophy

Backend systems should:

- Be predictable
- Be easy to trace
- Validate input clearly
- Handle errors safely
- Avoid unnecessary abstractions
- Keep business logic readable
- Protect customer data

Do not build a complex framework inside the project unless the project already uses one.

---

## Project Structure

Follow the existing project structure first.

Prefer clear folders such as:

- routes
- controllers
- services
- models
- jobs
- config
- helpers

Do not create new layers unless they clearly improve readability.

Avoid splitting logic across too many files when the flow becomes harder to follow.

---

## Naming

Use snake_case for new project owned variables and internal names.

Use another naming style only when the language, framework, existing codebase, API, or third party package requires it.

Use clear names such as:

- customer_id
- order_id
- request_body
- shop_domain
- access_token
- webhook_payload

Avoid vague names unless the meaning is obvious nearby.

---

## Request Handling

For request handlers:

- Validate required fields early
- Return clear errors
- Keep the main flow readable
- Avoid deeply nested logic
- Avoid doing too much unrelated work in one handler

A good route handler should make the request flow easy to follow.

---

## Validation

Validate inputs before using them.

Check:

- Required fields
- Expected data types
- Allowed values
- IDs and handles
- Email formats when needed
- Webhook signatures when applicable

Do not trust client input.

---

## Services

Use service files when they make the code easier to understand.

A service should have one clear area of responsibility, such as:

- Shopify product sync
- Airtable record update
- Order processing
- Email sending

Do not create a service just to move code somewhere else.

---

## Database Rules

When working with a database:

- Keep queries readable
- Avoid unnecessary complex joins
- Use transactions when multiple related writes must succeed together
- Validate data before saving
- Avoid storing duplicate data unless there is a clear reason
- Be careful with migrations

Do not change schema casually.

---

## Error Handling

Backend errors should be useful for developers and safe for users.

Prefer:

- Clear internal logs
- Friendly external messages
- Proper status codes
- Safe fallbacks when appropriate

Avoid:

- Returning raw stack traces to users
- Swallowing errors silently
- Logging access tokens, passwords, secrets, or full personal data

---

## API Responses

Keep API responses predictable.

Prefer consistent response shapes.

Example:

```json
{
  "success": true,
  "message": "Record updated successfully",
  "record_id": "rec123"
}
```

For errors:

```json
{
  "success": false,
  "message": "Missing required field: customer_email"
}
```

Avoid changing response formats without a good reason.

---

## Security

Always protect:

- Access tokens
- API keys
- Passwords
- Customer data
- Webhook secrets
- Payment related data

Use environment variables for secrets.

Never hardcode secrets in code.

Never log secrets.

---

## NodeJS Rules

For NodeJS:

- Prefer async and await for asynchronous code
- Use try and catch around external calls
- Keep promise chains simple
- Avoid deeply nested callbacks
- Follow the existing module system
- Do not introduce TypeScript unless the project already uses it or the task asks for it

Use packages when they clearly simplify the work.

---

## PHP Rules

For PHP:

- Follow the existing framework or project style
- Keep functions and classes focused
- Validate request data before use
- Avoid mixing HTML output with complex business logic when possible
- Use prepared statements or framework query builders for database access
- Do not introduce new framework patterns unless the project already uses them

Keep PHP code straightforward and readable.

---

## Background Jobs and Scheduled Work

For background jobs:

- Make jobs safe to retry where possible
- Log useful progress
- Avoid duplicate processing
- Store enough state to debug issues
- Keep job steps clear and linear

For scheduled tasks:

- Make timing assumptions explicit
- Avoid running destructive tasks without safeguards
- Log start, result, and failures

---

## Final Checklist

Before finishing backend work, check:

- Inputs are validated
- Errors are handled clearly
- Logs are useful and safe
- Secrets are protected
- Code follows existing structure
- Code is readable
- No unnecessary abstraction was added
- User impact was considered
