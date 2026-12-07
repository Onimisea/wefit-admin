import { BackendError, requestBackend } from "@workspace/api/server"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"

import { flowHandle } from "../signin-contract"
import { adminSessionCookie, dashboardHeaders } from "./admin-session"

const viewerStatus = z.object({
  staff: z.boolean(),
  viewer: z
    .object({
      user_id: z.uuid(),
      email: z.email(),
      role: z.string().min(1),
    })
    .optional(),
})

export async function requireAdminHandle() {
  const handle = (await cookies()).get(adminSessionCookie)?.value
  const result = flowHandle.safeParse(handle)
  if (!result.success) redirect("/signin")
  return result.data
}

export async function getAdminViewer(handle: string) {
  const headers = dashboardHeaders()
  if (!headers) return undefined

  try {
    const { data } = await requestBackend(
      "/v1/auth/web-session?include_viewer=true",
      {
        headers: { ...headers, Authorization: "WebSession " + handle },
        decode: (value) => viewerStatus.parse(value),
      }
    )
    return data.staff ? data.viewer : undefined
  } catch (error) {
    if (error instanceof BackendError && error.status === 401)
      redirect("/signin")
    return undefined
  }
}

export type AdminViewer = Awaited<ReturnType<typeof getAdminViewer>>
