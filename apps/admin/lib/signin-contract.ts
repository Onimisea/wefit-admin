import { z } from "zod"

export const workEmail = z
  .string()
  .trim()
  .pipe(z.email({ error: "Enter a valid work email address." }))

// Same limits as the API, which counts characters (code points), so an emoji counts once.
const passwordLength = { min: 8, max: 32 }

export const signinPassword = z
  .string()
  .min(1, "Enter your password.")
  .refine((value) => {
    const length = Array.from(value).length
    return length >= passwordLength.min && length <= passwordLength.max
  }, `Use ${passwordLength.min} to ${passwordLength.max} characters.`)

/** What the signin form sends to /api/signin. The authenticator code is never sent here. */
export const signinRequest = z.discriminatedUnion("method", [
  z.strictObject({ email: workEmail, method: z.literal("passkey") }),
  z.strictObject({
    email: workEmail,
    method: z.literal("password_totp"),
    password: signinPassword,
  }),
])

export type SigninRequest = z.infer<typeof signinRequest>

const encodedField = z
  .string()
  .min(1)
  .max(32768)
  .regex(/^[A-Za-z0-9_-]+$/)
export const flowHandle = z.string().regex(/^[A-Za-z0-9_-]{43}$/)

export const passkeyChallenge = z.object({
  flow_id: flowHandle,
  public_key: z.object({
    challenge: encodedField,
    rpId: z.string().min(1).optional(),
    timeout: z.number().positive().optional(),
    userVerification: z
      .enum(["required", "preferred", "discouraged"])
      .optional(),
    allowCredentials: z
      .array(
        z.object({
          id: encodedField,
          type: z.literal("public-key"),
        })
      )
      .optional(),
  }),
})

export const passkeyAssertion = z.object({
  id: encodedField,
  rawId: encodedField,
  type: z.literal("public-key"),
  authenticatorAttachment: z.enum(["platform", "cross-platform"]).nullish(),
  clientExtensionResults: z.record(z.string(), z.json()),
  response: z.object({
    clientDataJSON: encodedField,
    authenticatorData: encodedField,
    signature: encodedField,
    userHandle: encodedField.nullish(),
  }),
})

export const passkeyCompletion = z.strictObject({
  step: z.literal("passkey"),
  flow_id: flowHandle,
  credential: passkeyAssertion,
})

export const signinResult = z.discriminatedUnion("result", [
  passkeyChallenge.extend({ result: z.literal("passkey_ready") }),
  z.strictObject({
    result: z.enum(["setup_passkey", "code_required", "setup_totp"]),
  }),
])

export type SigninResult = z.infer<typeof signinResult>
