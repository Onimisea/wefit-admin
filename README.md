# WeFit web workspace

Home (`apps/home`) is the public WeFit marketing app. It uses Next.js and the shared `@workspace/ui` package.

## Shared libraries

The root workspace supplies `react-icons`, `lucide-react`, `zustand`, `gsap`, and
`framer-motion`. Install from the repository root and import them directly in any
workspace app. Use the collection path for React Icons, such as `react-icons/hi2`.

## Cloudflare deployment

Each Worker connects to `Onimisea/wefit-admin` with Cloudflare Workers Builds.

| Production branch setting | Worker | Custom domain | Deploy command |
| --- | --- | --- | --- |
| `staging` | `wefit-home-staging` | `staging.wefitwow.com` | `npm run deploy:staging --workspace home` |
| `main` | `wefit-home-production` | `wefitwow.com` | `npm run deploy:production --workspace home` |

Set both Workers’ build root to `/`, set `NODE_VERSION=24.22.1`, and disable preview builds. Workers Builds installs dependencies using the repository’s npm lockfile and `packageManager` setting. Use the same build command for both Workers:

```sh
npm run lint && npm run typecheck
```

Each deploy command builds Home with vinext and deploys the configured Worker and domain. Use Worker-level Cloudflare Access for staging. The production custom domain serves the public site. Version and `workers.dev` URLs are disabled in both environments. Store future runtime secrets in the corresponding Worker’s settings.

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
