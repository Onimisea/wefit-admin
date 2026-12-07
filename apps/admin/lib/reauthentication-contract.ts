import { z } from "zod"

import {
  flowHandle,
  passkeyAssertion,
  passkeyChallenge,
  signinCode,
} from "./signin-contract"

export const reauthenticationRequest = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("methods") }),
  z.strictObject({ action: z.literal("passkey") }),
  z.strictObject({
    action: z.literal("verify_passkey"),
    flow_id: flowHandle,
    credential: passkeyAssertion,
  }),
  z.strictObject({ action: z.literal("verify_totp"), code: signinCode }),
  z.strictObject({ action: z.literal("setup_totp") }),
  z.strictObject({ action: z.literal("confirm_totp"), code: signinCode }),
])

export type ReauthenticationRequest = z.infer<typeof reauthenticationRequest>

export const reauthenticationMethods = z.object({
  methods: z.array(z.enum(["passkey", "totp"])),
})

export const reauthenticationPasskey = passkeyChallenge.extend({
  step: z.literal("assert_passkey"),
})

export const reauthenticated = z.object({
  result: z.literal("reauthenticated"),
})
export const totpProvisioning = z.object({
  secret: z.string().regex(/^[A-Z2-7]{32}$/),
})
export const totpEnabled = z.object({ result: z.literal("enabled") })
