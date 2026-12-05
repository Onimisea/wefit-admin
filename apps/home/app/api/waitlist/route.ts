import { postWaitlist } from "@/lib/server/api"
import { waitlistPost } from "@/lib/server/waitlist-route"
import { joinRequest, waitlistReceipt } from "@/lib/waitlist-contract"

export const POST = waitlistPost(joinRequest, 201, (body, signal) =>
  postWaitlist(
    "/v1/waitlist",
    body,
    201,
    waitlistReceipt(body.full_name),
    signal
  )
)
