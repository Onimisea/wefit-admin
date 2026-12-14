"use client"

import { Field, FieldContent, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  pillFieldClassName,
  pillFieldLabelClassName,
  pillInputClassName,
} from "@workspace/ui/components/pill-form-controls"
import { cn } from "@workspace/ui/lib/utils"
import { TextField } from "react-aria-components"

import { signinCode } from "@/lib/signin-contract"

export function AuthenticatorCodeField({
  value,
  onChange,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  disabled: boolean
}) {
  return (
    <TextField
      name="code"
      value={value}
      onChange={onChange}
      isRequired
      isDisabled={disabled}
    >
      <Field>
        <FieldLabel className={cn(pillFieldLabelClassName, "mx-0 text-left")}>
          Authenticator code
        </FieldLabel>
        <FieldContent className={pillFieldClassName}>
          <Input
            className={pillInputClassName}
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9]{6}"
            placeholder="Enter code"
            maxLength={6}
          />
        </FieldContent>
      </Field>
    </TextField>
  )
}
