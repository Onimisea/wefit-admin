import { BackendError } from "@workspace/api/server"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import {
  adminSessionCookie,
  getMe,
  isStaff,
  sessionToken,
} from "./admin-session"

export async function requireAdminHandle() {
  const token = (await cookies()).get(adminSessionCookie)?.value
  const result = sessionToken.safeParse(token)
  if (!result.success) redirect("/signin")
  return result.data
}

export async function getAdminViewer(token: string) {
  try {
    const me = await getMe(token)
    if (!isStaff(me.roles)) return undefined
    return {
      user_id: me.id,
      email: me.email,
      role: me.roles.includes("super_admin") ? "Super Admin" : "Staff Admin",
      permissions: me.permissions,
      status: me.status,
      created_at: me.created_at,
    }
  } catch (error) {
    if (error instanceof BackendError && error.status === 401)
      redirect("/signin")
    return undefined
  }
}

export type AdminViewer = Awaited<ReturnType<typeof getAdminViewer>>
