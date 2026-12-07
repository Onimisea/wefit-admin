import { toast, type Id } from "react-toastify"

import {
  authenticatedSignin,
  passkeyAssertion,
  signinResult,
  type SigninCompletion,
  type SigninRequest,
  type SigninResult,
} from "./signin-contract"

const unavailable = "Admin signin is currently unavailable."

// Confirmations use the success toast; setup instructions use the warning toast.
const outcomes: Record<
  Exclude<SigninResult["result"], "passkey_ready">,
  { message: string; confirmed: boolean }
> = {
  code_required: {
    confirmed: true,
    message:
      "Password accepted. Enter the 6-digit code from your authenticator app.",
  },
  setup_passkey: {
    confirmed: false,
    message:
      "No passkey is set up for this email. Sign in with your password and authenticator code, then add a passkey. No account? Contact a super admin.",
  },
  setup_totp: {
    confirmed: false,
    message:
      "No authenticator app is set up for this account. Sign in with your passkey, then add an authenticator app.",
  },
}

// Sign-in refusals the API names, and what to tell the person instead of "unavailable".
const refusalMessages: Record<string, string> = {
  account_not_found:
    "No account uses this email. Ask a super admin for an invitation.",
  incorrect_password: "That password is incorrect. Try again.",
  account_suspended: "This account is suspended. Contact a super admin.",
  account_unavailable:
    "This account can't sign in right now. Contact a super admin.",
  setup_incomplete:
    "This account's setup isn't finished. Use your invitation link to finish it.",
  recovery_in_progress:
    "Account recovery is in progress for this account. Contact a super admin.",
  sign_in_expired: "This sign-in expired. Start again.",
  passkey_not_verified:
    "Your passkey couldn't be verified. Try again or use password + authenticator code.",
  incorrect_code:
    "That authenticator code is incorrect or has expired. Enter your password to try again.",
}

export class SigninResponseError extends Error {
  constructor(
    public status: number,
    public retryAfter: number,
    // Only a code this form has a message for; anything else is dropped.
    public code?: string
  ) {
    super("Signin request failed")
  }
}

async function refusalCode(response: Response) {
  const body: unknown = await response.json().catch(() => undefined)
  const code =
    body && typeof body === "object"
      ? (body as { error?: unknown }).error
      : undefined
  return typeof code === "string" && Object.hasOwn(refusalMessages, code)
    ? code
    : undefined
}

/** Asks the server whether the chosen sign-in method is set up for this account. */
export async function postSignin(
  path: string,
  body: unknown,
  credentials: RequestCredentials
) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(
      path === "/api/signin/invitation" ? 26_000 : 12_000
    ),
    body: JSON.stringify(body),
  })
  if (!response.ok)
    throw new SigninResponseError(
      response.status,
      Number(response.headers.get("Retry-After")),
      await refusalCode(response)
    )
  return response.json() as Promise<unknown>
}

export async function startSignin(body: SigninRequest) {
  return signinResult.parse(await postSignin("/api/signin", body, "omit"))
}

async function completeSignin(body: SigninCompletion) {
  authenticatedSignin.parse(
    await postSignin("/api/signin/complete", body, "same-origin")
  )
}

export function finishTotpSignin(flowId: string, code: string) {
  return completeSignin({ step: "totp", flow_id: flowId, code })
}

class PasskeySigninError extends Error {}

type CompleteSignin = (body: SigninCompletion) => Promise<void>

export async function getPasskeyAssertion(
  challenge: Extract<SigninResult, { result: "passkey_ready" }>
) {
  if (
    typeof globalThis.PublicKeyCredential?.parseRequestOptionsFromJSON !==
    "function"
  )
    throw new PasskeySigninError(
      "This browser can’t open the passkey prompt. Use password + authenticator code."
    )

  const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(
    challenge.public_key
  )
  const credential = await navigator.credentials.get({ publicKey })
  if (!(credential instanceof PublicKeyCredential))
    throw new PasskeySigninError(
      "No passkey was selected. Try again or use password + authenticator code."
    )

  return passkeyAssertion.parse(credential.toJSON())
}

export async function finishPasskeySignin(
  challenge: Extract<SigninResult, { result: "passkey_ready" }>,
  onVerifying: () => void,
  complete: CompleteSignin = completeSignin
) {
  const assertion = await getPasskeyAssertion(challenge)
  onVerifying()
  try {
    await complete({
      step: "passkey",
      flow_id: challenge.flow_id,
      credential: assertion,
    })
  } catch (error) {
    if (
      error instanceof SigninResponseError &&
      [404, 409].includes(error.status)
    )
      throw error
    throw new PasskeySigninError(
      completionErrorMessage(
        error,
        "We couldn’t verify your passkey. Try again or use password + authenticator code."
      )
    )
  }
}

export function passkeySigninErrorMessage(error: unknown) {
  if (error instanceof PasskeySigninError) return error.message
  if (error instanceof DOMException && error.name === "NotAllowedError")
    return "Passkey signin was cancelled or timed out. Try again or use password + authenticator code."
  return signinErrorMessage(error)
}

export function totpSigninErrorMessage(error: unknown) {
  return completionErrorMessage(
    error,
    "The authenticator code was incorrect or the signin expired. Enter your password to try again."
  )
}

function completionErrorMessage(error: unknown, rejectedMessage: string) {
  if (error instanceof SigninResponseError && !error.code) {
    if (error.status === 403) return "This account has no staff access."
    if (error.status === 401) return rejectedMessage
  }
  return signinErrorMessage(error)
}

export function notifySigninResult(
  result: Exclude<SigninResult["result"], "passkey_ready">
) {
  const { message, confirmed } = outcomes[result]
  if (confirmed) toast.success(message, { role: "status" })
  else toast.warning(message)
}

export function signinProgress() {
  let id: Id | undefined

  return {
    show(message: string) {
      if (id === undefined) id = toast.loading(message, { role: "status" })
      // A delayed update can show the toast again after the request ends.
      else toast.update(id, { render: message, delay: null })
    },
    dismiss() {
      if (id !== undefined) toast.dismiss(id)
    },
  }
}

export function signinErrorMessage(error: unknown) {
  if (error instanceof SigninResponseError) {
    const refusal = error.code && refusalMessages[error.code]
    if (refusal) return refusal
    if (error.status === 401) return "The email or password is incorrect."
    if (error.status === 422) return "Check what you entered and try again."
    if (error.status === 429) {
      const seconds = error.retryAfter
      return seconds > 0
        ? `Too many attempts. Try again in ${seconds} seconds.`
        : "Too many attempts. Please wait before trying again."
    }
  }
  return unavailable
}
