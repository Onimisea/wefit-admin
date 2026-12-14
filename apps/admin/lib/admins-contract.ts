import { z } from "zod"

import { workEmail } from "./signin-contract"
import { signinCode, signinPassword } from "./signin-contract"
import { userPageSize, userRefusals, userSort } from "./users-contract"

export const invitationStatuses = ["pending", "accepted", "expired"] as const
export const invitationStatus = z.enum(invitationStatuses)
export const auditSort = z.enum(["-at", "at", "event", "-event"])
export const auditRanges = ["all", "today", "week", "month"] as const
export const auditRange = z.enum(auditRanges)

const id = z.uuid()
const moment = z.iso.datetime({ offset: true })
const pageNumber = z.int().min(1).max(1_000_000)
const searchText = z
  .string()
  .trim()
  .max(254)
  .regex(/^[^\u0000]*$/)
const proof = z.strictObject({ password: signinPassword, code: signinCode })
const pagination = z.object({
  page: pageNumber,
  limit: userPageSize,
  total: z.int().nonnegative(),
  total_pages: z.int().nonnegative(),
  has_next: z.boolean(),
  has_previous: z.boolean(),
})

export const adminRefusals = [
  ...userRefusals,
  "email_has_account",
  "invitation_accepted",
  "invalid_request",
] as const

export const invitation = z.object({
  id,
  account_id: id,
  email: z.string(),
  status: z.string(),
  created_at: moment,
  expires_at: moment,
  damaged: z.boolean(),
})

export const invitationsPage = z.object({
  items: z.array(invitation).max(100),
  pagination,
})

export const auditLine = z.object({
  id,
  at: moment,
  event: z.string(),
  account_id: id.nullable(),
  actor: z.string().nullable(),
  damaged: z.boolean(),
})

export const auditPage = z.object({
  items: z.array(auditLine).max(100),
  pagination,
  as_of: moment,
})

export const adminRequest = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("invitations"),
    background: z.literal(true).optional(),
    search: searchText.optional(),
    status: invitationStatus.optional(),
    sort: userSort.optional(),
    page: pageNumber.optional(),
    limit: userPageSize.optional(),
  }),
  z.strictObject({
    action: z.literal("audit"),
    background: z.literal(true).optional(),
    search: searchText.optional(),
    event: z.string().max(64).optional(),
    account_id: id.optional(),
    actor: z.string().max(100).optional(),
    since: moment.optional(),
    until: moment.optional(),
    sort: auditSort.optional(),
    page: pageNumber.optional(),
    limit: userPageSize.optional(),
  }),
  z.strictObject({
    action: z.literal("invite"),
    email: workEmail,
    proof: proof.optional(),
  }),
  z.strictObject({
    action: z.literal("cancel"),
    id,
    proof: proof.optional(),
  }),
])

export type AdminRefusal = (typeof adminRefusals)[number]
export type Invitation = z.infer<typeof invitation>
export type InvitationsPage = z.infer<typeof invitationsPage>
export type AuditLine = z.infer<typeof auditLine>
export type AuditPage = z.infer<typeof auditPage>
export type AdminRequest = z.infer<typeof adminRequest>
export type AuditRange = z.infer<typeof auditRange>
