"use client"

import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { PillFormSubmit } from "@workspace/ui/components/pill-form-controls"
import { useRef, useState } from "react"
import { Form } from "react-aria-components"

import { PasswordCodeForm } from "@/components/auth/password-code-form"
import { Group, Text } from "@/components/overview/overview-aria"
import {
  userChanged,
  type UserAccount,
  type UserAction,
  type UserRequest,
} from "@/lib/users-contract"

import { sendUserRequest, usersIssue, usersMessage } from "./users-client"

export const userActionCopy = {
  sign_out: {
    label: "Sign out everywhere",
    description: "End all active sessions for",
    done: "Signed out on all devices.",
  },
  suspend: {
    label: "Suspend",
    description: "Suspend access for",
    done: "Account suspended.",
  },
  reactivate: {
    label: "Reactivate",
    description: "Restore access for",
    done: "Account reactivated.",
  },
  reset_authenticator: {
    label: "Reset authenticator",
    description: "Reset the authenticator for",
    done: "Authenticator reset.",
  },
  give_staff_admin: {
    label: "Make staff admin",
    description: "Give the staff admin role to",
    done: "Staff admin role granted.",
  },
  remove_staff_admin: {
    label: "Remove staff admin",
    description: "Remove the staff admin role from",
    done: "Staff admin role removed.",
  },
  remove_super_admin: {
    label: "Remove super admin",
    description: "Remove the super admin role from",
    done: "Super admin role removed.",
  },
  delete: {
    label: "Delete",
    description: "Permanently delete the account for",
    done: "Account deleted.",
  },
} satisfies Record<
  UserAction,
  { label: string; description: string; done: string }
>

const stale = new Set(["not_found", "account_deceased", "record_damaged"])
// Removing a role offboards someone. It does not delete them.
const offboarded = " Their sessions end at once and the account is kept."
const notes: Partial<Record<UserAction, string>> = {
  remove_staff_admin: offboarded,
  remove_super_admin: offboarded,
}
export type PendingUserAction = { account: UserAccount; action: UserAction }

export function UserActionDialog({
  target,
  close,
  completed,
  refreshStale,
}: {
  target: PendingUserAction
  close: () => void
  completed: (target: PendingUserAction) => void
  refreshStale: () => void
}) {
  const { account, action } = target
  const copy = userActionCopy[action]
  const isDelete = action === "delete"
  const [verify, setVerify] = useState(false)
  const [issue, setIssue] = useState<string>()
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)

  async function submit(input: Exclude<UserRequest, { action: "list" }>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setIssue(undefined)
    try {
      await sendUserRequest(input, userChanged)
      completed(target)
    } catch (error) {
      const code = usersIssue(error)
      setIssue(code)
      if (code === "verification_required") setVerify(true)
      if (stale.has(code)) refreshStale()
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return (
    <Dialog
      isOpen
      isDismissable={!busy}
      isKeyboardDismissDisabled={busy}
      showCloseButton={false}
      onOpenChange={() => {
        if (!pending.current) close()
      }}
      className="max-h-[calc(100dvh-2rem)] overflow-auto border border-[#69bc9d66] bg-[#0b3026] p-6 font-sans text-white sm:max-w-md"
    >
      <DialogTitle className="text-xl font-bold">{copy.label}</DialogTitle>
      <DialogDescription className="text-sm wrap-anywhere">
        {copy.description} {account.email}.{notes[action]}
        {isDelete &&
          " Their waitlist entry is removed too. This cannot be undone. Enter your password and a code to confirm."}
      </DialogDescription>
      {isDelete || verify ? (
        <PasswordCodeForm
          pending={busy}
          submitLabel={copy.label}
          onVerify={(proof) => void submit({ action, id: account.id, proof })}
        />
      ) : (
        <Form
          className="flex flex-col"
          onSubmit={(event) => {
            event.preventDefault()
            void submit({ action, id: account.id })
          }}
        >
          <PillFormSubmit isPending={busy}>{copy.label}</PillFormSubmit>
        </Form>
      )}
      {issue && (
        <Group className="flex flex-col items-start gap-1">
          <Text role="alert" className="text-wefit-coral">
            {usersMessage(issue)}
          </Text>
          {issue === "session_expired" && (
            <LinkButton href="/signin" variant="link">
              Sign in
            </LinkButton>
          )}
        </Group>
      )}
      <Group className="flex justify-end">
        <Button
          variant="ghost"
          onPress={close}
          isDisabled={busy}
          className="min-h-11"
        >
          Cancel
        </Button>
      </Group>
    </Dialog>
  )
}
