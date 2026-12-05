import { toast } from "react-toastify"

import {
  passkeyAssertion,
  signinResult,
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

class SigninResponseError extends Error {
  constructor(
    public status: number,
    public retryAfter: number
  ) {
    super("Signin request failed")
  }
}

/** Asks the server whether the chosen sign-in method is set up for this account. */
async function postSignin(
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
    signal: AbortSignal.timeout(12_000),
    body: JSON.stringify(body),
  })
  if (!response.ok)
    throw new SigninResponseError(
      response.status,
      Number(response.headers.get("Retry-After"))
    )
  return response.json() as Promise<unknown>
}

export async function startSignin(body: SigninRequest) {
  return signinResult.parse(await postSignin("/api/signin", body, "omit"))
}

class PasskeySigninError extends Error {}

export async function finishPasskeySignin(
  challenge: Extract<SigninResult, { result: "passkey_ready" }>,
  onVerifying: () => void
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

  const assertion = passkeyAssertion.parse(credential.toJSON())
  onVerifying()
  try {
    const result = await postSignin(
      "/api/signin/complete",
      {
        step: "passkey",
        flow_id: challenge.flow_id,
        credential: assertion,
      },
      "same-origin"
    )
    if (
      !result ||
      typeof result !== "object" ||
      !("result" in result) ||
      result.result !== "authenticated"
    )
      throw new PasskeySigninError(unavailable)
  } catch (error) {
    if (error instanceof SigninResponseError && error.status === 403)
      throw new PasskeySigninError("This account has no staff access.")
    if (error instanceof SigninResponseError && error.status === 401)
      throw new PasskeySigninError(
        "We couldn’t verify your passkey. Try again or use password + authenticator code."
      )
    throw error
  }
}

export function passkeySigninErrorMessage(error: unknown) {
  if (error instanceof PasskeySigninError) return error.message
  if (error instanceof DOMException && error.name === "NotAllowedError")
    return "Passkey signin was cancelled or timed out. Try again or use password + authenticator code."
  return signinErrorMessage(error)
}

export function notifySigninResult(
  result: Exclude<SigninResult["result"], "passkey_ready">
) {
  const { message, confirmed } = outcomes[result]
  if (confirmed) toast.success(message, { role: "status" })
  else toast.warning(message)
}

// The API can't issue a dashboard session yet, so the code step stops here.
export function notifyCodeStepUnavailable() {
  toast.warning(
    "Finishing sign-in with your authenticator code isn’t available in the dashboard yet."
  )
}

export function signinErrorMessage(error: unknown) {
  if (error instanceof SigninResponseError) {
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
