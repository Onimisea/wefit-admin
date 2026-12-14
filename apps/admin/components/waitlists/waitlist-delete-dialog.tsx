"use client"

import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { buttonColorTransition } from "@workspace/ui/lib/button-variants"
import { cn } from "@workspace/ui/lib/utils"
import { useRef, useState } from "react"

import { PasswordCodeForm } from "@/components/auth/password-code-form"
import { Group, Text } from "@/components/overview/overview-aria"
import { waitlistDeleted, type WaitlistEntry } from "@/lib/waitlist-contract"

import {
  sendWaitlistRequest,
  waitlistIssue,
  waitlistMessage,
} from "./waitlist-client"

const staleEntry = new Set([
  "revision_conflict",
  "revision_required",
  "not_found",
])

export const waitlistDeleteButton = cn(
  buttonColorTransition,
  "focus-visible:wefit-focus! min-h-11 rounded-full border-wefit-coral/45 px-5 font-bold text-wefit-coral no-underline",
  "hover:bg-red-700 hover:text-wefit-white focus:bg-red-700 focus:text-wefit-white dark:hover:bg-red-700 dark:focus:bg-red-700"
)

export function WaitlistDeleteDialog({
  entry,
  close,
  onDeleted,
  onStale,
}: {
  entry: WaitlistEntry
  close: () => void
  onDeleted: (entry: WaitlistEntry) => void
  onStale: (code: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [issue, setIssue] = useState<{ message: string; signIn?: boolean }>()
  const pending = useRef(false)

  async function remove(proof: { password: string; code: string }) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setIssue(undefined)
    try {
      await sendWaitlistRequest(
        {
          action: "delete",
          id: entry.id,
          revision: entry.revision,
          ...proof,
        },
        waitlistDeleted
      )
      onDeleted(entry)
    } catch (error) {
      const code = waitlistIssue(error)
      if (staleEntry.has(code)) onStale(code)
      else
        setIssue({
          message: waitlistMessage(code),
          signIn: code === "session_expired",
        })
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
      onOpenChange={(open) => {
        if (!open && !pending.current) close()
      }}
      className="max-h-[calc(100dvh-2rem)] overflow-auto border border-[#69bc9d66] bg-[#0b3026] p-6 font-sans text-white sm:max-w-md"
    >
      <DialogTitle className="text-xl font-bold">Delete</DialogTitle>
      <DialogDescription className="text-sm [overflow-wrap:anywhere]">
        Permanently delete the waitlist entry for {entry.full_name}. Enter your
        password and a code to confirm.
      </DialogDescription>
      <PasswordCodeForm
        pending={busy}
        submitLabel="Delete"
        onVerify={(proof) => void remove(proof)}
      />
      {issue && (
        <Group className="flex flex-col items-start gap-1">
          <Text role="alert" className="text-[#ffab95]">
            {issue.message}
          </Text>
          {issue.signIn && (
            <LinkButton href="/signin" variant="link">
              Sign in
            </LinkButton>
          )}
        </Group>
      )}
      <Group className="flex flex-wrap justify-end gap-2">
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
