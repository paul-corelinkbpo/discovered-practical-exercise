# FIGMA_TO_SHOPIFY_THEME.md

## Purpose

Use this document when converting Figma designs into Shopify theme sections, snippets, templates, and styles.

The Figma design is the source of truth.

The Shopify implementation should match the design while staying merchant friendly, responsive, and maintainable.

Follow AGENTS.md, ENGINEERING_PHILOSOPHY.md, SHOPIFY_RULES.md, JS_STANDARDS.md, and CSS_GUIDELINES.md when relevant.

---

## Main Rule

Figma is the source of truth.

Follow Figma for:

- Layout
- Spacing
- Typography
- Colors
- Image treatment
- Responsive behavior
- Hover states
- Interactions
- Animations
- Component hierarchy
- Content structure

Do not redesign the component unless explicitly instructed.

Do not improve the design based on personal preference.

If something is unclear, ask or make the smallest reasonable assumption and state it clearly.

---

## Before Building

Before implementing:

- Review the desktop design
- Review the mobile design
- Check component variants
- Check repeated patterns
- Check spacing rhythm
- Check typography styles
- Check hover or interaction notes
- Check whether content should be merchant editable

Do not jump straight into code without understanding the design structure.

---

## Theme Editor Settings

Before hardcoding a design value, check whether it should be editable.

Make values editable when merchants will reasonably need control.

Common editable settings:

- Heading
- Subheading
- Body text
- Images
- Videos
- Button label
- Button link
- Background color
- Text color
- Section spacing
- Alignment
- Collection
- Product
- Icon
- Visibility toggle

Use existing settings first when available.

Create new section or block settings only when needed.

Avoid creating too many settings that overwhelm merchants.

---

## Sections and Blocks

Use sections for major page areas.

Use blocks for repeatable content.

Good block candidates:

- Cards
- Slides
- Icons with text
- FAQ items
- Testimonials
- Feature rows
- Tab items
- Accordion items

Avoid hardcoding repeated content if blocks are appropriate.

Keep sections reusable when possible.

---

## Responsive Implementation

Mobile support is mandatory.

Use mobile first CSS when possible.

Default breakpoints:

- Mobile Small: max-width 479px
- Mobile: min-width 480px
- Tablet: min-width 768px
- Desktop: min-width 1024px
- Large Desktop: min-width 1440px

Match Figma responsive behavior.

Do not treat mobile as an afterthought.

Avoid overflow, layout shifting, and unreadable typography.

---

## Spacing

Do not hardcode random spacing.

Use:

- Existing spacing tokens
- CSS variables
- Theme spacing settings
- Reusable spacing classes
- Relative units when appropriate

Avoid arbitrary values unless they are directly required by the design and no token exists.

If a new spacing value is needed often, consider adding a reusable token or setting.

---

## Typography

Follow Figma typography carefully.

Check:

- Font family
- Font size
- Font weight
- Line height
- Letter spacing
- Text transform
- Responsive text changes

Use existing theme typography variables and classes when possible.

Do not hardcode typography if the theme already has a system.

---

## Images and Media

Use Shopify image helpers properly.

Images should:

- Be responsive
- Use appropriate widths
- Lazy load when below the fold
- Preserve aspect ratio
- Have alt text support

Do not use oversized images when smaller responsive images are enough.

---

## JavaScript for Figma Interactions

Use JavaScript only when needed.

Prefer CSS first for simple interactions.

For dynamic components, prefer Custom Elements when practical.

Examples:

- Sliders
- Accordions
- Tabs
- Drawers
- Modals
- Product galleries
- Variant dependent UI

Keep JavaScript simple and compatible with Theme Editor dynamic rendering.

---

## Accessibility

Figma visuals must still become accessible HTML.

Ensure:

- Proper heading order
- Buttons are buttons
- Links are links
- Images have alt text support
- Interactive elements are keyboard accessible
- Focus states are visible
- Text contrast is acceptable

Do not copy visual design in a way that breaks usability.

---

## Matching the Design

Before marking the work complete:

- Compare desktop against Figma
- Compare mobile against Figma
- Check spacing
- Check typography
- Check image cropping
- Check colors
- Check hover states
- Check interactions
- Check empty states
- Check Theme Editor settings

Pixel accuracy matters, but do not create fragile code just to force tiny visual differences.

Balance design accuracy with maintainability.

---

## When Design and Theme Conflict

If the Figma design conflicts with the existing theme system:

- Prefer the design for visual requirements
- Prefer the theme system for implementation patterns
- Reuse existing variables and utilities where possible
- Avoid introducing a conflicting architecture

If the conflict is significant, raise it clearly.

---

## Final Checklist

Before finishing Figma to Shopify work, check:

- Figma was followed closely
- Mobile and desktop were tested
- Merchant editable content is configurable
- Settings are not duplicated
- Section works in Theme Editor
- Blocks work correctly
- Spacing is not random
- JavaScript reinitializes safely if used
- Accessibility basics are covered
- Code follows existing theme patterns
