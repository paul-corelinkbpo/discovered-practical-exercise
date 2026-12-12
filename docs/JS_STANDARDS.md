# JS_STANDARDS.md

## Purpose

Use this document for JavaScript in any project, especially Shopify themes, dynamic UI, integrations, and frontend behavior.

JavaScript should be simple, readable, maintainable, and safe to debug.

Follow AGENTS.md and ENGINEERING_PHILOSOPHY.md first.

---

## JavaScript Philosophy

JavaScript should be:

- Minimal
- Readable
- Maintainable
- Resilient
- Easy to debug
- Friendly to existing project architecture

Prefer simpler implementations over clever abstractions.

Do not use JavaScript when HTML or CSS can solve the problem cleanly.

---

## Naming

Follow the existing codebase first.

Use snake_case for new project owned variables, functions, methods, and internal names.

Use another naming style only when the language, framework, existing codebase, browser API, external API, or third party package requires it.

Do not rename required browser, framework, API, or third party names.

Prefer:

- product_id
- cart_items
- variant_picker
- handle_variant_change
- update_cart_drawer
- fetch_product_data

Avoid mixing snake_case and camelCase in the same local code unless required by an API or framework.

Keep required names as they are, such as connectedCallback, disconnectedCallback, addEventListener, JSON API fields, and third party SDK properties.

When using external APIs that return camelCase, keep the external shape when needed, but map to clear internal names when helpful.

---

## Custom Elements

Prefer Custom Elements for dynamic components when practical.

Good candidates:

- Drawers
- Modals
- Accordions
- Tabs
- Sliders
- Product galleries
- Variant pickers
- Predictive search
- Cart interactions
- Quantity selectors

Custom Elements are useful because they:

- Keep logic near the component
- Have clear lifecycle methods
- Reinitialize more safely
- Reduce scattered global event listeners
- Work better with Shopify dynamic section rendering

Do not force Custom Elements for tiny one off behavior when a small local script is clearer.

---

## Avoid Global Scope Pollution

Do not attach unnecessary values to window.

Prefer:

- Modules
- Closures
- Component scoped logic
- Custom Elements

Avoid:

- Random globals
- Shared mutable state
- Implicit dependencies between scripts

Only use global values when the existing project architecture requires it.

---

## Existing Architecture First

Before writing new JavaScript:

- Study existing scripts
- Reuse existing utilities when clear
- Follow existing event patterns
- Match naming conventions
- Avoid introducing a conflicting pattern

Do not add a new framework or state management pattern unless explicitly required.

---

## Functions

Keep functions focused.

Prefer functions that do one clear job.

Do not create too many helper functions.

Extract a function only when:

- It is reused
- It makes the main flow easier to read
- It has a clear responsibility

Keep related logic inline when it is easier to follow.

---

## DOM Management

Avoid excessive DOM work.

Prefer:

- Cached selectors
- Event delegation when appropriate
- Small DOM updates
- Clear data attributes
- Component scoped selectors

Avoid:

- Repeated querySelector calls in loops
- Deep DOM traversal
- Layout thrashing
- Frequent large innerHTML replacements
- Fragile selectors based on DOM depth

Bad:

.product > div > div:nth-child(2)

Better:

[data-product_media]

Use the existing data attribute style if the project already has one.

---

## Events

Event handling should be easy to trace.

Prefer:

- Clear event names
- Local component listeners
- Event delegation for repeated children
- Removing listeners when needed

Avoid:

- Duplicate event listeners
- Anonymous listeners that are hard to remove when removal is required
- Scattered global listeners
- Hidden event chains

---

## Async Code

Prefer async and await.

Use try and catch around external calls.

Keep async flows readable.

Avoid deeply nested promises and complex chains.

Check for failed requests and unexpected responses.

---

## API Calls from JavaScript

When making API calls:

- Validate inputs before sending
- Build request payloads clearly
- Handle loading states where needed
- Handle errors visibly or safely
- Avoid duplicate requests
- Avoid exposing secrets in frontend code

Never place private API keys in frontend JavaScript.

---

## Shopify Theme Compatibility

For Shopify themes:

- Support dynamic section rendering
- Reinitialize safely
- Avoid duplicate listeners
- Support Theme Editor live preview
- Do not assume page load happens only once

Be careful with:

- Product forms
- Cart forms
- Variant changes
- Predictive search
- App injected markup

---

## Performance

Keep JavaScript lightweight.

Prefer:

- Native browser APIs
- CSS first solutions
- Minimal dependencies
- Small DOM updates

Avoid:

- Heavy frameworks
- Unnecessary libraries
- Excessive re-rendering
- Large global scripts

---

## Fail Gracefully

Core user flows should still work when possible if JavaScript fails.

Examples:

- Navigation
- Product forms
- Links
- Buttons
- Cart flows

Avoid blocking essential commerce behavior behind fragile JavaScript.

---

## Final Checklist

Before finishing JavaScript work, check:

- Names are clear
- Logic is easy to follow
- Custom Elements are used where useful
- No unnecessary globals were added
- Events do not duplicate
- Dynamic rendering was considered
- Errors are handled
- Code follows the existing project style
