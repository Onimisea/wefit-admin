import { cookies } from "next/headers"

import { adminSessionCookie, sessionToken } from "@/lib/server/admin-session"
import { getOverview } from "@/lib/server/overview"
import { json, readSigninRequest } from "@/lib/server/signin-http"
import { getUsersPage } from "@/lib/server/users"
import { getWaitlistPage } from "@/lib/server/waitlists"
import { viewRequest } from "@/lib/view-contract"

// The pages are drawn from reads that are not recorded, as they are repeated by themselves.
// This is the one read, made when a person opens the page, that is.
const look = {
  overview: (token: string) => getOverview(token, "daily", "daily", false),
  users: (token: string) => getUsersPage(token),
  waitlists: (token: string) => getWaitlistPage(token),
}

export async function POST(request: Request) {
  const body = await readSigninRequest(request, 1024)
  if (body instanceof Response) return body

  const input = viewRequest.safeParse(body)
  if (!input.success) return json({ error: "invalid_request" }, 422)

  const token = sessionToken.safeParse(
    (await cookies()).get(adminSessionCookie)?.value
  )
  if (!token.success) return json({ error: "session_expired" }, 401)

  try {
    await look[input.data.page](token.data)
    return json({ viewed: true }, 200)
  } catch {
    return json({ error: "unavailable" }, 503)
  }
}
