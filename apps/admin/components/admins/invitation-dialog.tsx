"use client"

import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  PillFormSubmit,
  pillFieldClassName,
  pillFieldLabelClassName,
  pillInputClassName,
} from "@workspace/ui/components/pill-form-controls"
import { cn } from "@workspace/ui/lib/utils"
import { useId, useRef, useState } from "react"
import { Form } from "react-aria-components"

import { PasswordCodeForm } from "@/components/auth/password-code-form"
import { Group, Text } from "@/components/overview/overview-aria"
import { invitation, type Invitation } from "@/lib/admins-contract"
import { workEmail } from "@/lib/signin-contract"
import { userChanged } from "@/lib/users-contract"

import { adminsIssue, adminsMessage, sendAdminRequest } from "./admins-client"

export type InvitationTarget =
  | { kind: "invite" }
  | { kind: "resend"; email: string }
  | { kind: "cancel"; id: string; email: string }

const sent =
  "Invitation sent. If you sent one in the last minute, that one still applies."

const copy = {
  invite: { title: "Invite staff admin", submit: "Send invitation" },
  resend: { title: "Send invitation again", submit: "Send again" },
  cancel: { title: "Cancel invitation", submit: "Cancel invitation" },
}

function description(target: InvitationTarget) {
  if (target.kind === "invite")
    return "They are emailed a temporary password that works for 48 hours, and set up their authenticator when they first sign in."
  if (target.kind === "resend")
    return `Email a new temporary password to ${target.email}. The old one stops working.`
  return `Cancelling deletes the account this invitation made for ${target.email}. The email can be invited again.`
}

export function InvitationDialog({
  target,
  close,
  completed,
}: {
  target: InvitationTarget
  close: () => void
  completed: (announcement: string, cancelled?: Invitation["id"]) => void
}) {
  const [email, setEmail] = useState("")
  const [emailError, setEmailError] = useState<string>()
  const [verify, setVerify] = useState(false)
  const [issue, setIssue] = useState<string>()
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const emailId = useId()
  const { title, submit } = copy[target.kind]

  async function send(proof?: { password: string; code: string }) {
    if (pending.current) return
    let address = target.kind === "resend" ? target.email : ""
    if (target.kind === "invite") {
      const typed = workEmail.safeParse(email)
      setEmailError(typed.success ? undefined : typed.error.issues[0]?.message)
      if (!typed.success) return
      address = typed.data
    }
    pending.current = true
    setBusy(true)
    setIssue(undefined)
    try {
      if (target.kind === "cancel") {
        await sendAdminRequest(
          { action: "cancel", id: target.id, proof },
          userChanged
        )
        completed("Invitation cancelled.", target.id)
      } else {
        await sendAdminRequest(
          { action: "invite", email: address, proof },
          invitation
        )
        completed(sent)
      }
    } catch (error) {
      const code = adminsIssue(error)
      setIssue(code)
      if (code === "verification_required") setVerify(true)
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
      <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
      <DialogDescription className="text-sm wrap-anywhere">
        {description(target)}
      </DialogDescription>
      {target.kind === "invite" && (
        <Field data-invalid={Boolean(emailError)}>
          <FieldLabel
            htmlFor={emailId}
            className={cn(pillFieldLabelClassName, "mx-0 text-left")}
          >
            Work email
          </FieldLabel>
          <FieldContent className={pillFieldClassName}>
            <Input
              id={emailId}
              type="email"
              autoComplete="off"
              placeholder="name@wefitwow.com"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(emailError)}
              className={pillInputClassName}
            />
          </FieldContent>
          <FieldError
            errors={[emailError ? { message: emailError } : undefined]}
          />
        </Field>
      )}
      {verify ? (
        <PasswordCodeForm
          pending={busy}
          submitLabel={submit}
          onVerify={(proof) => void send(proof)}
        />
      ) : (
        <Form
          className="flex flex-col"
          validationBehavior="aria"
          onSubmit={(event) => {
            event.preventDefault()
            void send()
          }}
        >
          <PillFormSubmit isPending={busy}>{submit}</PillFormSubmit>
        </Form>
      )}
      {issue && (
        <Group className="flex flex-col items-start gap-1">
          <Text role="alert" className="text-wefit-coral">
            {adminsMessage(issue)}
          </Text>
          {issue === "email_has_account" && (
            <LinkButton
              href={`/users?search=${encodeURIComponent(email.trim())}`}
              variant="link"
            >
              Find them in Users
            </LinkButton>
          )}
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
