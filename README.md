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

The Admin Worker uses the server-only `WEFIT_DASHBOARD_KEY` secret for web
signin. Core must accept `client: "web"` on the signin start and completion
routes, return an opaque web session at completion, and expose
`GET /v1/auth/web-session` with `Authorization: WebSession <handle>` and the
dashboard key. This check returns `{"staff": true}` for a current staff session,
`{"staff": false}` or `403` for restricted access, and `401` for an invalid
session. Admin checks staff access before setting its session cookie and on
every protected request.

For Admin Worker preview, set `WEFIT_DASHBOARD_KEY` in
`apps/admin/.dev.vars.preview` and set `WEFIT_PREVIEW_BACKEND_BASE_URL` at build
time. Configure the dashboard key in the Worker’s runtime secrets for staging
and production.

#### Staff invitation onboarding

Invitation links open `/signin#token=…`. The browser keeps the token in memory
and calls the same-origin `POST /api/signin/invitation` route. The Admin Worker
applies a request limit before forwarding to Core. An existing invitee proves
their signin method with the invited email locked. A new invitee chooses a
method before Core provisions their account.

The Admin integration uses the following Core contract, which still needs
implementation and staging verification.

| Core endpoint | Invitation-specific fields |
| --- | --- |
| `POST /v1/staff/invites/onboarding` | Receives `{token}`. Returns `{account: "new" \| "existing", email, role, continuation}`. |
| `POST /v1/auth/mfa/enrollments` | Receives `{source: "invite", continuation, method}`. Returns the existing passkey creation or TOTP provisioning response. |
| `POST /v1/auth/mfa/enrollments/complete` | Receives the normal enrollment answer and `invitation_continuation`. Returns `{step: "sign_in"}`. |
| `POST /v1/auth/signin` and `/v1/auth/signin/complete` | Receive the normal signin data, `client: "web"`, and `invitation_continuation`. Completion returns a web session with its `csrf_token`. |
| `POST /v1/staff/invites/accept` | Receives `{token}` with the dashboard key, `Authorization: WebSession <handle>`, and `X-CSRF-Token`. A successful grant returns a JSON object. |

Core must bind the continuation to the live invitation and the invited
account at each step. Admin checks fresh staff access after acceptance and
sets the browser session cookie only after that check passes.

### Waitlist signup

| Browser POST | FastAPI POST | Result |
| --- | --- | --- |
| `/api/waitlist/email` | `/v1/waitlist/verify/email` | `202` with a challenge ID. Resend uses that same ID. |
| `/api/waitlist/email/verify` | `/v1/waitlist/verify/email/verify` | `200` with a short-lived email proof. |
| `/api/waitlist` | `/v1/waitlist` | `201` with the committed entry and the WhatsApp handoff, or `409` for a duplicate. |

Home validates same-origin JSON requests and sends only operation-specific data through its server API client. These public operations use the email challenge and proof. FastAPI owns code verification, deduplication, entry creation, and authorization for its separate staff operations. Notification delivers the verification and confirmation messages. The browser keeps the challenge and proof in memory. The receipt exposes the WhatsApp link only after signup succeeds.

For normal local development, start the API with `make dev-up` from `api/`. Set `BACKEND_BASE_URL=http://127.0.0.1:8010` in `apps/home/.env.local` and run Home with `npm run dev --workspace home`. After clicking **Join Waitlist**, read the six-digit code from the local inbox for the email you entered.

```sh
curl -fsS -G http://127.0.0.1:8010/__test/waitlist-inbox \
  --data-urlencode 'email=person@example.com'
```

The local API uses its Docker-managed DynamoDB Local table and keeps delivery messages in a test inbox until the API restarts. The inbox is available only in the loopback developer runtime.

Refresh the public contract from the published staging OpenAPI. Run from the `wefit-admin` root.

```sh
curl --fail --silent --show-error https://staging-api.wefitwow.com/openapi.json -o /tmp/wefit-openapi.json
npm run snapshot:waitlist -w @workspace/api -- /tmp/wefit-openapi.json
npm run generate:waitlist -w @workspace/api
```

For a browser integration test from the workspace containing both repositories, start the real FastAPI router and domain services with loopback-only in-memory storage and an isolated test inbox.

```sh
cd api
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=".:tests:../wefit-admin/apps/home/tests" \
  uv run --locked uvicorn waitlist_fastapi:app --host 127.0.0.1 --port 8769 --no-access-log
```

In a separate terminal from `wefit-admin/apps/home`, start Home using either Next.js or the Worker preview.

```sh
BACKEND_BASE_URL=http://127.0.0.1:8769 npm run dev
```

```sh
WEFIT_PREVIEW_BACKEND_BASE_URL=http://127.0.0.1:8769 npx vite build --mode preview
WEFIT_PREVIEW_BACKEND_BASE_URL=http://127.0.0.1:8769 npx vite preview --mode preview
```

Run the browser suite against the chosen loopback Home URL. Use the URL printed by Vite for the Worker preview. The suite covers verification, a lost signup response and same-record retry, duplicate signup, and the WhatsApp handoff.

```sh
PLAYWRIGHT_BASE_URL=http://localhost:3000 \
WEFIT_TEST_WAITLIST_MAILBOX=http://127.0.0.1:8769/__test/waitlist-inbox \
  npx playwright test waitlist.spec.ts waitlist-backend.spec.ts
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

The Overview Server Component reads `GET /v1/overview` directly from Core
using the Admin web session. Both `waitlist_period` and `members_period` are
independent query parameters and default to `daily`. Core still needs to
implement this endpoint.

The toolbar and Profile read the signed-in staff member’s email and role from
`GET /v1/auth/web-session?include_viewer=true`. The toolbar can render when
Overview metrics are unavailable.

| Response field | Contents |
| --- | --- |
| `generated_at`, `timezone` | Snapshot time in UTC and reporting timezone `Africa/Lagos`. |
| `viewer` | Staff display `name` and `role`. |
| `notifications` | Optional `unread_count` and up to five `recent` entries with `id`, `title`, `created_at`, and `read`. |
| `waitlist` | `daily_joins`, `total`, and the selected-period `trend`. Optional `recent` contains up to five entries with `id`, `full_name`, and the E.164 `whatsapp_number`. Core also returns `whatsapp_masked` for older clients. |
| `members` | `daily_signups`, `total_signups`, `daily_subscriptions`, `subscribed_members`, and the selected-period `trend`. Optional `recent` contains up to five entries with `id`, `email`, and `joined_at`. |

Each metric contains `value` and `change_pct`. Use a null percentage when the
comparison baseline is zero or unavailable. Compare daily counts with the
equivalent elapsed period of the previous WAT day, and totals with the last
completed day’s snapshot. Count distinct members when reporting currently
subscribed members. Return null subscription metrics while the billing
source is unavailable. Trend points are ordered by bucket start and contain
`start` as a WAT calendar date and `count`. Include zero-count buckets. The
proposed default windows are seven calendar days, eight Monday-start weeks,
twelve months, and five calendar years respectively, including the current
bucket in each window.

Core returns only sections the caller can read. Omit personal rows unless
the caller has `waitlist.read` or `members.read` respectively. An empty
`recent` list means the caller can read it and there are currently no rows.
Recent waitlist entries also require a recent sign-in and an audited read.
Keep the response private and uncached, and order both signup lists newest
first.
