"use client"

import { Field, FieldContent, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  pillFieldClassName,
  pillFieldLabelClassName,
  pillInputClassName,
} from "@workspace/ui/components/pill-form-controls"
import { cn } from "@workspace/ui/lib/utils"
import type { ComponentProps } from "react"
import { FieldError, TextField } from "react-aria-components"

/** One labelled pill input, checked when its form is sent. */
export function AccountField({
  name,
  label,
  error,
  ...input
}: {
  name: string
  label: string
  error?: string
} & ComponentProps<typeof Input>) {
  return (
    <TextField name={name} isInvalid={Boolean(error)}>
      <Field>
        <FieldLabel className={cn(pillFieldLabelClassName, "mx-0 text-left")}>
          {label}
        </FieldLabel>
        <FieldContent className={pillFieldClassName}>
          <Input {...input} className={pillInputClassName} />
        </FieldContent>
        <FieldError className="text-sm text-wefit-danger">{error}</FieldError>
      </Field>
    </TextField>
  )
}
