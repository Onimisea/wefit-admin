<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Visual design

- Always style new and updated Admin pages and UI components according to the [WeFit style guide](../docs/style-guide.md) and the Admin app’s established visual patterns. Read the relevant sections of the guide and inspect comparable Admin screens and shared components before making UI changes.
- Apply the guide to every surface and state, including components added from the shadcn/ui registry. Reuse WeFit’s shared tokens, component variants, and layout patterns for the dark palette, typography, spacing, shape, elevation, and interaction feedback. Use the guide to resolve inconsistencies in existing styles.
- Verify that new and changed UI fits the surrounding Admin screens at supported viewport sizes and follows the guide for keyboard focus and relevant interaction, loading, empty, and error states.

## UI components

- Never create a custom UI component from scratch. Always search the official shadcn/ui registry and documentation for a suitable component before implementing UI. Reuse shadcn/ui components and compose them for feature-specific needs.
- Never use raw HTML tags or elements, including `<a>` and `<img>`. Always search the official Next.js documentation for the appropriate component and use it, for example `Link` for navigation and `Image` for images.

## Brand typography

- Use only the bundled WeFit brand fonts across the Admin app. Use Fraunces 700 through `font-heading` for display headings and key figures. Use Andika 400 or 700 through `font-sans` for interface text, including body copy, navigation, labels, form fields, and buttons. Follow the roles in the [WeFit typography guide](../docs/style-guide.md#8-typography).
- Apply these fonts to every surface, including sign-in, tables, charts, drawers, dialogs, notifications, and error pages. Never introduce another font family, hard-code a font stack locally, or override the shared font tokens.

## Buttons

- Use the [shared Button and LinkButton](packages/ui/src/components/button.tsx) and select the established variant and size that match the action's role. Use the [shared pill controls](packages/ui/src/components/pill-form-controls.tsx) for pill actions. Use `PillFormSubmit` for form submissions such as Find and `PillPrimaryAction` for actions such as Mark as joined that open a confirmation.
- Use the same styling for equivalent actions across pages, forms, drawers, and dialogs. Preserve the shared typography, shape, colors, spacing, and hover, focus, pressed, disabled, and loading states. Use local classes for placement and responsive layout only.

## Dashboard layout

- Render every signed-in dashboard page in the [shared Overview shell](apps/admin/components/overview/overview-shell.tsx). Reuse its sidebar, header, account controls, spacing, and glows without per-page positioning or styling overrides. Supply page-specific content, title, subtitle, and active navigation as props.

## Responsive design

- Make every page and component mobile responsive across all breakpoints defined in the app’s `globals.css`. Verify the layout at each breakpoint and at nearby widths.

## Code and project structure

- Prefer the simplest implementation that meets the requirement. Never over-engineer a problem that has a simpler solution.
- Never write standard CSS. Use Tailwind CSS utility classes for all styling, including arbitrary values and variants when needed. Do not add handcrafted CSS rules or inline styles. Keep class lists focused and remove redundant styles.
- Write clean, readable, reusable code. Organize the project into independent domains, features, or use cases, with related code kept together.
- Keep components independent. Each component owns its styles and behavior and composes with other components through explicit interfaces.

## Test-driven development and coverage

- Always use test-driven development. Write a failing test for the expected behavior first, implement the smallest change that makes it pass, then refactor with the tests passing.
- Enforce 100% line and branch coverage through automated coverage checks. Test expected behavior and edge cases. Add targeted tests for implementation gaps, logic gaps, integration gaps, security boundaries, and performance bottlenecks.

## Animation

- Always use GSAP or Framer Motion for animation. Choose Framer Motion for straightforward component transitions and GSAP for more complex, coordinated timelines.
- Keep animations fast, smooth, and responsive. Verify performance on representative devices and tune timing and rendering cost so motion gives prompt feedback without slowing the interface.
