"use client"

import { Button, LinkButton } from "@workspace/ui/components/button"
import { Dialog, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { cn } from "@workspace/ui/lib/utils"
import { Form, Label, TextField } from "react-aria-components"
import { useState, type FormEvent } from "react"
import { z } from "zod"

import { Group, Text } from "@/components/overview/overview-aria"
import {
  getPasskeyAssertion,
  passkeySigninErrorMessage,
} from "@/lib/signin-client"
import {
  waitlistEntry,
  waitlistStepUp,
  type WaitlistEntry,
  type WaitlistRequest,
} from "@/lib/waitlist-contract"

import type { EntryAction } from "./waitlist-entry"
import {
  sendWaitlistRequest,
  waitlistIssue,
  waitlistMessage,
} from "./waitlist-client"
import { waitlistInput, waitlistPrimary } from "./waitlist-styles"

type StepUp = z.infer<typeof waitlistStepUp>
type DeleteAnswer = Extract<
  WaitlistRequest,
  { action: "confirm_delete" }
>["answer"]

const deleteResult = z.union([
  waitlistStepUp,
  z.object({ deleted: z.literal(true) }),
])
const titles = {
  admit: "Mark as joined",
  edit: "Edit details",
  delete: "Delete entry",
}

export function WaitlistActionDialog({
  action,
  entry,
  close,
  onUpdated,
  onStale,
}: {
  action: EntryAction
  entry: WaitlistEntry
  close: () => void
  onUpdated: (updated: WaitlistEntry | null) => void
  onStale: (code: string) => void
}) {
  const [verification, setVerification] = useState<StepUp>()
  const [busy, setBusy] = useState(false)
  const [issue, setIssue] = useState<{ message: string; signIn?: boolean }>()

  async function run(work: () => Promise<void>) {
    setIssue(undefined)
    setBusy(true)
    try {
      await work()
    } catch (error) {
      const code = waitlistIssue(error)
      if (code === "revision_conflict" || code === "not_found") onStale(code)
      else
        setIssue({
          message: waitlistMessage(code),
          signIn:
            code === "session_expired" || code === "reauthentication_required",
        })
    } finally {
      setBusy(false)
    }
  }

  async function finishDelete(answer: DeleteAnswer) {
    const result = await sendWaitlistRequest(
      {
        action: "confirm_delete",
        id: entry.id,
        revision: entry.revision,
        answer,
      },
      deleteResult
    )
    if ("deleted" in result) onUpdated(null)
    else setVerification(result)
  }

  function startDelete(method: "passkey" | "password_totp") {
    void run(async () => {
      const step = await sendWaitlistRequest(
        { action: "start_delete", id: entry.id, method },
        waitlistStepUp
      )
      if (step.step !== "assert_passkey") {
        setVerification(step)
        return
      }
      const assertion = await getPasskeyAssertion({
        ...step,
        result: "passkey_ready",
      }).catch((error: unknown) => {
        setIssue({ message: passkeySigninErrorMessage(error) })
      })
      if (assertion)
        await finishDelete({
          step: "passkey",
          flow_id: step.flow_id,
          credential: assertion,
        })
    })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    void run(async () => {
      if (action === "delete") {
        if (!verification || verification.step === "assert_passkey") return
        const flow_id = verification.flow_id
        if (verification.step === "password") {
          await finishDelete({
            step: "password",
            flow_id,
            password: String(form.get("password")),
          })
        } else {
          await finishDelete({
            step: "totp",
            flow_id,
            code: String(form.get("code")).trim(),
          })
        }
        return
      }
      let change: Extract<WaitlistRequest, { action: "patch" }>["change"]
      if (action === "admit") {
        const number = String(form.get("phone")).trim().replace(/[ -]/g, "")
        if (number !== entry.whatsapp_number) {
          setIssue({ message: "The WhatsApp number doesn’t match this entry." })
          return
        }
        change = { status: "joined_group" }
      } else {
        const full_name = String(form.get("name")).trim()
        const wellness_goal = String(form.get("goal")).trim()
        change = {
          ...(full_name !== entry.full_name && { full_name }),
          ...(wellness_goal !== entry.wellness_goal && { wellness_goal }),
        }
        if (!Object.keys(change).length) {
          close()
          return
        }
      }
      const updated = await sendWaitlistRequest(
        { action: "patch", id: entry.id, revision: entry.revision, change },
        waitlistEntry
      )
      onUpdated(updated)
    })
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
      className="max-h-[calc(100dvh-2rem)] overflow-auto border border-[#69bc9d66] bg-[#0b3026] p-6 text-white sm:max-w-md"
    >
      <DialogTitle className="text-xl font-bold">{titles[action]}</DialogTitle>
      <Text elementType="p" className="text-sm [overflow-wrap:anywhere]">
        {action === "admit"
          ? "Confirm the full international WhatsApp number from the group before marking this entry as joined."
          : action === "edit"
            ? entry.full_name
            : `Permanently delete the waitlist entry for ${entry.full_name}. Verify your identity to continue.`}
      </Text>
      <Form onSubmit={submit} className="flex flex-col gap-4">
        {action === "admit" && (
          <TextField name="phone" isRequired>
            <Label className="mb-1 block">Full WhatsApp number</Label>
            <Input
              className={waitlistInput}
              type="tel"
              autoComplete="off"
              maxLength={64}
              placeholder="+234…"
            />
          </TextField>
        )}
        {action === "edit" && (
          <>
            <TextField name="name" defaultValue={entry.full_name} isRequired>
              <Label className="mb-1 block">Full name</Label>
              <Input
                className={waitlistInput}
                autoComplete="off"
                maxLength={129}
              />
              <Text
                slot="description"
                className="mt-1 block text-wefit-text-secondary"
              >
                Enter two names, each 3–64 letters.
              </Text>
            </TextField>
            <TextField
              name="goal"
              defaultValue={entry.wellness_goal}
              isRequired
            >
              <Label className="mb-1 block">Wellness goal</Label>
              <Textarea
                maxLength={1000}
                className="min-h-24 border-white/40 text-white"
              />
            </TextField>
          </>
        )}
        {action === "delete" && !verification && (
          <Group className="grid gap-2">
            <Button
              onPress={() => startDelete("passkey")}
              isDisabled={busy}
              className={waitlistPrimary}
            >
              Verify with passkey
            </Button>
            <Button
              onPress={() => startDelete("password_totp")}
              isDisabled={busy}
              variant="outline"
              className="min-h-11"
            >
              Use password + authenticator
            </Button>
          </Group>
        )}
        {verification?.step === "password" && (
          <TextField key="password" name="password" isRequired>
            <Label className="mb-1 block">Password</Label>
            <Input
              className={waitlistInput}
              type="password"
              autoComplete="current-password"
              minLength={8}
              maxLength={32}
            />
          </TextField>
        )}
        {verification?.step === "totp" && (
          <TextField key="totp" name="code" isRequired>
            <Label className="mb-1 block">Authenticator code</Label>
            <Input
              className={waitlistInput}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
            />
          </TextField>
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
          {(action !== "delete" || verification) && (
            <Button
              type="submit"
              isDisabled={busy}
              className={cn(
                waitlistPrimary,
                action === "delete" && "border-[#ffb5a2] bg-[#ff9177] bg-none"
              )}
            >
              {busy
                ? "Please wait…"
                : action === "edit"
                  ? "Save changes"
                  : verification?.step === "password"
                    ? "Continue"
                    : titles[action]}
            </Button>
          )}
        </Group>
      </Form>
    </Dialog>
  )
}
