"use client"

import { Field, FieldContent, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  PillFormSubmit,
  pillFieldClassName,
  pillFieldLabelClassName,
  pillInputClassName,
} from "@workspace/ui/components/pill-form-controls"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"
import { Form, TextField } from "react-aria-components"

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

export function AuthenticatorCodeForm({
  pending,
  onVerify,
}: {
  pending: boolean
  onVerify: (code: string) => void
}) {
  const [code, setCode] = useState("")

  return (
    <Form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (!pending && signinCode.safeParse(code).success) onVerify(code)
      }}
    >
      <AuthenticatorCodeField
        value={code}
        onChange={setCode}
        disabled={pending}
      />
      <PillFormSubmit isPending={pending}>Verify code</PillFormSubmit>
    </Form>
  )
}
