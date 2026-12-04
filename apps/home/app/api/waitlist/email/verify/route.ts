import { postWaitlist } from "@/lib/server/api"
import { waitlistPost } from "@/lib/server/waitlist-route"
import { emailProof, verifyRequest } from "@/lib/waitlist-contract"

export const POST = waitlistPost(verifyRequest, 200, (body, signal) =>
  postWaitlist(
    "/v1/waitlist/verify/email/verify",
    body,
    200,
    emailProof,
    signal
  )
)
