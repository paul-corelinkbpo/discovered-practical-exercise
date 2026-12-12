# SHOPIFY_RULES.md

## Purpose

Use this document for regular Shopify theme development and Shopify specific implementation work involving Liquid, sections, blocks, Theme Editor settings, and storefront behavior.

Shopify work should be merchant friendly, maintainable, compatible with Theme Editor, and respectful of native Shopify behavior.

Follow AGENTS.md and ENGINEERING_PHILOSOPHY.md first.

For Shopify Admin API, app integrations, webhooks, sync logic, retries, or rate limits, use API_INTEGRATION_RULES.md instead.

---

## Shopify Philosophy

Shopify themes should be:

- Maintainable
- Reusable
- Configurable
- Merchant friendly
- Performance conscious
- Compatible with Online Store 2.0

Avoid building one off implementations whenever possible.

Prefer Shopify native features when they solve the task well.

---

## Local Theme Development

Before pushing theme changes manually, check whether Shopify theme dev is already running.

Check the local development server, especially port 9292.

If theme dev is already running, do not push the theme manually.

Save the files locally and let the running theme dev process detect, sync, and push the changes.

Only run a manual theme push when the project workflow requires it and theme dev is not already handling the sync.

---

## Theme Editor First

Before hardcoding anything, check whether it should be editable in Theme Editor.

Common editable values:

- Headings
- Text
- Images
- Buttons
- Links
- Colors
- Spacing
- Alignment
- Collections
- Products
- Backgrounds
- Visibility toggles

Do not hardcode merchant editable content unless explicitly instructed.

Make sure existing theme settings are respected and still work as specified.

Do not hardcode values that should come from theme, section, block, metafield, or dynamic source settings.

---

## Check Existing Settings First

Before creating new settings:

- Check whether equivalent settings already exist
- Reuse existing patterns
- Match existing labels and organization
- Maintain consistency with the current theme

If needed:

- Add section settings
- Add block settings
- Extend existing schemas

When new settings are needed, create them and use those settings in the implementation.

Avoid duplicate or redundant controls.

---

## Section Development

Sections should:

- Be reusable
- Support multiple templates when practical
- Avoid page specific assumptions
- Support dynamic content
- Support empty states gracefully
- Avoid unnecessary markup

Prefer configurable layouts over hardcoded structures.

During development, keep mobile and desktop behavior separate and intentional.

When changing mobile styles or behavior, make sure the desktop view is not affected.

When changing desktop styles or behavior, make sure the mobile view is not affected.

---

## Blocks

Use blocks when content is repeatable.

Examples:

- Feature cards
- Slides
- Testimonials
- Accordions
- Product cards
- Icons with text
- FAQ rows

Avoid hardcoding repeated markup when blocks are more appropriate.

---

## Schema Settings

Settings should:

- Be logically grouped
- Use clear labels
- Use proper input types
- Have sensible defaults
- Avoid overwhelming merchants

Prefer:

- range for spacing
- select for variants
- image_picker for images
- color for colors
- richtext for formatted content
- checkbox for simple toggles
- url for links

Use snake_case for setting IDs unless the theme uses another convention.

For range settings, make sure the min, max, and step values create at most 101 possible steps.

Avoid tiny step values across large ranges.

For example, do not use a 1px step for a large min and max range if it creates more than 101 steps.

Choose a larger step, smaller range, or different setting type so the schema stays valid.

---

## Liquid Standards

Keep Liquid simple.

Prefer:

- Small snippets
- Predictable structure
- Readable logic
- Clear variable names
- Simple conditions

Avoid:

- Massive sections
- Deeply nested conditions
- Complex inline calculations
- Business logic inside templates
- Repeated markup

Liquid should primarily handle rendering, simple conditions, and data output.

---

## Snippets

Use snippets when they clearly improve readability or avoid meaningful duplication.

Do not create snippets for every tiny piece of markup.

Keep related logic inline when it is easier to follow.

---

## Shopify Native Features

Prefer native Shopify functionality whenever possible:

- Metafields
- Metaobjects
- Dynamic sources
- App blocks
- Native forms
- Native localization
- Native image APIs
- Sections everywhere

Do not rebuild existing Shopify features without a clear reason.

---

## Product and Cart Safety

Be careful when modifying:

- Product forms
- Cart forms
- Variant pickers
- Quantity selectors
- Subscription widgets
- Buy buttons
- Checkout related flows

Do not break app compatibility.

Do not remove important Shopify form attributes.

---

## Theme Editor Compatibility

Shopify dynamically reloads sections inside Theme Editor.

Implementations must:

- Reinitialize safely
- Avoid duplicate event listeners
- Handle section lifecycle events properly
- Support block reordering
- Support live preview updates

Do not assume scripts only run once.

---

## Performance

Keep Shopify themes fast.

Prefer:

- Responsive images
- Lazy loading
- Minimal JavaScript
- CSS first interactions
- Clean DOM structure

Avoid:

- Oversized images
- Heavy libraries
- Excessive wrappers
- Unused code
- Duplicate assets

---

## Accessibility

Accessibility is required.

Implement:

- Semantic HTML
- Accessible forms
- Keyboard navigation
- Visible focus states
- Alt text support
- Proper heading hierarchy
- Proper button and link usage

Do not sacrifice accessibility for visual polish.

---

## Naming

Use clear names.

Use snake_case for new theme owned settings, snippets, sections, blocks, classes, and internal names.

Use another naming style only when the existing theme, Shopify platform, external API, or third party app requires it.

Examples:

- product_card
- featured_collection
- cart_drawer
- variant_picker
- image_with_text
- section_heading

Follow existing theme conventions if they differ.

---

## QA Checklist

Before completion:

- Compare against the requirement or design
- Test desktop and mobile
- Test Theme Editor
- Test section settings
- Test block settings
- Test empty states
- Test app compatibility where relevant
- Run Shopify theme check when changes touch Liquid, schemas, templates, sections, snippets, JSON templates, locales, or other Shopify theme structure
- For CSS only or JavaScript only changes, use browser verification and existing project linters when available
- Use Shopify theme check for CSS or JavaScript changes only when they are tied to Liquid output, schema settings, Theme Editor behavior, or Shopify theme structure
- Verify accessibility basics
- Confirm no unrelated regressions were introduced
