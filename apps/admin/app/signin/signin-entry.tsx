"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  PillFormSubmit,
  PillFormTextAction,
  pillFieldClassName,
  pillFieldLabelClassName,
  pillInputClassName,
} from "@workspace/ui/components/pill-form-controls"
import { cn } from "@workspace/ui/lib/utils"
import { Eye, EyeOff } from "lucide-react"
import { useRouter } from "next/navigation"
import { QRCodeSVG } from "qrcode.react"
import { useEffect, useId, useState } from "react"
import { Form, Heading, Text } from "react-aria-components"
import { useForm } from "react-hook-form"
import { z } from "zod"

import {
  completeInviteEnrollment,
  completeInviteSignin,
  createInvitePasskey,
  invitationSetupError,
  invitationUnavailable,
  startInviteEnrollment,
  startInviteSignin,
  validateInvitation,
} from "@/lib/invitation-client"
import {
  chosenPassword,
  type EnrollmentMethod,
  type InvitationDetails,
  type enrollmentPrompt,
} from "@/lib/invitation-contract"
import {
  finishPasskeySignin,
  passkeySigninErrorMessage,
} from "@/lib/signin-client"
import {
  flowHandle,
  signinCode,
  type SigninCompletion,
} from "@/lib/signin-contract"

import { SigninForm, SigninIntro, signinFieldWidth } from "./signin-form"

type Invite = { token: string; details: InvitationDetails }
type Entry =
  | { step: "signin" | "unavailable" }
  | { step: "loading"; token: string }
  | { step: "retry"; token: string; error: string }
  | { step: "invite"; invite: Invite }

export function SigninEntry() {
  const [entry, setEntry] = useState<Entry>({ step: "signin" })

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1))
    const token = fragment.get("token")
    if (token === null) return
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + window.location.search
    )

    const parsed = flowHandle.safeParse(token)
    setEntry(
      parsed.success
        ? { step: "loading", token: parsed.data }
        : { step: "unavailable" }
    )
  }, [])

  useEffect(() => {
    if (entry.step !== "loading") return
    const { token } = entry
    let cancelled = false
    void validateInvitation(token).then(
      (details) => {
        if (!cancelled) setEntry({ step: "invite", invite: { token, details } })
      },
      (error) => {
        if (!cancelled)
          setEntry(
            invitationUnavailable(error)
              ? { step: "unavailable" }
              : { step: "retry", token, error: invitationSetupError(error) }
          )
      }
    )
    return () => {
      cancelled = true
    }
  }, [entry])

  if (entry.step === "loading")
    return (
      <FieldDescription role="status">
        Checking your invitation…
      </FieldDescription>
    )
  if (entry.step === "unavailable")
    return (
      <FieldGroup>
        <Heading level={1} className="text-3xl font-bold">
          Invitation unavailable
        </Heading>
        <FieldDescription role="alert">
          Open the latest invitation email or contact a super admin for a fresh
          link.
        </FieldDescription>
        <PillFormTextAction
          className="w-fit px-0"
          onPress={() => setEntry({ step: "signin" })}
        >
          Go to signin
        </PillFormTextAction>
      </FieldGroup>
    )
  if (entry.step === "retry")
    return (
      <FieldGroup>
        <Heading level={1} className="text-3xl font-bold">
          Set up your sign-in
        </Heading>
        <FieldDescription role="alert">{entry.error}</FieldDescription>
        <PillFormTextAction
          className="w-fit px-0"
          onPress={() => setEntry({ step: "loading", token: entry.token })}
        >
          Retry invitation
        </PillFormTextAction>
      </FieldGroup>
    )
  if (entry.step === "invite")
    return (
      <InvitationSetup
        invite={entry.invite}
        onUnavailable={() => setEntry({ step: "unavailable" })}
      />
    )

  return (
    <>
      <SigninIntro />
      <SigninForm />
    </>
  )
}

type TotpEnrollment = Extract<
  z.infer<typeof enrollmentPrompt>,
  { step: "provision_totp" }
>
type InviteSignin = {
  method?: EnrollmentMethod
  totpFlowId?: string
  feedback?: string
}

function InvitationSetup({
  invite,
  onUnavailable,
}: {
  invite: Invite
  onUnavailable: () => void
}) {
  const router = useRouter()
  const emailId = useId()
  const { email, role, continuation, account } = invite.details
  const [status, setStatus] = useState("")
  const [feedback, setFeedback] = useState("")
  const [totp, setTotp] = useState<TotpEnrollment | null>(null)
  const [signin, setSignin] = useState<InviteSignin | null>(
    account === "existing" ? {} : null
  )

  function complete(answer: SigninCompletion) {
    return completeInviteSignin(continuation, invite.token, answer)
  }

  async function enroll(method: EnrollmentMethod) {
    setStatus("Preparing setup…")
    setFeedback("")
    try {
      const prompt = await startInviteEnrollment(continuation, method)
      if (prompt.step === "provision_totp") {
        setTotp(prompt)
        return
      }
      setStatus("Confirm passkey setup on your device.")
      const answer = await createInvitePasskey(prompt)
      await completeInviteEnrollment(continuation, answer)
      await firstSignin("passkey")
    } catch (error) {
      if (invitationUnavailable(error)) onUnavailable()
      else setFeedback(invitationSetupError(error))
    } finally {
      setStatus("")
    }
  }

  async function firstSignin(method: EnrollmentMethod, password = "") {
    setStatus("Preparing your first signin…")
    setTotp(null)
    try {
      const result = await startInviteSignin(
        continuation,
        method === "passkey" ? { email, method } : { email, method, password }
      )
      if (result.result === "code_required") {
        setSignin({ method, totpFlowId: result.flow_id })
      } else if (result.result === "passkey_ready") {
        setStatus("Confirm with your passkey.")
        await finishPasskeySignin(
          result,
          () => setStatus("Finishing setup…"),
          complete
        )
        router.replace("/")
      } else {
        setSignin({
          method,
          feedback: "Choose your enrolled signin method to finish setup.",
        })
      }
    } catch (error) {
      if (invitationUnavailable(error)) onUnavailable()
      else
        setSignin({
          method,
          feedback:
            method === "passkey"
              ? passkeySigninErrorMessage(error)
              : invitationSetupError(error),
        })
    }
  }

  async function finishTotpEnrollment(
    password: string,
    code: string,
    flowId: string
  ) {
    setStatus("Verifying authenticator setup…")
    setFeedback("")
    try {
      await completeInviteEnrollment(continuation, {
        method: "password_totp",
        flow_id: flowId,
        password,
        code,
      })
      await firstSignin("password_totp", password)
    } catch (error) {
      if (invitationUnavailable(error)) onUnavailable()
      else {
        setFeedback(invitationSetupError(error))
        setTotp(null)
      }
    } finally {
      setStatus("")
    }
  }

  return (
    <FieldGroup className="gap-3">
      <Heading level={1} className="text-3xl font-bold sm:text-4xl">
        Set up your sign-in
      </Heading>
      <Text elementType="p">
        Invited role <Text elementType="strong">{role}</Text>
      </Text>
      {signin ? (
        <SigninForm
          invitation={{
            email,
            ...signin,
            start: (body) => startInviteSignin(continuation, body),
            complete,
            onUnavailable,
          }}
        />
      ) : (
        <Field className={signinFieldWidth}>
          <FieldLabel
            htmlFor={emailId}
            className={cn(pillFieldLabelClassName, "mx-0 text-left")}
          >
            Work email
          </FieldLabel>
          <FieldContent className={pillFieldClassName}>
            <Input
              className={pillInputClassName}
              id={emailId}
              value={email}
              readOnly
            />
          </FieldContent>
        </Field>
      )}
      {status && <FieldDescription role="status">{status}</FieldDescription>}
      {feedback && (
        <FieldDescription role="alert" className="text-destructive">
          {feedback}
        </FieldDescription>
      )}
      {totp && !signin && (
        <AuthenticatorEnrollment
          prompt={totp}
          onFinish={finishTotpEnrollment}
        />
      )}
      {!signin && !totp && !status && (
        <Form
          className={cn("grid gap-3", signinFieldWidth)}
          onSubmit={(event) => {
            event.preventDefault()
            void enroll("passkey")
          }}
        >
          <PillFormSubmit>Set up a passkey</PillFormSubmit>
          <PillFormTextAction
            className="w-fit max-w-full px-0 text-left whitespace-normal"
            onPress={() => void enroll("password_totp")}
          >
            Use password and authenticator app
          </PillFormTextAction>
        </Form>
      )}
    </FieldGroup>
  )
}

const setupForm = z.object({ password: chosenPassword, code: signinCode })

function AuthenticatorEnrollment({
  prompt,
  onFinish,
}: {
  prompt: TotpEnrollment
  onFinish: (password: string, code: string, flowId: string) => Promise<void>
}) {
  const formId = useId()
  const passwordId = formId + "-password"
  const codeId = formId + "-code"
  const [visible, setVisible] = useState(false)
  const {
    handleSubmit,
    register,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(setupForm),
    defaultValues: { password: "", code: "" },
  })
  const secret = new URL(prompt.provisioning_uri).searchParams.get("secret")

  return (
    <Form
      aria-label="Authenticator setup"
      method="post"
      validationBehavior="aria"
      className={cn("grid gap-3", signinFieldWidth)}
      onSubmit={handleSubmit(({ password, code }) =>
        onFinish(password, code, prompt.flow_id)
      )}
    >
      <Heading level={2} className="text-xl font-bold">
        Set up your authenticator app
      </Heading>
      <FieldDescription>
        Scan the QR code with your authenticator app or enter the setup key
        manually.
      </FieldDescription>
      <QRCodeSVG
        value={prompt.provisioning_uri}
        marginSize={4}
        size={160}
        title="Authenticator setup QR code"
        className="max-w-full rounded-sm"
      />
      <FieldDescription className="break-all">
        Setup key <Text elementType="strong">{secret}</Text>
      </FieldDescription>
      <Field data-invalid={Boolean(errors.password)}>
        <FieldLabel
          htmlFor={passwordId}
          className={cn(pillFieldLabelClassName, "mx-0 text-left")}
        >
          New password
        </FieldLabel>
        <FieldContent
          className={cn(pillFieldClassName, "flex-row rounded-full")}
        >
          <Input
            {...register("password")}
            id={passwordId}
            type={visible ? "text" : "password"}
            autoComplete="new-password"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Enter new password"
            readOnly={isSubmitting}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password && passwordId + "-error"}
            className={pillInputClassName}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-controls={passwordId}
            className="size-11 rounded-full text-wefit-lime"
            onPress={() => setVisible(!visible)}
          >
            {visible ? (
              <EyeOff aria-hidden="true" />
            ) : (
              <Eye aria-hidden="true" />
            )}
          </Button>
        </FieldContent>
        <FieldError id={passwordId + "-error"} errors={[errors.password]} />
      </Field>
      <Field data-invalid={Boolean(errors.code)}>
        <FieldLabel
          htmlFor={codeId}
          className={cn(pillFieldLabelClassName, "mx-0 text-left")}
        >
          Authenticator code
        </FieldLabel>
        <FieldContent className={pillFieldClassName}>
          <Input
            {...register("code")}
            id={codeId}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Enter code"
            maxLength={6}
            readOnly={isSubmitting}
            aria-invalid={Boolean(errors.code)}
            aria-describedby={errors.code && codeId + "-error"}
            className={pillInputClassName}
          />
        </FieldContent>
        <FieldError id={codeId + "-error"} errors={[errors.code]} />
      </Field>
      <PillFormSubmit isPending={isSubmitting}>Finish setup</PillFormSubmit>
    </Form>
  )
}
