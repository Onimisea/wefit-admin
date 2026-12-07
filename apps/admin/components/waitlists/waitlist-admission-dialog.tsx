"use client"

import { Button, LinkButton } from "@workspace/ui/components/button"
import { Dialog, DialogTitle } from "@workspace/ui/components/dialog"
import { Field, FieldContent, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  PillFormSubmit,
  pillFieldClassName,
  pillFieldLabelClassName,
  pillInputClassName,
} from "@workspace/ui/components/pill-form-controls"
import { cn } from "@workspace/ui/lib/utils"
import { useState, type FormEvent } from "react"
import { Form, TextField } from "react-aria-components"

import { Group, Text } from "@/components/overview/overview-aria"
import { waitlistEntry, type WaitlistEntry } from "@/lib/waitlist-contract"

import {
  sendWaitlistRequest,
  waitlistIssue,
  waitlistMessage,
} from "./waitlist-client"

export function WaitlistAdmissionDialog({
  entry,
  close,
  onAdmitted,
  onStale,
}: {
  entry: WaitlistEntry
  close: () => void
  onAdmitted: (updated: WaitlistEntry) => void
  onStale: (code: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [issue, setIssue] = useState<{ message: string; signIn?: boolean }>()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return

    const form = new FormData(event.currentTarget)
    const number = String(form.get("phone")).trim().replace(/[ -]/g, "")
    if (number !== entry.whatsapp_number) {
      setIssue({ message: "The WhatsApp number doesn’t match this entry." })
      return
    }

    setIssue(undefined)
    setBusy(true)
    try {
      const updated = await sendWaitlistRequest(
        {
          action: "patch",
          id: entry.id,
          revision: entry.revision,
          change: { status: "joined_group" },
        },
        waitlistEntry
      )
      onAdmitted(updated)
    } catch (error) {
      const code = waitlistIssue(error)
      if (
        code === "revision_conflict" ||
        code === "revision_required" ||
        code === "not_found" ||
        code === "reauthentication_required"
      ) {
        onStale(code)
      } else {
        setIssue({
          message: waitlistMessage(code),
          signIn: code === "session_expired",
        })
      }
    } finally {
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
        if (!open && !busy) close()
      }}
      className="max-h-[calc(100dvh-2rem)] overflow-auto border border-[#69bc9d66] bg-[#0b3026] p-6 font-sans text-white sm:max-w-md"
    >
      <DialogTitle className="text-xl font-bold">Mark as joined</DialogTitle>
      <Text elementType="p" className="text-sm [overflow-wrap:anywhere]">
        Confirm the full international WhatsApp number from the group before
        marking this entry as joined.
      </Text>
      <Form
        onSubmit={(event) => void submit(event)}
        className="flex flex-col gap-4"
      >
        <TextField name="phone" isRequired>
          <Field>
            <FieldLabel
              className={cn(pillFieldLabelClassName, "mx-0 text-left")}
            >
              Full WhatsApp number
            </FieldLabel>
            <FieldContent className={pillFieldClassName}>
              <Input
                className={pillInputClassName}
                type="tel"
                autoComplete="off"
                maxLength={64}
                placeholder="+234…"
              />
            </FieldContent>
          </Field>
        </TextField>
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
          <PillFormSubmit isDisabled={busy}>
            {busy ? "Please wait…" : "Mark as joined"}
          </PillFormSubmit>
        </Group>
      </Form>
    </Dialog>
  )
}
