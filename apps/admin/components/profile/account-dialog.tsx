"use client"

import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogDescription,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { PillFormSubmit } from "@workspace/ui/components/pill-form-controls"
import { useRouter } from "next/navigation"
import { QRCodeSVG } from "qrcode.react"
import { useRef, useState, type FormEvent } from "react"
import { Form } from "react-aria-components"
import { z } from "zod"

import { PasswordCodeForm } from "@/components/auth/password-code-form"
import { Group, Text } from "@/components/overview/overview-aria"
import {
  accountDone,
  newBackupCodes,
  type AccountRequest,
} from "@/lib/account-contract"
import {
  authenticatorSetup,
  chosenPassword,
  emailedCode,
  signinCode,
  signinPassword,
  workEmail,
} from "@/lib/signin-contract"

import {
  accountIssue,
  accountMessage,
  sendAccountRequest,
} from "./account-client"
import { AccountField } from "./account-field"

export const accountTasks = {
  password: {
    title: "Change password",
    description: "You stay signed in here and are signed out everywhere else.",
    submit: "Save password",
    done: "Password changed.",
  },
  email: {
    title: "Change email",
    description:
      "We email a code to the new address. It replaces the old one once you enter the code.",
    submit: "Send code",
    done: "Email changed.",
  },
  authenticator: {
    title: "Replace authenticator",
    description:
      "The old authenticator keeps working until you confirm the new one.",
    submit: "Show my QR code",
    done: "Authenticator replaced.",
  },
  backup: {
    title: "New backup codes",
    description:
      "The old codes stop working. The new ones are shown only once.",
    submit: "Make new codes",
    done: "New backup codes made.",
  },
  sign_out: {
    title: "Sign out everywhere",
    description: "Ends every session, including this one.",
    submit: "Sign out everywhere",
    done: "Signed out.",
  },
}
export type AccountTask = keyof typeof accountTasks

type Proof = { password: string; code: string }
type Errors = Record<string, string | undefined>
type Step =
  | { name: "start" }
  | { name: "email_code"; email: string }
  | { name: "scan"; secret: string; uri: string }
  | { name: "codes"; codes: string[] }

const forms = {
  password: z.object({
    current_password: signinPassword,
    new_password: chosenPassword,
  }),
  email: z.object({ email: workEmail }),
  email_code: z.object({ code: emailedCode }),
  scan: z.object({ code: signinCode }),
}

export function AccountDialog({
  task,
  close,
  done,
}: {
  task: AccountTask
  close: () => void
  done: (message: string) => void
}) {
  const router = useRouter()
  const copy = accountTasks[task]
  const [step, setStep] = useState<Step>({ name: "start" })
  const [errors, setErrors] = useState<Errors>({})
  // What to send again once the person has verified.
  const [waiting, setWaiting] = useState<AccountRequest>()
  const [issue, setIssue] = useState<string>()
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)

  function finish() {
    done(copy.done)
    close()
    router.refresh()
  }

  async function send(input: AccountRequest, proof?: Proof) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setIssue(undefined)
    const request = (proof ? { ...input, proof } : input) as AccountRequest
    try {
      if (request.action === "start_authenticator") {
        const setup = await sendAccountRequest(request, authenticatorSetup)
        setStep({ name: "scan", ...setup })
      } else if (request.action === "backup_codes") {
        const made = await sendAccountRequest(request, newBackupCodes)
        setStep({ name: "codes", codes: made.backup_codes })
      } else {
        await sendAccountRequest(request, accountDone)
        if (request.action === "start_email")
          setStep({ name: "email_code", email: request.email })
        else if (request.action === "sign_out_all") {
          close()
          location.replace("/signin")
        } else finish()
      }
      setWaiting(undefined)
    } catch (error) {
      const code = accountIssue(error)
      setIssue(code)
      if (code === "verification_required") setWaiting(input)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  /** Checks a step's fields, then sends what they make. */
  function submit(
    event: FormEvent<HTMLFormElement>,
    schema: z.ZodType<object> | undefined,
    action: AccountRequest["action"]
  ) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    const checked = schema?.safeParse(values)
    if (checked && !checked.success) {
      setErrors(
        Object.fromEntries(
          checked.error.issues.map((each) => [each.path[0], each.message])
        )
      )
      return
    }
    setErrors({})
    void send({ action, ...checked?.data } as AccountRequest)
  }

  const form = "flex flex-col gap-4"
  const button = (label: string) => (
    <PillFormSubmit isPending={busy}>{label}</PillFormSubmit>
  )

  function body() {
    if (waiting)
      return (
        <PasswordCodeForm
          pending={busy}
          submitLabel={copy.submit}
          onVerify={(proof) => void send(waiting, proof)}
        />
      )
    if (step.name === "codes")
      return (
        <>
          <Text
            elementType="p"
            className="font-mono text-lg leading-relaxed wrap-anywhere whitespace-pre-line"
          >
            {step.codes.join("\n")}
          </Text>
          <Button
            variant="default"
            className="min-h-12 rounded-full font-bold"
            onPress={finish}
          >
            I have saved them
          </Button>
        </>
      )
    if (step.name === "email_code")
      return (
        <Form
          key="email_code"
          validationBehavior="aria"
          className={form}
          onSubmit={(event) => submit(event, forms.email_code, "confirm_email")}
        >
          <Text elementType="p" className="text-sm wrap-anywhere">
            We sent a code to {step.email}.
          </Text>
          <AccountField
            name="code"
            label="Emailed code"
            error={errors.code}
            autoComplete="one-time-code"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={6}
          />
          {button("Confirm email")}
        </Form>
      )
    if (step.name === "scan")
      return (
        <Form
          key="scan"
          validationBehavior="aria"
          className={form}
          onSubmit={(event) =>
            submit(event, forms.scan, "confirm_authenticator")
          }
        >
          <QRCodeSVG
            value={step.uri}
            marginSize={4}
            size={160}
            title="Authenticator setup QR code"
            className="max-w-full rounded-sm"
          />
          <Text elementType="p" className="text-sm break-all">
            Setup key <Text elementType="strong">{step.secret}</Text>
          </Text>
          <AccountField
            name="code"
            label="New authenticator code"
            error={errors.code}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
          />
          {button("Finish")}
        </Form>
      )
    const start = {
      password: "change_password",
      email: "start_email",
      authenticator: "start_authenticator",
      backup: "backup_codes",
      sign_out: "sign_out_all",
    } as const
    return (
      <Form
        key="start"
        validationBehavior="aria"
        className={form}
        onSubmit={(event) =>
          submit(
            event,
            task === "password" || task === "email" ? forms[task] : undefined,
            start[task]
          )
        }
      >
        {task === "password" && (
          <>
            <AccountField
              name="current_password"
              label="Current password"
              type="password"
              autoComplete="current-password"
              error={errors.current_password}
            />
            <AccountField
              name="new_password"
              label="New password"
              type="password"
              autoComplete="new-password"
              error={errors.new_password}
            />
          </>
        )}
        {task === "email" && (
          <AccountField
            name="email"
            label="New email"
            type="email"
            autoComplete="email"
            error={errors.email}
          />
        )}
        {button(copy.submit)}
      </Form>
    )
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
      <DialogTitle className="text-xl font-bold">{copy.title}</DialogTitle>
      <DialogDescription className="text-sm">
        {copy.description}
      </DialogDescription>
      {body()}
      {issue && (
        <Group className="flex flex-col items-start gap-1">
          <Text role="alert" className="text-wefit-coral">
            {accountMessage(issue)}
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
