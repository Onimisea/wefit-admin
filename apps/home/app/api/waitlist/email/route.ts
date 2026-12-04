import { postWaitlist } from "@/lib/server/api"
import { waitlistPost } from "@/lib/server/waitlist-route"
import { emailChallenge, emailRequest } from "@/lib/waitlist-contract"

export const POST = waitlistPost(emailRequest, 202, (body, signal) =>
  postWaitlist("/v1/waitlist/verify/email", body, 202, emailChallenge, signal)
)
