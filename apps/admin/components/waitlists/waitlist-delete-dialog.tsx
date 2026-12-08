"use client"

import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Field, FieldContent, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  PillPrimaryAction,
  pillFieldClassName,
  pillFieldLabelClassName,
  pillInputClassName,
} from "@workspace/ui/components/pill-form-controls"
import { buttonColorTransition } from "@workspace/ui/lib/button-variants"
import { cn } from "@workspace/ui/lib/utils"
import { useRef, useState, type FormEvent } from "react"
import { Form, TextField } from "react-aria-components"
import { z } from "zod"

import { Group, Text } from "@/components/overview/overview-aria"
import {
  getPasskeyAssertion,
  passkeySigninErrorMessage,
} from "@/lib/signin-client"
import {
  waitlistCodeStepUp,
  waitlistStepUp,
  type WaitlistEntry,
  type WaitlistRequest,
} from "@/lib/waitlist-contract"

import {
  sendWaitlistRequest,
  waitlistIssue,
  waitlistMessage,
} from "./waitlist-client"

type DeleteStart = Extract<WaitlistRequest, { action: "start_delete" }>
type DeleteAnswer = Extract<
  WaitlistRequest,
  { action: "confirm_delete" }
>["answer"]

const deleteResult = z.union([
  z.object({ deleted: z.literal(true) }),
  waitlistCodeStepUp,
])
const staleEntry = new Set([
  "revision_conflict",
  "revision_required",
  "not_found",
  "reauthentication_required",
])

export const waitlistDeleteButton = cn(
  buttonColorTransition,
  "focus-visible:wefit-focus! min-h-11 rounded-full border-wefit-coral/45 px-5 font-bold text-wefit-coral no-underline hover:text-wefit-coral"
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
  const [verification, setVerification] =
    useState<z.infer<typeof waitlistCodeStepUp>>()
  const [busy, setBusy] = useState(false)
  const [issue, setIssue] = useState<{ message: string; signIn?: boolean }>()
  const pending = useRef(false)

  async function run(work: () => Promise<void>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setIssue(undefined)
    try {
      await work()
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

  async function finish(answer: DeleteAnswer) {
    const result = await sendWaitlistRequest(
      {
        action: "confirm_delete",
        id: entry.id,
        revision: entry.revision,
        answer,
      },
      deleteResult
    )
    if ("deleted" in result) onDeleted(entry)
    else setVerification(result)
  }

  function start(method: DeleteStart["method"]) {
    void run(async () => {
      const step = await sendWaitlistRequest(
        { action: "start_delete", id: entry.id, method },
        waitlistStepUp
      )
      if (step.step !== "assert_passkey") {
        setVerification(step)
        return
      }
      const credential = await getPasskeyAssertion({
        ...step,
        result: "passkey_ready",
      }).catch((error: unknown) => {
        setIssue({ message: passkeySigninErrorMessage(error) })
      })
      if (credential)
        await finish({ step: "passkey", flow_id: step.flow_id, credential })
    })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!verification) return
    const form = new FormData(event.currentTarget)
    const { flow_id, step } = verification
    const answer =
      step === "password"
        ? { step, flow_id, password: String(form.get("password")) }
        : { step, flow_id, code: String(form.get("code")) }
    void run(() => finish(answer))
  }

  const password = verification?.step === "password"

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
        Permanently delete the waitlist entry for {entry.full_name}. Verify your
        identity to confirm.
      </DialogDescription>
      <Form onSubmit={submit} className="flex flex-col gap-4">
        {verification ? (
          <TextField
            key={verification.step}
            name={password ? "password" : "code"}
            isRequired
          >
            <Field>
              <FieldLabel
                className={cn(pillFieldLabelClassName, "mx-0 text-left")}
              >
                {password ? "Password" : "Authenticator code"}
              </FieldLabel>
              <FieldContent className={pillFieldClassName}>
                {password ? (
                  <Input
                    className={pillInputClassName}
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter password"
                  />
                ) : (
                  <Input
                    className={pillInputClassName}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    placeholder="Enter code"
                  />
                )}
              </FieldContent>
            </Field>
          </TextField>
        ) : (
          <Group className="grid gap-2">
            <PillPrimaryAction
              onPress={() => start("passkey")}
              isDisabled={busy}
            >
              Verify with passkey
            </PillPrimaryAction>
            <Button
              variant="lime-outline"
              onPress={() => start("password_totp")}
              isDisabled={busy}
              className="min-h-11 rounded-full"
            >
              Use password + authenticator
            </Button>
          </Group>
        )}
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
          {verification && (
            <Button
              type="submit"
              variant="destructive"
              isDisabled={busy}
              className={waitlistDeleteButton}
            >
              {password ? "Continue" : "Delete"}
            </Button>
          )}
        </Group>
      </Form>
    </Dialog>
  )
}
