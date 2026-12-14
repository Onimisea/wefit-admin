import { useEffect, useRef, useState } from "react"

import { useRealtimeChange } from "@/components/realtime/realtime-provider"
import { sendUserRequest } from "@/components/users/users-client"
import { invitationsPage } from "@/lib/admins-contract"
import { usersPage } from "@/lib/users-contract"

import { sendAdminRequest } from "./admins-client"

type Directory = {
  staffAdmins?: number
  superAdmins?: number
  pending?: number
  invitations?: number
  emails: Map<string, string>
}

/**
 * The counts the page shows, and the staff's emails: the audit log names people only by ID.
 */
export function useStaffDirectory(superAdmin: boolean) {
  const [directory, setDirectory] = useState<Directory>({ emails: new Map() })
  const mounted = useRef(true)

  async function load() {
    const staff = (role: "staff_admin" | "super_admin") =>
      sendUserRequest(
        { action: "list", role, limit: 100, background: true },
        usersPage
      ).catch(() => undefined)
    const invited = (status?: "pending") =>
      superAdmin
        ? sendAdminRequest(
            { action: "invitations", status, background: true },
            invitationsPage
          ).catch(() => undefined)
        : Promise.resolve(undefined)
    const [admins, supers, pending, all] = await Promise.all([
      staff("staff_admin"),
      staff("super_admin"),
      invited("pending"),
      invited(),
    ])
    if (!mounted.current) return
    setDirectory({
      staffAdmins: admins?.pagination.total,
      superAdmins: supers?.pagination.total,
      pending: pending?.pagination.total,
      invitations: all?.pagination.total,
      emails: new Map(
        [...(admins?.items ?? []), ...(supers?.items ?? [])].map(
          ({ id, email }) => [id, email]
        )
      ),
    })
  }

  const first = useRef(() => void load())
  useEffect(() => {
    mounted.current = true
    first.current()
    return () => {
      mounted.current = false
    }
  }, [])
  useRealtimeChange(() => void load(), ["admins", "users"])

  return { ...directory, refresh: () => void load() }
}

export type StaffDirectory = ReturnType<typeof useStaffDirectory>
