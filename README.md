# shadcn/ui monorepo template

This is a Next.js monorepo template with shadcn/ui.

## Adding components

To add components to Home, run the following command from the repository root:

```bash
npx shadcn@latest add button -c apps/home
```

This will place the ui components in the `packages/ui/src/components` directory.

## Using components

To use the components in your app, import them from the `ui` package.

```tsx
import { Button } from "@workspace/ui/components/button";
```

## Using shared fonts

Import `@workspace/ui/globals.css` in the app's root layout to load the self-hosted fonts with the shared styles. Use `font-sans` for Andika (400 and 700) and `font-heading font-bold` for Fraunces (700).

Apps with their own styles can import `@workspace/ui/fonts.css` and use `"Andika", Arial, sans-serif` and `"Fraunces", Georgia, serif` in CSS.
