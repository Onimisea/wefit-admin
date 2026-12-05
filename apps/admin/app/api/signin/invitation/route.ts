import { BackendError, requestBackend } from "@workspace/api/server"
import { z } from "zod"

import {
  enrollmentDone,
  enrollmentPrompt,
  invitationDetails,
  invitationRequest,
} from "@/lib/invitation-contract"
import {
  completeAdminSession,
  dashboardHeaders,
  webSession,
} from "@/lib/server/admin-session"
import {
  json,
  readSigninRequest,
  signinBackendError,
} from "@/lib/server/signin-http"
import { decodeSigninStart, flowHandle } from "@/lib/signin-contract"

const acceptanceResponse = z.object({})
const invitationSession = webSession.extend({ csrf_token: flowHandle })

export async function POST(request: Request) {
  const body = await readSigninRequest(request, 64 * 1024)
  if (body instanceof Response) return body
  const input = invitationRequest.safeParse(body)
  if (!input.success) return json({ error: "invalid_request" }, 422)

  const headers = dashboardHeaders()
  if (!headers) return json({ error: "unavailable" }, 503)

  const step = input.data
  const options = { method: "POST" as const, headers, signal: request.signal }

  try {
    switch (step.action) {
      case "validate": {
        const { data } = await requestBackend("/v1/staff/invites/onboarding", {
          ...options,
          body: { token: step.token },
          decode: (value) => invitationDetails.parse(value),
        })
        return json(data, 200)
      }
      case "enroll": {
        const { data } = await requestBackend("/v1/auth/mfa/enrollments", {
          ...options,
          body: {
            source: "invite",
            method: step.method,
            continuation: step.continuation,
          },
          decode: (value) => enrollmentPrompt.parse(value),
        })
        return json(data, 200)
      }
      case "enroll_complete": {
        const { data } = await requestBackend(
          "/v1/auth/mfa/enrollments/complete",
          {
            ...options,
            body: {
              ...step.answer,
              invitation_continuation: step.continuation,
            },
            decode: (value) => enrollmentDone.parse(value),
          }
        )
        return json(data, 200)
      }
      case "signin": {
        const { data } = await requestBackend("/v1/auth/signin", {
          ...options,
          body: {
            ...step.signin,
            client: "web",
            invitation_continuation: step.continuation,
          },
          decode: (value) => decodeSigninStart(value, step.signin.method),
        })
        return json(data, 200)
      }
      case "signin_complete": {
        const { data } = await requestBackend("/v1/auth/signin/complete", {
          ...options,
          body: {
            ...step.answer,
            client: "web",
            invitation_continuation: step.continuation,
          },
          decode: (value) => invitationSession.parse(value),
        })
        if (data.expires_at <= Math.floor(Date.now() / 1000))
          return json({ error: "rejected" }, 401)

        await requestBackend("/v1/staff/invites/accept", {
          ...options,
          headers: {
            ...headers,
            Authorization: "WebSession " + data.web_session,
            "X-CSRF-Token": data.csrf_token,
          },
          body: { token: step.token },
          decode: (value) => acceptanceResponse.parse(value),
        })
        return await completeAdminSession(data)
      }
    }
  } catch (error) {
    if (error instanceof BackendError) {
      if (error.status === 404) return json({ error: "invite_invalid" }, 404)
      if (error.status === 409)
        return json({ error: "invite_role_changed" }, 409)
    }
    return signinBackendError(error)
  }
}
