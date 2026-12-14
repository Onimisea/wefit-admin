import type { components } from "@workspace/api/waitlist-contract"
import { z } from "zod"

const emailPattern =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i
const token = z.string().regex(/^[A-Za-z0-9_-]{43}$/)
const emailAddress = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .max(254, "Enter a valid email address.")
  .regex(emailPattern, "Enter a valid email address.")
  .refine((value) => value.indexOf("@") <= 64, "Enter a valid email address.")

export const emailForm = z.object({ email: emailAddress })
export const emailRequest = z.strictObject({
  email: emailAddress,
  challenge_id: token.optional(),
}) satisfies z.ZodType<components["schemas"]["StartEmailRequest"]>
export const emailChallenge = z.object({
  challenge_id: token,
}) satisfies z.ZodType<components["schemas"]["EmailChallenge"]>

export const codeForm = z.object({
  // Case matters, so it is sent as typed.
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{6}$/, "Enter the 6-character code."),
})
export const verifyRequest = z.strictObject({
  challenge_id: token,
  ...codeForm.shape,
}) satisfies z.ZodType<components["schemas"]["VerifyEmailRequest"]>
export const emailProof = z.object({
  email_verification_token: token,
}) satisfies z.ZodType<components["schemas"]["EmailProofResponse"]>

export const detailsForm = z.object({
  whatsapp_number: z
    .string()
    .trim()
    .max(64)
    .regex(
      /^\+[1-9]\d*(?:[ -]\d+)*$/,
      "Enter your WhatsApp number with its country code."
    ),
  full_name: z
    .string()
    .trim()
    .normalize()
    // Tone marks, as in "Adéọ̀ṣun", follow a letter and are not counted.
    .regex(
      /^(?:\p{L}\p{M}*){3,64} (?:\p{L}\p{M}*){3,64}$/u,
      "Enter two names, each with 3 to 64 letters."
    ),
  wellness_goal: z
    .string()
    .trim()
    .min(1, "Enter a wellness goal.")
    .max(2048)
    .refine(
      (value) => [...value.normalize()].length <= 500,
      "Use at most 500 characters."
    ),
})
export const joinRequest = z.strictObject({
  email_verification_token: token,
  ...detailsForm.shape,
}) satisfies z.ZodType<components["schemas"]["CreateWaitlistRequest"]>

const whatsappLink = (fullName: string) =>
  z.string().refine((value) => {
    const url = URL.parse(value)
    return (
      url?.origin === "https://wa.me" &&
      !url.username &&
      !url.password &&
      !url.hash &&
      /^\/[1-9]\d{1,14}$/.test(url.pathname) &&
      url.searchParams.size === 1 &&
      url.searchParams.get("text") ===
        `Hello, I'm ${fullName}. Please add me to the WeFit waitlist group.`
    )
  })
export const waitlistReceipt = (fullName: string) =>
  z.object({
    id: z.uuidv7(),
    status: z.enum(["confirmed", "joined_group"]),
    whatsapp_url: whatsappLink(fullName),
  }) satisfies z.ZodType<components["schemas"]["CreateWaitlistResponse"]>

export const duplicateMessage =
  "Congratulations, you are already in the waitlist"
