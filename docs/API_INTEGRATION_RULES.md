# API_INTEGRATION_RULES.md

## Purpose

Use this document for API development and third party integrations, especially Shopify and Airtable.

Integration code should be reliable, easy to trace, and safe to retry.

Follow AGENTS.md and ENGINEERING_PHILOSOPHY.md first.

---

## Integration Philosophy

API integration code should be:

- Clear
- Defensive
- Easy to debug
- Safe with customer data
- Explicit about assumptions
- Careful with rate limits
- Careful with retries

Do not make integration logic clever.

Make it traceable.

---

## Naming

Use clear names for external IDs and payloads.

Prefer:

- shopify_order_id
- shopify_product_id
- shopify_variant_id
- airtable_record_id
- airtable_base_id
- request_payload
- response_data
- webhook_payload

Avoid vague names when dealing with multiple systems.

Never use id alone if there are multiple ID sources involved.

---

## Payload Handling

When building payloads:

- Keep the payload structure easy to read
- Use named variables for important values
- Avoid deeply nested inline objects when it hurts readability
- Validate required fields before sending
- Do not send undefined or unexpected values

Prefer explicit payload construction.

---

## External API Calls

Every external API call should consider:

- Authentication
- Required headers
- Required fields
- Rate limits
- Network errors
- API errors
- Empty or unexpected responses

Use try and catch or the language equivalent.

Log useful context without exposing secrets.

---

## API Call Efficiency

When working with API calls, always review whether the required data can be retrieved by modifying an existing request instead of creating a new one.

For GraphQL:

- Prefer adding needed fields to an existing query when it makes sense
- Avoid creating separate queries when the same parent object can return the required data
- Request only the fields that are actually needed
- Keep queries readable and maintainable
- Avoid deeply nested or overly heavy queries
- Respect API rate limits and cost limits

For REST APIs:

- Check whether existing endpoints already return the needed data
- Use query parameters, includes, filters, or expansion options when supported
- Avoid duplicate calls for the same resource
- Batch requests when the API supports it and it remains easy to understand

The goal is to get the required data in as few API calls as practical.

Do not reduce API calls in a way that compromises:

- Security
- Performance
- Reliability
- Readability
- Maintainability
- API rate limits
- API response size

Fewer API calls is good, but clean and safe implementation is more important.

---

## Error Handling

Integration errors should help identify:

- Which system failed
- Which operation failed
- Which record or object was involved
- Whether it can be retried

Avoid generic messages like API failed.

Prefer:

Shopify product update failed for product_id 123456

Airtable record update failed for record_id rec123

---

## Retries

Use retries carefully.

Retries are useful for:

- Network timeouts
- Temporary service issues
- Rate limit responses when retry timing is available

Do not blindly retry:

- Validation errors
- Permission errors
- Missing required fields
- Invalid payloads

Retries should not create duplicate records or duplicate actions.

---

## Idempotency

When possible, make integration actions idempotent.

This means repeated runs should not create duplicate bad data.

Use stable identifiers such as:

- External IDs
- Handles
- Source record IDs
- Webhook event IDs
- Sync status fields

Check whether a record already exists before creating a duplicate.

---

## Rate Limits

Respect API rate limits.

For Shopify and Airtable:

- Avoid unnecessary repeated calls
- Batch requests when supported and practical
- Cache or reuse data inside the same run when safe
- Handle rate limit responses clearly

Do not add complicated rate limit systems unless needed.

Start simple and readable.

---

## Webhooks

For webhooks:

- Verify signatures when supported
- Return quickly when possible
- Avoid long blocking work inside the webhook request
- Store or queue work if processing is heavy
- Make webhook processing safe to retry
- Avoid duplicate processing

Log enough context to debug webhook issues.

---

## Shopify Integration Rules

When working with Shopify APIs:

- Use the correct API version for the project
- Prefer stable Admin API patterns already used in the project
- Be careful with product, variant, cart, order, and customer data
- Do not break existing app or theme behavior
- Check whether native Shopify features already solve the task

For product and variant work:

- Keep product_id and variant_id clearly named
- Do not assume handles are permanent unless the workflow allows it
- Be careful when updating price, inventory, or options

For orders:

- Avoid modifying order data without clear requirements
- Keep auditability in mind

---

## Airtable Integration Rules

When working with Airtable:

- Use clear field names matching the base
- Validate required field values before sending
- Avoid hardcoding base IDs, table IDs, or tokens unless the project already does this
- Prefer environment variables for credentials
- Be careful with linked records and select field values

For Airtable automations:

- Keep scripts straightforward
- Avoid too many helpers
- Use clear input variable names
- Use snake_case for new input variable names
- Build payloads explicitly

---

## Data Mapping

When mapping data between systems:

- Keep mappings easy to inspect
- Use clear source and destination names
- Avoid hidden transformations
- Document assumptions in comments when helpful

Example mapping names:

- shopify_order_to_airtable_fields
- airtable_record_to_shopify_payload

Do not bury important mapping rules inside clever loops.

---

## Logging

Log useful milestones:

- Sync started
- Records found
- Record created
- Record updated
- API call failed
- Sync completed

Do not log:

- Access tokens
- API keys
- Passwords
- Full payment details
- Sensitive customer data unless required and safe

---

## Final Checklist

Before finishing integration work, check:

- Required fields are validated
- External IDs are clearly named
- Errors are useful
- Secrets are protected
- Rate limits were considered
- Duplicate processing was considered
- Logs are helpful
- Payloads are readable
- The code follows existing project style
