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
import { useId } from "react"
import { Form } from "react-aria-components"
import { useForm } from "react-hook-form"
import { toast } from "react-toastify"
import type { infer as Infer } from "zod"

import {
  confirmWaitlistEmail,
  notifyWaitlistError,
} from "@/lib/waitlist-client"
import { emailForm } from "@/lib/waitlist-contract"

import { WaitlistCTA } from "./waitlist-cta"
import {
  waitlistFieldClassName,
  waitlistFieldLabelClassName,
  waitlistInputClassName,
} from "./waitlist-field-styles"

export function WaitlistEmailForm({
  initialEmail,
  onConfirmed,
}: {
  initialEmail: string
  onConfirmed: (email: string, challengeId: string) => void
}) {
  const emailId = useId()
  const errorId = `${emailId}-error`
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Infer<typeof emailForm>>({
    resolver: zodResolver(emailForm),
    defaultValues: { email: initialEmail },
    mode: "onBlur",
  })

  return (
    <Form
      aria-label="Join the waitlist"
      method="post"
      validationBehavior="aria"
      className="mt-6 w-full"
      aria-describedby={`${emailId}-notice`}
      onSubmit={handleSubmit(async ({ email }) => {
        try {
          const { challenge_id } = await confirmWaitlistEmail(email)
          toast.success("Verification code requested. Check your email.", {
            role: "status",
          })
          onConfirmed(email, challenge_id)
        } catch (error) {
          notifyWaitlistError(
            error,
            "We couldn’t start email verification. Please try again.",
            "Enter a valid email address."
          )
        }
      })}
    >
      <Field data-invalid={!!errors.email}>
        <FieldLabel htmlFor={emailId} className={waitlistFieldLabelClassName}>
          Email address
        </FieldLabel>
        <FieldDescription
          id={`${emailId}-notice`}
          className="tablet-lg:text-left mt-0 text-center text-wefit-text-secondary"
        >
          We use your email to verify and confirm your place on the WeFit
          waitlist.
        </FieldDescription>
        <FieldContent className={waitlistFieldClassName}>
          <Input
            {...register("email")}
            id={emailId}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            readOnly={isSubmitting}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email && errorId}
            className={waitlistInputClassName}
          />
          <WaitlistCTA
            isPending={isSubmitting}
            className="mobile-xl:w-auto w-full"
          >
            {isSubmitting ? "Sending code…" : "Join Waitlist"}
          </WaitlistCTA>
        </FieldContent>
        <FieldError
          id={errorId}
          errors={[errors.email]}
          className="tablet-lg:text-left text-center"
        />
      </Field>
    </Form>
  )
}
