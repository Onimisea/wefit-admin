import { BackendError, requestBackend } from "@workspace/api/server"
import { redirect } from "next/navigation"

import { overviewResponse, type OverviewPeriod } from "../overview-contract"
import { reading } from "./admin-session"

export async function getOverview(
  token: string,
  waitlistPeriod: OverviewPeriod,
  membersPeriod: OverviewPeriod,
  // Every page's header reads these numbers, so only a look at the overview is recorded.
  own = true
) {
  const query = new URLSearchParams({
    waitlist_period: waitlistPeriod,
    users_period: membersPeriod,
  })
  try {
    const { data } = await requestBackend(`/v1/overview?${query}`, {
      headers: reading(token, own),
      decode: (value) => overviewResponse.parse(value),
    })
    return data
  } catch (error) {
    if (error instanceof BackendError && error.status === 401)
      redirect("/signin")
    return null
  }
}
