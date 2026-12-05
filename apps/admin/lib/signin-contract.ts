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
export const signinCode = z
  .string()
  .regex(/^[0-9]{6}$/, "Enter the 6-digit code from your authenticator app.")
export const totpChallenge = z.object({ flow_id: flowHandle })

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

export const signinCompletion = z.discriminatedUnion("step", [
  z.strictObject({
    step: z.literal("passkey"),
    flow_id: flowHandle,
    credential: passkeyAssertion,
  }),
  z.strictObject({
    step: z.literal("totp"),
    flow_id: flowHandle,
    code: signinCode,
  }),
])

export type SigninCompletion = z.infer<typeof signinCompletion>
export const authenticatedSignin = z.object({
  result: z.literal("authenticated"),
})

export const signinResult = z.discriminatedUnion("result", [
  passkeyChallenge.extend({ result: z.literal("passkey_ready") }),
  totpChallenge.extend({ result: z.literal("code_required") }),
  z.strictObject({
    result: z.enum(["setup_passkey", "setup_totp"]),
  }),
])

export type SigninResult = z.infer<typeof signinResult>

const backendStep = z.object({
  step: z.enum(["assert_passkey", "setup_passkey", "totp", "setup_totp"]),
})

// Each method may only answer with its own steps; anything else is treated as unavailable.
const resultByMethod: Record<
  SigninRequest["method"],
  Partial<Record<string, SigninResult["result"]>>
> = {
  passkey: { assert_passkey: "passkey_ready", setup_passkey: "setup_passkey" },
  password_totp: { totp: "code_required", setup_totp: "setup_totp" },
}

export function decodeSigninStart(
  value: unknown,
  method: SigninRequest["method"]
): SigninResult {
  const { step } = backendStep.parse(value)
  const result = resultByMethod[method][step]
  if (result === "passkey_ready")
    return { result, ...passkeyChallenge.parse(value) }
  if (result === "code_required")
    return { result, ...totpChallenge.parse(value) }
  if (result) return { result }
  throw new TypeError("Unexpected Core signin step")
}
