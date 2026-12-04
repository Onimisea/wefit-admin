"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import {
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import { cn } from "@workspace/ui/lib/utils"
import { useId } from "react"
import { Form } from "react-aria-components"
import { useForm } from "react-hook-form"
import { toast } from "react-toastify"

import {
  type DetailsValues,
  notifyWaitlistError,
  submitWaitlistDetails,
} from "@/lib/waitlist-client"
import { detailsForm } from "@/lib/waitlist-contract"

import { WaitlistCTA, WaitlistTextAction } from "./waitlist-cta"
import {
  waitlistFieldClassName,
  waitlistFieldLabelClassName,
  waitlistInputClassName,
} from "./waitlist-field-styles"

const fields = [
  {
    name: "whatsapp_number",
    label: "WhatsApp number",
    autoComplete: "tel",
    type: "tel",
    placeholder: "+234 803 123 4567",
  },
  {
    name: "full_name",
    label: "Full name",
    autoComplete: "name",
    type: "text",
    placeholder: "Ada Okafor",
  },
] as const

export function WaitlistDetailsForm({
  token,
  onJoined,
  onChangeEmail,
}: {
  token: string
  onJoined: (whatsappUrl: string) => void
  onChangeEmail: () => void
}) {
  const id = useId()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DetailsValues>({
    defaultValues: { whatsapp_number: "", full_name: "", wellness_goal: "" },
    resolver: zodResolver(detailsForm),
  })
  const submit = handleSubmit(async (details) => {
    try {
      const receipt = await submitWaitlistDetails(token, details)
      toast.success("You’re on the WeFit waitlist.", { role: "status" })
      onJoined(receipt.whatsapp_url)
    } catch (error) {
      notifyWaitlistError(
        error,
        "Your email verification has expired. Use Change email to verify again.",
        "Check that your WhatsApp number is from a supported African country and review your name and goal."
      )
    }
  })

  return (
    <Form
      aria-label="Complete your waitlist application"
      method="post"
      validationBehavior="aria"
      className="mt-6 grid gap-4"
      onSubmit={submit}
    >
      {fields.map(({ name, label, autoComplete, type, placeholder }) => {
        const fieldId = `${id}-${name}`
        return (
          <Field key={name} data-invalid={!!errors[name]}>
            <FieldLabel
              htmlFor={fieldId}
              className={waitlistFieldLabelClassName}
            >
              {label}
            </FieldLabel>
            <FieldContent className={waitlistFieldClassName}>
              <Input
                {...register(name)}
                id={fieldId}
                type={type}
                autoComplete={autoComplete}
                placeholder={placeholder}
                autoFocus={name === "whatsapp_number"}
                required
                readOnly={isSubmitting}
                aria-invalid={!!errors[name]}
                aria-describedby={`${fieldId}-error`}
                className={waitlistInputClassName}
              />
            </FieldContent>
            <FieldError
              id={`${fieldId}-error`}
              errors={[errors[name]]}
              className="tablet-lg:text-left text-center"
            />
          </Field>
        )
      })}
      <Field data-invalid={!!errors.wellness_goal}>
        <FieldLabel
          htmlFor={`${id}-goal`}
          className={waitlistFieldLabelClassName}
        >
          Wellness goal
        </FieldLabel>
        <FieldContent
          className={cn(waitlistFieldClassName, "mobile-xl:rounded-[1.75rem]")}
        >
          <Textarea
            {...register("wellness_goal")}
            id={`${id}-goal`}
            placeholder="Walk for 30 minutes each day"
            required
            readOnly={isSubmitting}
            aria-invalid={!!errors.wellness_goal}
            aria-describedby={`${id}-goal-error`}
            className={cn(
              waitlistInputClassName,
              "field-sizing-fixed h-24 min-w-0 resize-none overflow-y-auto rounded-[1.5rem] py-3"
            )}
          />
          <WaitlistCTA
            isPending={isSubmitting}
            className="mobile-xl:w-auto w-full"
          >
            {isSubmitting ? "Completing…" : "Complete"}
          </WaitlistCTA>
        </FieldContent>
        <FieldError
          id={`${id}-goal-error`}
          errors={[errors.wellness_goal]}
          className="tablet-lg:text-left text-center"
        />
      </Field>
      <WaitlistTextAction isDisabled={isSubmitting} onPress={onChangeEmail}>
        Change email
      </WaitlistTextAction>
    </Form>
  )
}
