"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { useId, useState } from "react"
import { Form } from "react-aria-components"
import { useForm } from "react-hook-form"
import { toast } from "react-toastify"

import {
  type CodeValues,
  confirmWaitlistEmail,
  notifyWaitlistError,
  verifyWaitlistCode,
} from "@/lib/waitlist-client"
import { codeForm } from "@/lib/waitlist-contract"

import { WaitlistCTA, WaitlistTextAction } from "./waitlist-cta"
import {
  waitlistFieldClassName,
  waitlistFieldLabelClassName,
  waitlistInputClassName,
} from "./waitlist-field-styles"

export function WaitlistVerificationForm({
  email,
  challengeId,
  onVerified,
  onChangeEmail,
}: {
  email: string
  challengeId: string
  onVerified: (token: string) => void
  onChangeEmail: () => void
}) {
  const codeId = useId()
  const [challenge, setChallenge] = useState(challengeId)
  const [resendAfter, setResendAfter] = useState(() => Date.now() + 60_000)
  const [resending, setResending] = useState(false)
  const {
    register,
    handleSubmit,
    setFocus,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CodeValues>({
    defaultValues: { code: "" },
    resolver: zodResolver(codeForm),
  })

  async function resend() {
    if (Date.now() < resendAfter) {
      toast.warning(
        "Wait at least 60 seconds after the last send before requesting another code."
      )
      return
    }
    setResending(true)
    try {
      const result = await confirmWaitlistEmail(email, challenge)
      setChallenge(result.challenge_id)
      setResendAfter(Date.now() + 60_000)
      reset()
      toast.success("A new code was requested. Check your email.", {
        role: "status",
      })
    } catch (error) {
      notifyWaitlistError(
        error,
        "This code request has expired. Use Change email to start again.",
        "Use Change email to check your email address."
      )
    } finally {
      setResending(false)
    }
  }

  return (
    <Form
      aria-label="Verify your email"
      method="post"
      validationBehavior="aria"
      className="mt-6 grid gap-3"
      onSubmit={handleSubmit(async ({ code }) => {
        try {
          const { email_verification_token } = await verifyWaitlistCode(
            challenge,
            code
          )
          toast.success("Email verified.", { role: "status" })
          onVerified(email_verification_token)
        } catch (error) {
          notifyWaitlistError(
            error,
            "The code is incorrect or expired. Check it or request a new one.",
            "Enter the 6-character code."
          )
          setFocus("code")
        }
      })}
    >
      <Field data-invalid={!!errors.code}>
        <FieldLabel htmlFor={codeId} className={waitlistFieldLabelClassName}>
          Verification code
        </FieldLabel>
        <FieldDescription
          id={`${codeId}-help`}
          className="tablet-lg:text-left text-center break-all text-wefit-text-secondary"
        >
          Enter the 6-character code sent to {email}.
        </FieldDescription>
        <FieldContent className={waitlistFieldClassName}>
          <Input
            {...register("code")}
            id={codeId}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="one-time-code"
            placeholder="Enter code"
            maxLength={6}
            autoFocus
            required
            readOnly={isSubmitting || resending}
            aria-invalid={!!errors.code}
            aria-describedby={`${codeId}-help ${codeId}-error`}
            className={waitlistInputClassName}
          />
          <WaitlistCTA
            isPending={isSubmitting}
            isDisabled={resending}
            className="mobile-xl:w-auto w-full"
          >
            {isSubmitting ? "Verifying…" : "Verify"}
          </WaitlistCTA>
        </FieldContent>
        <FieldError
          id={`${codeId}-error`}
          errors={[errors.code]}
          className="tablet-lg:text-left text-center"
        />
      </Field>
      <FieldContent className="flex-row justify-center gap-4">
        <WaitlistTextAction
          isPending={resending}
          isDisabled={isSubmitting}
          onPress={() => void resend()}
        >
          {resending ? "Requesting a code…" : "Resend code"}
        </WaitlistTextAction>
        <WaitlistTextAction
          isDisabled={isSubmitting || resending}
          onPress={onChangeEmail}
        >
          Change email
        </WaitlistTextAction>
      </FieldContent>
    </Form>
  )
}
