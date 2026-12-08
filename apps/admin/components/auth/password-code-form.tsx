"use client"

import { Input } from "@workspace/ui/components/input"
import { PillFormSubmit } from "@workspace/ui/components/pill-form-controls"
import { useState } from "react"
import { Form, Label, TextField } from "react-aria-components"

import { signinCode } from "@/lib/signin-contract"

export function PasswordCodeForm({
  pending,
  onVerify,
}: {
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
        <Label className="mb-1 block">Password</Label>
        <Input
          autoComplete="current-password"
          maxLength={256}
          className="h-11"
        />
      </TextField>
      <TextField
        name="code"
        value={code}
        onChange={setCode}
        isRequired
        isDisabled={pending}
      >
        <Label className="mb-1 block">Authenticator code</Label>
        <Input
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          className="h-11"
        />
      </TextField>
      <PillFormSubmit isPending={pending}>Verify</PillFormSubmit>
    </Form>
  )
}
