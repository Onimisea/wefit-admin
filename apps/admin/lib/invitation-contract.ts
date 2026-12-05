import { z } from "zod"

import {
  flowHandle,
  signinCode,
  signinCompletion,
  signinPassword,
  signinRequest,
  workEmail,
} from "./signin-contract"

export const enrollmentMethod = z.enum(["passkey", "password_totp"])
export type EnrollmentMethod = z.infer<typeof enrollmentMethod>

export const invitationDetails = z.object({
  account: z.enum(["new", "existing"]),
  email: workEmail,
  role: z.string().trim().min(1).max(120),
  continuation: flowHandle,
})

export type InvitationDetails = z.infer<typeof invitationDetails>

export const chosenPassword = signinPassword
  .refine(
    (value) =>
      !/^ | $/.test(value) && !/[\p{C}\p{Z}]/u.test(value.replaceAll(" ", "")),
    "Use printable characters with no leading or trailing space."
  )
  .refine(
    (value) =>
      /[A-Z]/.test(value) &&
      /[a-z]/.test(value) &&
      /[0-9]/.test(value) &&
      /[!-\/:-@\[-`{-~]/.test(value),
    "Include an uppercase letter, a lowercase letter, a digit, and a symbol."
  )

const webAuthnField = z
  .string()
  .min(1)
  .max(32768)
  .regex(/^[A-Za-z0-9_-]+$/)
export const enrollmentAnswer = z.discriminatedUnion("method", [
  z.strictObject({
    method: z.literal("passkey"),
    flow_id: flowHandle,
    credential: z.object({
      id: webAuthnField,
      rawId: webAuthnField,
      type: z.literal("public-key"),
      authenticatorAttachment: z.enum(["platform", "cross-platform"]).nullish(),
      clientExtensionResults: z.record(z.string(), z.json()),
      response: z.object({
        clientDataJSON: webAuthnField,
        attestationObject: webAuthnField,
        transports: z
          .array(z.enum(["usb", "nfc", "ble", "hybrid", "internal"]))
          .max(5)
          .optional(),
      }),
    }),
  }),
  z.strictObject({
    method: z.literal("password_totp"),
    flow_id: flowHandle,
    password: chosenPassword,
    code: signinCode,
  }),
])

const provisioningUri = z
  .url({ protocol: /^otpauth$/, hostname: /^totp$/ })
  .max(1500)
  .refine((value) =>
    /^[A-Z2-7]+=*$/i.test(URL.parse(value)?.searchParams.get("secret") ?? "")
  )

export const enrollmentPrompt = z.discriminatedUnion("step", [
  z.object({
    step: z.literal("create_passkey"),
    flow_id: flowHandle,
    public_key: z.looseObject({
      challenge: webAuthnField,
      rp: z.object({
        id: z.string().min(1).optional(),
        name: z.string().min(1),
      }),
      user: z.object({
        id: webAuthnField,
        name: z.string().min(1),
        displayName: z.string().min(1),
      }),
      pubKeyCredParams: z
        .array(z.object({ type: z.literal("public-key"), alg: z.int() }))
        .min(1),
    }),
  }),
  z.object({
    step: z.literal("provision_totp"),
    flow_id: flowHandle,
    provisioning_uri: provisioningUri,
  }),
])

export const enrollmentDone = z.object({ step: z.literal("sign_in") })

export const invitationRequest = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("validate"), token: flowHandle }),
  z.strictObject({
    action: z.literal("enroll"),
    continuation: flowHandle,
    method: enrollmentMethod,
  }),
  z.strictObject({
    action: z.literal("enroll_complete"),
    continuation: flowHandle,
    answer: enrollmentAnswer,
  }),
  z.strictObject({
    action: z.literal("signin"),
    continuation: flowHandle,
    signin: signinRequest,
  }),
  z.strictObject({
    action: z.literal("signin_complete"),
    continuation: flowHandle,
    token: flowHandle,
    answer: signinCompletion,
  }),
])

export type InvitationRequest = z.infer<typeof invitationRequest>
