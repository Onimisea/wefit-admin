import { z } from "zod"

import {
  chosenPassword,
  emailedCode,
  signinCode,
  signinPassword,
  workEmail,
} from "./signin-contract"

const proof = z.strictObject({ password: signinPassword, code: signinCode })

export const accountRequest = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("change_password"),
    current_password: signinPassword,
    new_password: chosenPassword,
  }),
  z.strictObject({
    action: z.literal("start_email"),
    email: workEmail,
    proof: proof.optional(),
  }),
  z.strictObject({ action: z.literal("confirm_email"), code: emailedCode }),
  z.strictObject({
    action: z.literal("start_authenticator"),
    proof: proof.optional(),
  }),
  z.strictObject({
    action: z.literal("confirm_authenticator"),
    code: signinCode,
  }),
  z.strictObject({
    action: z.literal("backup_codes"),
    proof: proof.optional(),
  }),
  z.strictObject({ action: z.literal("sign_out_all") }),
])

export const accountDone = z.object({ done: z.literal(true) })
export const newBackupCodes = z.object({
  backup_codes: z.array(z.string()).min(1),
})

export const accountRefusals = [
  "session_expired",
  "not_allowed",
  "verification_required",
  "incorrect_password",
  "incorrect_authenticator_code",
  "incorrect_code",
  "step_expired",
  "setup_required",
  "weak_password",
  "leaked_password",
  "password_check_unavailable",
  "email_unchanged",
  "email_in_use",
  "account_locked",
  "rate_limited",
  "invalid_request",
] as const

export type AccountRefusal = (typeof accountRefusals)[number]
export type AccountRequest = z.infer<typeof accountRequest>
