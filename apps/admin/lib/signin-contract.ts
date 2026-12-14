import { z } from "zod"

export const workEmail = z
  .string()
  .trim()
  .pipe(z.email({ error: "Enter a valid work email address." }))

// Same limits as the API, which counts characters (code points), so an emoji counts once.
const passwordLength = { min: 8, max: 64 }
const characters = (value: string) => Array.from(value).length

export const signinPassword = z
  .string()
  .min(1, "Enter your password.")
  .refine(
    (value) => characters(value) <= passwordLength.max,
    `Use at most ${passwordLength.max} characters.`
  )

export const chosenPassword = z
  .string()
  .refine(
    (value) =>
      characters(value) >= passwordLength.min &&
      characters(value) <= passwordLength.max &&
      value === value.trim() &&
      [/\p{Lu}/u, /\p{Ll}/u, /\p{N}/u, /[^\p{L}\p{N}]/u].every((kind) =>
        kind.test(value)
      ),
    "Use 8 to 64 characters with an uppercase letter, a lowercase letter, a number and a symbol."
  )

export const signinCode = z
  .string()
  .regex(/^[0-9]{6}$/, "Enter the 6-digit code from your authenticator app.")
export const backupCode = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9]{10}$/, "Enter a 10-character backup code.")

const stepToken = z.string().min(1).max(64)

/** What the sign-in form sends to /api/signin. */
export const signinRequest = z.strictObject({
  email: workEmail,
  password: signinPassword,
})
export type SigninRequest = z.infer<typeof signinRequest>

export const signinStep = z.object({
  next: z.enum(["password_change", "totp", "totp_setup"]),
  step_token: stepToken,
})
export type SigninStep = z.infer<typeof signinStep>

// The code emailed to reset a password: letters and numbers, and case matters.
export const emailedCode = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9]{6}$/, "Enter the 6-character code from the email.")

/** Every later step, sent to /api/signin/complete. */
export const signinCompletion = z.discriminatedUnion("step", [
  z.strictObject({
    step: z.literal("totp"),
    step_token: stepToken,
    code: signinCode,
  }),
  z.strictObject({
    step: z.literal("backup_code"),
    step_token: stepToken,
    code: backupCode,
  }),
  z.strictObject({
    step: z.literal("password"),
    step_token: stepToken,
    password: chosenPassword,
  }),
  z.strictObject({ step: z.literal("setup"), step_token: stepToken }),
  z.strictObject({
    step: z.literal("confirm"),
    step_token: stepToken,
    code: signinCode,
  }),
  z.strictObject({ step: z.literal("forgot"), email: workEmail }),
  z.strictObject({
    step: z.literal("reset"),
    step_token: stepToken,
    code: emailedCode,
    password: chosenPassword,
  }),
])
export type SigninCompletion = z.infer<typeof signinCompletion>

export const authenticatedSignin = z.object({
  result: z.literal("authenticated"),
})
export const authenticatorSetup = z.object({
  secret: z.string().min(16),
  uri: z.string().startsWith("otpauth://"),
})
export const setupDone = z.object({
  result: z.enum(["authenticated", "no_staff_access"]),
  backup_codes: z.array(z.string()).min(1),
})

export const resetStarted = z.object({ step_token: stepToken })
export const resetDone = z.object({ result: z.literal("reset") })
