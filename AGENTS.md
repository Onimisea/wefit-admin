<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## UI components

- Never create a custom UI component from scratch. Always search the official shadcn/ui registry and documentation for a suitable component before implementing UI. Reuse shadcn/ui components and compose them for feature-specific needs.
- Never use raw HTML tags or elements, including `<a>` and `<img>`. Always search the official Next.js documentation for the appropriate component and use it, for example `Link` for navigation and `Image` for images.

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
