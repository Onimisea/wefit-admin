import { BackendError, requestBackend } from "@workspace/api/server"
import { redirect } from "next/navigation"

import { overviewResponse, type OverviewPeriod } from "../overview-contract"
import { dashboardHeaders } from "./admin-session"

export async function getOverview(
  handle: string,
  waitlistPeriod: OverviewPeriod,
  membersPeriod: OverviewPeriod
) {
  const headers = dashboardHeaders()
  if (!headers) return null

  const query = new URLSearchParams({
    waitlist_period: waitlistPeriod,
    members_period: membersPeriod,
  })
  try {
    const { data } = await requestBackend(`/v1/overview?${query}`, {
      headers: { ...headers, Authorization: "WebSession " + handle },
      decode: (value) => overviewResponse.parse(value),
    })
    return data
  } catch (error) {
    if (error instanceof BackendError && error.status === 401)
      redirect("/signin")
    return null
  }
}
