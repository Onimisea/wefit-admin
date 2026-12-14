# WeFit web workspace

Home (`apps/home`) is the public WeFit marketing app. Admin (`apps/admin`) is the WeFit dashboard app. Both use Next.js and the shared `@workspace/ui` package. Run Admin locally with `npm run dev --workspace admin` on port 3001.

## Shared libraries

The root workspace supplies `react-icons`, `lucide-react`, `gsap`, and
`framer-motion`. Install from the repository root and import them directly in any
workspace app. Use the collection path for React Icons, such as `react-icons/hi2`.

For forms, use the shared shadcn fields from `@workspace/ui/components/field`
with React Hook Form and the Zod resolver. The workspace root supplies `zod`,
`react-hook-form`, and `@hookform/resolvers`.

Mount one `ToastNotifications` from `@workspace/ui/components/toast-notifications`
in the app's root layout. Import `toast` from `react-toastify` for API feedback.
Use inline field errors for input validation.

## Calling the backend

Use `@workspace/api/server` in every App Router app. Keep typed operations in the app’s `lib/server/api.ts` and call them directly from Server Components, Server Actions, and same-origin Route Handlers. Browser code calls named `/api/…` operations with relative URLs. Keep session checks and CSRF protection at cookie-authenticated write boundaries and enforce resource authorization in the backend.

Set `BACKEND_BASE_URL` to an origin with no path in `apps/home/.env.local` for `next dev`. For a local Worker preview, build from `apps/home` with `WEFIT_PREVIEW_BACKEND_BASE_URL=http://127.0.0.1:8000 npx vite build --mode preview`, then run `npx vite preview --mode preview`. Loopback HTTP is supported for local tests. Deployment configuration binds `https://staging-api.wefitwow.com` to staging and `https://api.wefitwow.com` to production as `BACKEND_BASE_URL`. Store any future service credentials as runtime secrets.

For any future static export, host browser-facing write routes in the platform gateway or use a public API with explicit allowed origins. The current Home app runs on a Worker and supports Route Handlers.

### Admin signin

Staff sign in with their email, password and authenticator code. A new super admin sets up the authenticator at the first sign-in and is shown backup codes once. An invited person first replaces the temporary password from their invitation email.

The Admin Worker keeps the API session token in an HttpOnly, Secure, SameSite=Strict cookie and sends it to the API as a bearer token; the browser's scripts never see it. It checks `GET /v1/me` on every protected request. Live updates use a single-use ticket from `POST /v1/realtime/subscription`, and the browser opens the WebSocket on the `BACKEND_BASE_URL` host, so that host must be reachable from the browser.

To run it against the local API, set `BACKEND_BASE_URL=http://127.0.0.1:8010` in `apps/admin/.env.local`, start the API (`make up` and `make migrate` in `api/`) and create a super admin:

```sh
docker compose run --rm --build manage superadmin create --email you@example.com --operator "Your name"
```

## Cloudflare deployment

Each Worker connects to `Onimisea/wefit-admin` with Cloudflare Workers Builds.

| Production branch setting | Worker | Custom domain | Deploy command |
| --- | --- | --- | --- |
| `staging` | `wefit-home-staging` | `staging.wefitwow.com` | `npm run deploy:staging --workspace home` |
| `main` | `wefit-home-production` | `wefitwow.com` | `npm run deploy:production --workspace home` |
| `staging` | `wefit-admin-staging` | `staging-admin.wefitwow.com` | `npm run deploy:staging --workspace admin` |
| `main` | `wefit-admin-production` | `admin.wefitwow.com` | `npm run deploy:production --workspace admin` |

Set each Worker’s build root to `/`, set `NODE_VERSION=24.22.1`, and disable preview builds. Workers Builds installs dependencies using the repository’s npm lockfile and `packageManager` setting. Use the same build command for all Workers:

```sh
npm run lint && npm run typecheck
```

Each deploy command builds its app with vinext and deploys the configured Worker and domain. Use Worker-level Cloudflare Access for Home staging and both Admin environments. Home production serves the public site. Version and `workers.dev` URLs are disabled in both environments. Store future runtime secrets in the corresponding Worker’s settings.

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

### Overview API

The Overview reads `GET /v1/overview?waitlist_period=…&users_period=…` with the staff session. The reply's shape is in `apps/admin/lib/overview-contract.ts` and described in the backend's sign-in plan. The page keeps `members_period` in its own address for the users chart. The toolbar's name and the profile page come from `GET /v1/me`.
