import { z } from "zod"

import { signinCode, signinPassword } from "./signin-contract"

export const userStatuses = ["active", "suspended", "deceased"] as const
export const userStatus = z.enum(userStatuses)
export const userRoles = ["super_admin", "staff_admin"] as const
export const userRole = z.enum(userRoles)
export const userSort = z.enum(["-created", "created", "email", "-email"])
export const userPageSizes = [20, 50, 100] as const
export const userPageSize = z.literal(userPageSizes)
export const userSearchMaxLength = 254

const id = z.uuid()
const pageNumber = z.int().min(1).max(1_000_000)

export const userAccount = z.object({
  id,
  email: z.string(),
  status: z.string(),
  roles: z.array(z.string()),
  created_at: z.iso.datetime({ offset: true }),
  joined_waitlist: z.boolean(),
  damaged: z.boolean(),
})

export const usersPage = z.object({
  items: z.array(userAccount).max(100),
  pagination: z.object({
    page: pageNumber,
    limit: userPageSize,
    total: z.int().nonnegative(),
    total_pages: z.int().nonnegative(),
    has_next: z.boolean(),
    has_previous: z.boolean(),
  }),
})

export const userSearch = z
  .string()
  .trim()
  .max(userSearchMaxLength)
  .regex(/^[^\u0000]*$/)

export const userListInput = z.strictObject({
  search: userSearch.optional(),
  status: userStatus.optional(),
  role: userRole.optional(),
  joined_waitlist: z.boolean().optional(),
  sort: userSort.optional(),
  page: pageNumber.optional(),
  limit: userPageSize.optional(),
  /** Set on what the portal reads for itself, so it adds no line to the record. */
  background: z.literal(true).optional(),
})

const proof = z.strictObject({ password: signinPassword, code: signinCode })
const userAction = z.enum([
  "sign_out",
  "suspend",
  "reactivate",
  "reset_authenticator",
  "give_staff_admin",
  "remove_staff_admin",
  "remove_super_admin",
])

export const userRequest = z.discriminatedUnion("action", [
  userListInput.extend({ action: z.literal("list") }),
  // Someone opened this account, which is recorded.
  z.strictObject({ action: z.literal("view"), id }),
  z.strictObject({ action: userAction, id, proof: proof.optional() }),
  z.strictObject({ action: z.literal("delete"), id, proof }),
])

export const userChanged = z.object({ changed: z.literal(true) })
export const userViewed = z.object({ viewed: z.literal(true) })
export const userRefusals = [
  "session_expired",
  "verification_required",
  "incorrect_password",
  "incorrect_authenticator_code",
  "account_locked",
  "not_allowed",
  "not_found",
  "account_kept",
  "account_deceased",
  "account_suspended",
  "record_damaged",
  "invitation_open",
  "invitation_ended",
  "rate_limited",
] as const

export type UserRefusal = (typeof userRefusals)[number]
export type UserAccount = z.infer<typeof userAccount>
export type UsersPage = z.infer<typeof usersPage>
export type UserListInput = z.infer<typeof userListInput>
export type UserRequest = z.infer<typeof userRequest>
export type UserAction = Exclude<UserRequest["action"], "list" | "view">
