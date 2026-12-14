"use client"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldContent,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  pillFieldClassName,
  pillFieldLabelClassName,
  pillInputClassName,
} from "@workspace/ui/components/pill-form-controls"
import { cn } from "@workspace/ui/lib/utils"
import { Eye, EyeOff } from "lucide-react"
import { useId, useState, type ComponentProps } from "react"

export const signinFieldWidth = "signin-split:max-w-none mobile-xl:max-w-[50vw]"

/** One labelled input of the sign-in steps. A password can be shown while typing. */
export function SigninField({
  label,
  error,
  secret = false,
  ...input
}: {
  label: string
  error?: { message?: string }
  secret?: boolean
} & ComponentProps<typeof Input>) {
  const id = useId()
  const errorId = id + "-error"
  const [visible, setVisible] = useState(false)

  return (
    <Field data-invalid={Boolean(error)} className={signinFieldWidth}>
      <FieldLabel
        htmlFor={id}
        className={cn(pillFieldLabelClassName, "mx-0 text-left")}
      >
        {label}
      </FieldLabel>
      <FieldContent className={cn(pillFieldClassName, "flex-row rounded-full")}>
        <Input
          {...input}
          id={id}
          type={secret ? (visible ? "text" : "password") : input.type}
          aria-invalid={Boolean(error)}
          aria-describedby={error && errorId}
          className={pillInputClassName}
        />
        {secret && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-controls={id}
            className="size-11 rounded-full text-wefit-lime"
            onPress={() => setVisible(!visible)}
          >
            {visible ? (
              <EyeOff aria-hidden="true" />
            ) : (
              <Eye aria-hidden="true" />
            )}
          </Button>
        )}
      </FieldContent>
      <FieldError id={errorId} errors={[error]} className="text-left" />
    </Field>
  )
}
