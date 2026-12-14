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
import { AuthenticatorCodeField } from "./authenticator-code-form"

export function PasswordCodeForm({
  pending,
  onVerify,
  submitLabel = "Verify",
}: {
  submitLabel?: string
  pending: boolean
  onVerify: (proof: { password: string; code: string }) => void
}) {
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")

  return (
    <Form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (!pending && password && signinCode.safeParse(code).success)
          onVerify({ password, code })
      }}
    >
      <TextField
        name="password"
        type="password"
        value={password}
        onChange={setPassword}
        isRequired
        isDisabled={pending}
      >
        <Field>
          <FieldLabel className={cn(pillFieldLabelClassName, "mx-0 text-left")}>
            Password
          </FieldLabel>
          <FieldContent className={pillFieldClassName}>
            <Input
              className={pillInputClassName}
              autoComplete="current-password"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Enter password"
              maxLength={64}
            />
          </FieldContent>
        </Field>
      </TextField>
      <AuthenticatorCodeField
        value={code}
        onChange={setCode}
        disabled={pending}
      />
      <PillFormSubmit isPending={pending}>{submitLabel}</PillFormSubmit>
    </Form>
  )
}
