# CSS_GUIDELINES.md

## Purpose

Use this document for CSS, layout, responsiveness, spacing, typography, animation, and visual polish.

CSS should be simple, predictable, responsive, and easy to maintain.

Follow AGENTS.md and ENGINEERING_PHILOSOPHY.md first.

---

## CSS Philosophy

CSS should be:

- Readable
- Predictable
- Reusable
- Responsive
- Easy to debug
- Consistent with the existing project

Avoid overly clever styling systems.

Avoid fighting the cascade with force.

---

## Existing Styles First

Before adding CSS:

- Check existing utilities
- Check existing variables
- Check existing spacing systems
- Check existing component patterns
- Follow existing naming conventions

Do not introduce a second styling system unless required.

---

## Responsiveness

Use mobile first styling whenever possible.

Default breakpoints:

- Mobile Small: max-width 479px
- Mobile: min-width 480px
- Tablet: min-width 768px
- Desktop: min-width 1024px
- Large Desktop: min-width 1440px

Avoid excessive custom breakpoints.

Create custom breakpoints only when the design or layout truly requires it.

---

## Layout

Layouts should:

- Scale gracefully
- Avoid overflow
- Preserve hierarchy
- Maintain readability
- Work across common device widths

Prefer:

- Flexible layouts
- CSS Grid when layout is grid based
- Flexbox when content flows in one direction
- Container based thinking

Avoid fixed widths unless there is a clear reason.

---

## Spacing

Do not hardcode random spacing.

Avoid:

- Random pixel values
- One off spacing hacks
- Inconsistent margins
- Magic numbers

Prefer:

- Existing spacing tokens
- CSS variables
- Design tokens
- Shared spacing systems
- Relative units when appropriate

Bad:

margin-top: 37px

Better:

margin-top: var(--spacing_lg)

Follow the project variable naming style.

---

## Spacing Rhythm

Use a consistent spacing rhythm.

Common systems:

- 4px scale
- 8px scale
- Token based spacing

Spacing should feel intentional across the project.

Do not use arbitrary values just to make one screenshot line up unless the design truly requires it.

---

## Typography

Typography should follow the design and existing theme system.

Prefer:

- Existing font variables
- Existing text styles
- Responsive type scales
- Clear line heights

Avoid:

- Random font sizes
- Hardcoded font families
- Inconsistent line heights
- One off typography hacks

---

## Selectors

Keep selectors predictable.

Prefer:

- Component scoped selectors
- Stable class names
- Data attributes when needed
- Low specificity

Avoid:

- Deep nesting
- Excessive specificity
- DOM dependent selectors
- nth-child selectors for structural assumptions

Use clear names and follow existing project style.

---

## Important Overrides

Avoid important overrides.

Use important only when absolutely necessary, such as overriding unavoidable third party styles.

If important seems necessary often, the CSS structure probably needs adjustment.

---

## Animations

Keep animations smooth and useful.

Prefer animating:

- transform
- opacity

Avoid animating:

- width
- height
- top
- left

Animations should support the user experience, not distract from it.

Respect reduced motion preferences when appropriate.

---

## Accessibility

CSS must preserve accessibility.

Ensure:

- Visible focus states
- Proper contrast
- Readable typography
- Accessible hover and active states
- Touch targets are usable on mobile

Do not remove outlines unless replacing them with an accessible focus style.

---

## Performance

Keep CSS lightweight.

Avoid:

- Massive unused styles
- Duplicate declarations
- Heavy animations
- Overly complex selectors

Prefer:

- Shared utilities
- Reusable patterns
- Minimal overrides
- Simple selectors

---

## Final Checklist

Before finishing CSS work, check:

- Styles follow existing patterns
- Spacing is not random
- Layout works on mobile and desktop
- Selectors are not fragile
- Specificity is reasonable
- Focus states are preserved
- The CSS is easy to read
