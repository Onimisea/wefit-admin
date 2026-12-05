import type { z } from "zod"

import {
  enrollmentAnswer,
  enrollmentDone,
  enrollmentPrompt,
  invitationDetails,
  type EnrollmentMethod,
  type InvitationRequest,
} from "./invitation-contract"
import {
  postSignin,
  SigninResponseError,
  signinErrorMessage,
} from "./signin-client"
import {
  authenticatedSignin,
  signinResult,
  type SigninCompletion,
  type SigninRequest,
} from "./signin-contract"

function exchange(body: InvitationRequest) {
  return postSignin("/api/signin/invitation", body, "omit")
}

export async function validateInvitation(token: string) {
  return invitationDetails.parse(await exchange({ action: "validate", token }))
}

export function invitationUnavailable(error: unknown) {
  return (
    error instanceof SigninResponseError && [404, 409].includes(error.status)
  )
}

export function invitationSetupError(error: unknown) {
  if (error instanceof DOMException && error.name === "NotAllowedError")
    return "Passkey setup was cancelled or timed out. Try again or use an authenticator app."
  if (error instanceof SigninResponseError && error.status === 401)
    return "We couldn’t verify your setup. Start again to get a fresh challenge."
  return signinErrorMessage(error)
}

export async function startInviteEnrollment(
  continuation: string,
  method: EnrollmentMethod
) {
  return enrollmentPrompt.parse(
    await exchange({ action: "enroll", continuation, method })
  )
}

export async function completeInviteEnrollment(
  continuation: string,
  answer: z.infer<typeof enrollmentAnswer>
) {
  enrollmentDone.parse(
    await exchange({ action: "enroll_complete", continuation, answer })
  )
}

export async function createInvitePasskey(
  prompt: Extract<z.infer<typeof enrollmentPrompt>, { step: "create_passkey" }>
) {
  if (
    typeof globalThis.PublicKeyCredential?.parseCreationOptionsFromJSON !==
    "function"
  )
    throw new DOMException("", "NotAllowedError")

  const publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(
    prompt.public_key
  )
  const credential = await navigator.credentials.create({ publicKey })
  if (!(credential instanceof PublicKeyCredential))
    throw new DOMException("", "NotAllowedError")

  return enrollmentAnswer.parse({
    method: "passkey",
    flow_id: prompt.flow_id,
    credential: credential.toJSON(),
  })
}

export async function startInviteSignin(
  continuation: string,
  signin: SigninRequest
) {
  return signinResult.parse(
    await exchange({ action: "signin", continuation, signin })
  )
}

export async function completeInviteSignin(
  continuation: string,
  token: string,
  answer: SigninCompletion
) {
  const result = await postSignin(
    "/api/signin/invitation",
    { action: "signin_complete", continuation, token, answer },
    "same-origin"
  )
  authenticatedSignin.parse(result)
}
