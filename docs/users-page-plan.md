# Users page: implementation plan

**Status:** 14 December 2026. Built and run against the local API; not committed or deployed. The side panel stacks its actions in one column.

A page at `/users` in the admin app, built the same way as the Waitlist page. The API already has everything it needs, so **there is no backend work**.

## Scope

**In:** the list of accounts with search, filters, sort and pages; one account's details; sign out, suspend, reactivate, reset authenticator, delete, give the staff admin role and remove a staff role.

**Out:** invitations (they belong on `/admins`), the audit log, creating a user, editing an email, making a super admin (terminal only), last sign-in time, and lockout or recovery state (the API sends neither).

## Before starting

Done: the portal's tests describe the new backend, and pass with 100% line and branch coverage (138 tests on 14 December).

Follow [AGENTS.md](../AGENTS.md) throughout: the [style guide](../../docs/style-guide.md), shared and shadcn components only, `PillPrimaryAction` for a button that opens a confirmation and `PillFormSubmit` for submitting, Tailwind only, and the Next.js guides in `node_modules` before writing route or page code.

## Files

| Waitlist file (the template) | New file | What it does |
| --- | --- | --- |
| `app/(dashboard)/waitlists/page.tsx` | `app/(dashboard)/users/page.tsx` | Loads the viewer, the overview and the first page on the server |
| `lib/waitlist-contract.ts` | `lib/users-contract.ts` | Zod shapes for the list, the account and each request |
| `lib/server/waitlists.ts` | `lib/server/users.ts` | Calls the API with the session; turns refusals into codes |
| `app/api/waitlists/route.ts` | `app/api/users/route.ts` | The browser's one endpoint, same origin only |
| `components/waitlists/waitlist-client.ts` | `components/users/users-client.ts` | Sends requests; holds the message for each code |
| `components/waitlists/waitlist-dashboard.tsx` | `components/users/users-dashboard.tsx` | State, filters, paging, live refresh |
| `components/waitlists/waitlist-table.tsx` | `components/users/users-table.tsx` | The table and its badges |
| `components/waitlists/waitlist-entry.tsx` | `components/users/user-entry.tsx` | The side panel with details and actions |
| `components/waitlists/waitlist-delete-dialog.tsx` | `components/users/user-action-dialog.tsx` | One confirmation dialog for every action |

Reuse as they are: `OverviewShell`, `OverviewMetrics`, `PasswordCodeForm`, the `Table`, `Sheet`, `Dialog` and `NativeSelect` components, the pill controls, `useRealtimeChange` and `formatAdminDate`.

Small changes elsewhere:
- `components/overview/overview-recent.tsx`: drop `prefetch={false}` on **View users**.
- `package.json`: add `components/users` and `lib/users-contract.ts` to the coverage list, and the new test files to `test:coverage`.

The menu item and the session guard already cover `/users`.

## Where it differs from the Waitlist page

| Waitlist | Users | Why |
| --- | --- | --- |
| **Find** searches the loaded page only | Search is sent to the API and covers every account | The API searches emails across the whole list |
| Status tabs only | Filter-row dropdowns for role, joined waitlist and status, then sort and page size | The API supports all of them |
| Always 20 a page | 20, 50 or 100 | The API supports all three |
| Three metric cards | `OverviewMetrics` with daily and total signups | These are the only real numbers |

Changing search, a filter, the sort or the page size goes back to page 1.

The two metric cards **leave staff out**, while the list includes them. Label them so that the difference is clear.

## The API

| Purpose | Call |
| --- | --- |
| List | `GET /v1/users?search=&status=&role=&joined_waitlist=&sort=&page=&limit=` |
| Sign out everywhere | `POST /v1/users/{id}/sign-out` |
| Suspend, reactivate | `POST /v1/users/{id}/suspend`, `.../reactivate` |
| Reset authenticator | `POST /v1/users/{id}/authenticator/reset` |
| Delete | `DELETE /v1/users/{id}` |
| Make staff admin | `POST /v1/users/{id}/roles/staff-admin` |
| Remove a role | `DELETE /v1/users/{id}/roles/staff-admin` or `/super-admin` |
| Confirm identity | `POST /v1/auth/verify` |

| Parameter | Values |
| --- | --- |
| `status` | `active`, `suspended`, `deceased` |
| `role` | `super_admin`, `staff_admin` |
| `joined_waitlist` | `true`, `false` |
| `sort` | `-created` (default), `created`, `email`, `-email` |
| `limit` | 20, 50, 100 |

Roles are written with an **underscore** in the filter and in replies, and with a **hyphen** in the path.

An account is `id`, `email`, `status`, `created_at`, `joined_waitlist`, `roles` and `damaged`. A damaged row can hold odd values, so read `status`, `email` and `roles` as plain text. One such row must not fail the whole page.

The list already returns everything the side panel shows. Do not call `GET /v1/users/{id}`: each call adds a line to the audit log.

## Which actions to show

The viewer's ID and role come from `GET /v1/me`. Hide what cannot work; the API still checks every call.

| Action | Who | Show when |
| --- | --- | --- |
| Sign out everywhere | Staff admin, super admin | Always |
| Suspend | Staff admin, super admin | `active` |
| Reactivate | Staff admin, super admin | `suspended` |
| Reset authenticator | Staff admin, super admin | Not deceased |
| Delete | Super admin | Not deceased |
| Make staff admin | Super admin | `active` and not already one |
| Remove staff admin | Super admin | Has `staff_admin` |
| Remove super admin | Super admin | Has `super_admin` |

Over all of these:
- **Your own account:** no actions.
- **A damaged account:** no actions, and say why.
- **A staff admin looking at staff:** no actions.

## Confirming an action

1. Every action opens the dialog, which says what will happen and to which email.
2. Every change needs a password and code from the last 5 minutes.
3. **Delete** always asks for both, as deleting a waitlist entry does.
4. For the others, send the action first. Ask for the password and code only when the API answers `verification_required`, then send it again with them. This avoids waiting for a new authenticator code between two actions.
5. On success, close the dialog, announce it, and reload the current page of the list.

The delete wording must say that the person's waitlist entry is removed too, and that it cannot be undone.

## Refusals

| Code | Message |
| --- | --- |
| `session_expired` | Your session expired. Sign in again to continue. |
| `verification_required` | Enter your password and a code to continue. |
| `incorrect_password` | That password didn't match. |
| `incorrect_authenticator_code` | That code is incorrect or has already been used. Wait for a new one. |
| `account_locked` | This account is suspended for 6 hours after 5 wrong passwords. |
| `not_allowed` | You don't have access to do this. |
| `not_found` | This account no longer exists. |
| `account_kept` | This account's records are kept and cannot be deleted. |
| `account_deceased` | This account is kept for someone who has died, and can't be changed. |
| `account_suspended` | That account is suspended. Reactivate it first. |
| `record_damaged` | This record is damaged, so it can't be changed. Ask engineering to fix it. |
| `invitation_open` | They have not accepted their invitation. Cancel it or send it again. |
| `invitation_ended` | Their invitation is no longer open. Send it again. |
| `rate_limited` | Too many attempts. Wait a moment and try again. |

The account reply does not say whether an invitation is still open, so `invitation_open` and `invitation_ended` can only be shown after trying.

On `not_found`, `account_deceased` or `record_damaged`, reload the list, because the row on screen is out of date.

## Order of work

Each step is test first, and ends with lint, types and tests passing.

| Step | Builds | Done when |
| --- | --- | --- |
| 1. List | Contract, server call, route, page, table, paging | Accounts show with totals, and a damaged row does not break the page |
| 2. Finding | Search, role, waitlist and status filters, sort, page size, metrics | Each one changes the request and returns to page 1 |
| 3. Details | Side panel, and a live refresh that keeps the selection | A new signup appears without reloading |
| 4. Actions | The dialog, the verify step and the actions for staff admins | Sign out, suspend, reactivate and reset work, and the refusals show their messages |
| 5. Super admin | Delete and roles | A staff admin sees none of them |
| 6. Finish | Layout at every breakpoint, keyboard and screen reader check, browser run against the local API | Coverage is 100% and the browser run passes |

## Test cases that matter most

- A signed-out request and a request from another origin are refused by `/api/users`.
- Each row of the actions table, for a super admin, a staff admin and your own account.
- `verification_required`, then success with a password and code; then a wrong password.
- A damaged row, an empty result, and a page that no longer exists after a delete.
- A live refresh while the dialog is open does not change which account the action applies to.

## To check when done

- Listing is recorded in the audit log, and live updates reload the list. Watch how fast the log grows with the page left open.
