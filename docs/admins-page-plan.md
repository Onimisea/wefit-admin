# Admins page: implementation plan

**Status:** 14 December 2026. Built, and checked in a browser against the local API; not committed or deployed. That covers the `/admins` page, the own-account tools (on the Profile page), the forgotten password on sign-in, correcting a waitlist entry's name or goal, live updates that reload only the lists affected, the Users search opened from an invitation refusal, and the note that removing a role keeps the account. The event filter is a `NativeSelect`, because the table's menus do not scroll. Accessibility was checked by script (names, errors, keyboard, breakpoints), not with a real screen reader. The "Screen today" column below shows what the portal had before this work.

A page at `/admins` for managing staff, plus the screens for an admin's own account that the API supports and the portal lacks. It is built the same way as the Waitlist page. **No backend work is needed**; the choices that would need some are listed at the end.

## Who can do what

There are two staff roles. A **super admin** has every permission. A **staff admin** runs day-to-day work. Only a super admin can invite a staff admin. Super admins are made only from the terminal.

| What | Super admin | Staff admin | Screen today |
| --- | :-: | :-: | --- |
| Overview and live updates | ✓ | ✓ | Yes |
| Waitlist: list, mark as joined | ✓ | ✓ | Yes |
| Waitlist: delete | ✓ | | Yes |
| Waitlist: correct a name or goal | ✓ | | **No** |
| Users: list and view | ✓ | ✓ | No ([users plan](users-page-plan.md)) |
| Users: sign out, suspend, reactivate, reset authenticator | ✓ | ✓, on users only | No (users plan) |
| Users: delete | ✓ | | No (users plan) |
| Staff: list and view | ✓ | ✓ | **No** |
| Staff: sign out, suspend, reactivate, reset authenticator, delete | ✓ | | **No** |
| Give the staff admin role; remove a staff role | ✓ | | **No** |
| Invitations: list, send, send again, cancel | ✓ | | **No** |
| Audit log | ✓ | | **No** |
| Own account: change password, email, authenticator, backup codes; sign out everywhere | ✓ | ✓ | **No** |
| Forgotten password | ✓ | ✓ | **No** |

Even a super admin cannot:
- act on their own account through the staff actions, so there is always a super admin left;
- make a super admin from the portal;
- change a damaged account;
- suspend, reactivate, recover, give a role to or delete the account of someone who has died;
- read anyone's password or authenticator secret, or act without it being recorded.

## Before starting

1. **Rewrite the portal's tests.** They still describe the old backend and fail.
2. **Build the [Users page](users-page-plan.md) first.** This page reuses its contract, table, side panel and action dialog.

Then follow [AGENTS.md](../AGENTS.md): test first, 100% line and branch coverage, the [style guide](../../docs/style-guide.md), shared and shadcn components only, Tailwind only, and the Next.js guides in `node_modules` before writing route or page code.

## The page

Three tabs, kept in the address (`/admins?tab=invitations`). Add the shadcn `Tabs` component.

| Tab | Staff admin | Super admin |
| --- | --- | --- |
| Staff | Read only | With actions |
| Invitations | Hidden | ✓ |
| Activity | Hidden | ✓ |

The server decides what to load from `GET /v1/me`. A staff admin who types a hidden tab's address gets the Staff tab, and the API refuses the call anyway.

## Files

| Waitlist file (the template) | New file |
| --- | --- |
| `app/(dashboard)/waitlists/page.tsx` | `app/(dashboard)/admins/page.tsx` |
| `lib/waitlist-contract.ts` | `lib/admins-contract.ts` (invitations and audit; reuse the account shape from `users-contract.ts`) |
| `lib/server/waitlists.ts` | `lib/server/admins.ts` |
| `app/api/waitlists/route.ts` | `app/api/admins/route.ts` |
| `components/waitlists/waitlist-client.ts` | `components/admins/admins-client.ts` |
| `components/waitlists/waitlist-dashboard.tsx` | `components/admins/staff-tab.tsx`, `invitations-tab.tsx`, `activity-tab.tsx` |
| `components/waitlists/waitlist-table.tsx` | `invitations-table.tsx`, `activity-table.tsx` (staff use `users-table.tsx`) |
| `components/waitlists/waitlist-entry.tsx` | `components/admins/staff-entry.tsx` |
| New | `components/admins/invite-dialog.tsx` |

Add the new components, contract and tests to the coverage list in `package.json`.

## Staff tab

**List:** `GET /v1/users?role=staff_admin` or `role=super_admin`, with `search`, `status`, `sort`, `page` and `limit`. The API filters one role at a time, so show two sub-tabs, **Staff admins** and **Super admins**. Someone with both roles appears in each.

Columns: email, status, roles, created date. Damaged rows are listed and flagged.

**Side panel:** the account's details and, for a super admin:
- **Invitation.** Look it up with `GET /v1/staff-invitations?search=<email>` and match on `account_id`. If it is pending or expired, show that, with **Send again** and **Cancel invitation**, and hide **Reset authenticator** and **Remove staff admin**, which the API refuses until it is accepted.
- **Recent activity.** What they did (`GET /v1/audit?actor=<id>`) and what was done to them (`?account_id=<id>`), 20 of each.

**Actions** (super admin only, never on your own account):

| Action | Call | Show when |
| --- | --- | --- |
| Sign out everywhere | `POST /v1/users/{id}/sign-out` | Always |
| Suspend | `POST /v1/users/{id}/suspend` | `active` |
| Reactivate | `POST /v1/users/{id}/reactivate` | `suspended` |
| Reset authenticator | `POST /v1/users/{id}/authenticator/reset` | Not deceased |
| Remove staff admin | `DELETE /v1/users/{id}/roles/staff-admin` | Has the role |
| Remove super admin | `DELETE /v1/users/{id}/roles/super-admin` | Has the role |
| Delete account | `DELETE /v1/users/{id}` | Not deceased |

To offboard someone, **remove the role**: it ends their sessions at once and keeps the account. **Delete** is a separate, permanent action, and also removes their waitlist entry. Say so in both dialogs. Suspending their work mailbox is done outside WeFit and is not tracked.

**Add an existing account as staff:** `POST /v1/users/{id}/roles/staff-admin`, from the Users page's side panel. It takes effect on their next request, and they are emailed.

## Invitations tab

**List:** `GET /v1/staff-invitations`, with `search` (email), `status` (`pending`, `accepted`, `expired`), `sort` (`-created`, `created`, `email`, `-email`), `page` and `limit`.

Columns: email, status, sent, expires.

| Action | Call | Show when |
| --- | --- | --- |
| Invite staff admin | `POST /v1/staff-invitations` with `{ "email" }` | Always |
| Send again | The same call, with their email | `pending` or `expired` |
| Cancel | `DELETE /v1/staff-invitations/{id}` | `pending` or `expired` |

What the screen must get right:
- A temporary password works for **48 hours** and is emailed. The portal never sees it.
- Sending again replaces it: the old password stops working.
- Within 60 seconds of a send, the API sends nothing and replies as if it had. So say "Invitation sent. If you sent one in the last minute, that one still applies."
- Cancel **deletes the account the invitation made**. Say so. The email can be invited again.
- An address that already has an account answers `email_has_account`. Offer a link to the Users page, searched for that email, where the role can be given. The Users page must read `?search=`.
- An address gets at most 5 code and invitation emails an hour.

## Activity tab

**List:** `GET /v1/audit`, with `search`, `event`, `account_id`, `actor`, `since`, `until`, `sort` (`-at`, `at`, `event`, `-event`), `page` and `limit`.

- The reply has `as_of`. Send it as `until` on the other pages, or lines shift as reading the log adds to it.
- `since` and `until` need a time zone. Pick dates in Lagos time.
- A line holds `at`, `event`, `account_id`, `actor` and `damaged`. **It holds IDs, not emails.** Show the email when the ID is a staff member already loaded; otherwise show the short ID with a copy button. Searching by email works, as the API matches it.
- `account_id` is a waitlist entry's ID for waitlist events. An empty `actor` means the account itself. `terminal:<name>` is a terminal command.
- Keep one table of plain names for events ("staff_invited" is "Invited as staff"). Show an unknown event as it is.
- No live updates here. Give it a **Refresh** button. Reading the log is itself recorded.

## Own account (the Profile page and sign-in)

| Feature | Calls | Notes |
| --- | --- | --- |
| Change password | `POST /v1/auth/password/change` | Asks for the current password |
| Change email | `.../email/change`, then `.../email/change/confirm` | Verify first. A code goes to the new address; confirm from the same session |
| Replace authenticator | `.../totp/replace`, then `.../totp/replace/confirm` | Verify first. Show the QR code and key. The old one works until confirmed |
| New backup codes | `POST /v1/auth/backup-codes` | Verify first. Shown once; the old codes stop working |
| Sign out everywhere | `POST /v1/auth/signout-all` | Then go to sign-in |
| Forgotten password (on `/signin`) | `.../password/forgot`, then `.../password/reset` | An emailed code and a new password. The authenticator is still needed |

The same-origin and body limits of the sign-in routes apply. The password, code and backup codes are never stored or logged.

## Correct a waitlist entry

On the Waitlist page's side panel, for a super admin: edit the name and wellness goal with `PATCH /v1/waitlist/{id}` and `If-Match`. A `revision_conflict` reloads the entry. Not for damaged entries.

## Rules for every action

- It opens a dialog that names the person and says what will happen.
- Changes need a password and code from the last 5 minutes. Ask when the API answers `verification_required`; **delete always asks**. Changing your password is the exception: it asks for the current one.
- On success, announce it and reload the current page of the list.
- Show the API's refusal. Beyond those in the users plan: `email_has_account`, `invitation_accepted` ("That invitation was already accepted. Remove the staff role instead."), `invalid_request`, `weak_password`, `leaked_password`, `email_in_use`, `email_unchanged`, `incorrect_code`, `step_expired` and `password_check_unavailable`.

## Live updates

The API names what changed: `admins` and `users` for this page. The portal's client currently ignores the names and reloads on every change, and each reload of these lists is written to the audit log. So first pass the names through `lib/realtime-client.ts`, and reload only when one that matters arrives. The Users and Waitlist pages gain from the same change.

## Order of work

Each step is test first, and ends with lint, types and tests passing.

| Step | Builds | Done when |
| --- | --- | --- |
| 1. Changed names | Live updates pass them on | A waitlist signup does not reload a staff list |
| 2. Staff tab | List, side panel, tabs | A staff admin sees it read only |
| 3. Staff actions | The actions, with verification | Removing a role signs that person out |
| 4. Invitations | List, invite, send again, cancel | An invited person can sign in with the emailed password |
| 5. Activity | The log with filters, and recent activity in the panel | Pages do not shift while being read |
| 6. Own account | Profile features and forgotten password | Each works against the local API |
| 7. Correct an entry | On the Waitlist page | A stale revision is refused and reloaded |
| 8. Finish | Every breakpoint, keyboard and screen reader check, browser run | Coverage is 100% and the browser run passes |

## Test cases that matter most

- A staff admin gets no invitations, activity or actions, on screen or through `/api/admins`.
- Nobody can act on their own account.
- A signed-out request and another origin are refused.
- Invite a new address, the same one within a minute, one with an account, and an accepted one.
- Actions on an unaccepted invitation show the refusal.
- `verification_required`, then success; then a wrong password.
- Removing your colleague's super admin role leaves you in place.

## Choices that would need backend work

Not included. Say if you want them.

| Choice | Today | With a backend change |
| --- | --- | --- |
| One list of all staff | Two sub-tabs | A filter for any staff role |
| Emails in the audit log | Emails for loaded staff, IDs otherwise | The reply carries them |
| "Invited, not yet accepted" in the staff list | Seen on opening the panel | The account reply says so |
