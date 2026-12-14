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
import { Textarea } from "@workspace/ui/components/textarea"
import { cn } from "@workspace/ui/lib/utils"
import { useRef, useState, type FormEvent } from "react"
import { Form, TextField } from "react-aria-components"

import { Group, Text } from "@/components/overview/overview-aria"
import { waitlistEntry, type WaitlistEntry } from "@/lib/waitlist-contract"

import {
  sendWaitlistRequest,
  waitlistIssue,
  waitlistMessage,
} from "./waitlist-client"

const stale = new Set(["revision_conflict", "revision_required", "not_found"])

export function WaitlistCorrectionDialog({
  entry,
  close,
  onCorrected,
  onStale,
}: {
  entry: WaitlistEntry
  close: () => void
  onCorrected: (updated: WaitlistEntry) => void
  onStale: (code: string) => void
}) {
  const [busy, setBusy] = useState(false)
  const [issue, setIssue] = useState<{ message: string; signIn?: boolean }>()
  const pending = useRef(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const full_name = String(form.get("full_name")).trim()
    const wellness_goal = String(form.get("wellness_goal")).trim()
    // Only what was changed is sent, so the record says what was really corrected.
    const change = {
      ...(full_name !== entry.full_name && { full_name }),
      ...(wellness_goal !== entry.wellness_goal && { wellness_goal }),
    }
    if (!Object.keys(change).length) return close()
    pending.current = true
    setBusy(true)
    setIssue(undefined)
    try {
      onCorrected(
        await sendWaitlistRequest(
          {
            action: "patch",
            id: entry.id,
            revision: entry.revision,
            change,
          },
          waitlistEntry
        )
      )
    } catch (error) {
      const code = waitlistIssue(error)
      if (stale.has(code)) onStale(code)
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
      onOpenChange={() => {
        if (!pending.current) close()
      }}
      className="max-h-[calc(100dvh-2rem)] overflow-auto border border-[#69bc9d66] bg-[#0b3026] p-6 font-sans text-white sm:max-w-md"
    >
      <DialogTitle className="text-xl font-bold">
        Correct this entry
      </DialogTitle>
      <Text elementType="p" className="text-sm">
        First and last name, 3 to 64 letters each. The correction is recorded.
      </Text>
      <Form
        onSubmit={(event) => void submit(event)}
        className="flex flex-col gap-4"
      >
        <TextField name="full_name" defaultValue={entry.full_name} isRequired>
          <Field>
            <FieldLabel
              className={cn(pillFieldLabelClassName, "mx-0 text-left")}
            >
              Full name
            </FieldLabel>
            <FieldContent className={pillFieldClassName}>
              <Input
                className={pillInputClassName}
                autoComplete="off"
                maxLength={256}
              />
            </FieldContent>
          </Field>
        </TextField>
        <TextField
          name="wellness_goal"
          defaultValue={entry.wellness_goal}
          isRequired
        >
          <Field>
            <FieldLabel
              className={cn(pillFieldLabelClassName, "mx-0 text-left")}
            >
              Wellness goal
            </FieldLabel>
            <FieldContent
              className={cn(pillFieldClassName, "mobile-xl:rounded-[1.75rem]")}
            >
              <Textarea
                className={cn(
                  pillInputClassName,
                  "field-sizing-fixed h-28 resize-none rounded-[1.5rem] py-3"
                )}
                maxLength={2048}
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
          <PillFormSubmit isPending={busy}>Save changes</PillFormSubmit>
        </Group>
      </Form>
    </Dialog>
  )
}
