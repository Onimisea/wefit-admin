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
  z.strictObject({ action: z.literal("password_totp") }),
  z.strictObject({
    action: z.literal("verify_password"),
    flow_id: flowHandle,
    password: z.string().min(1).max(256),
  }),
  z.strictObject({
    action: z.literal("verify_authenticator"),
    flow_id: flowHandle,
    code: signinCode,
  }),
  z.strictObject({ action: z.literal("setup_totp") }),
  z.strictObject({ action: z.literal("confirm_totp"), code: signinCode }),
])

export type ReauthenticationRequest = z.infer<typeof reauthenticationRequest>

export const reauthenticationMethods = z.object({
  methods: z.array(z.enum(["passkey", "totp", "password_totp"])),
})

export const reauthenticationPasskey = passkeyChallenge.extend({
  step: z.literal("assert_passkey"),
})

// Cognito checks the password and the authenticator code, so an authenticator whose secret was
// never saved still verifies. The password step answers that it now wants the code.
export const reauthenticationPasswordFlow = z.object({
  step: z.literal("password"),
  flow_id: flowHandle,
})
export const reauthenticationCodeFlow = z.object({
  step: z.literal("totp"),
  flow_id: flowHandle,
})

export const reauthenticated = z.object({
  result: z.literal("reauthenticated"),
})
export const totpProvisioning = z.object({
  secret: z.string().regex(/^[A-Z2-7]{32}$/),
})
export const totpEnabled = z.object({ result: z.literal("enabled") })
