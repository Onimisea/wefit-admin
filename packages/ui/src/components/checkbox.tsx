"use client"

import { cn } from "cn"
import {
  Checkbox as CheckboxPrimitive,
  composeRenderProps,
  type CheckboxProps,
} from "react-aria-components"
import { CheckIcon, MinusIcon } from "lucide-react"

function Checkbox({ className, children, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive
      data-slot="checkbox"
      className={cn(
        "group/checkbox inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 text-wefit-white outline-none data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      {composeRenderProps(
        children,
        (children, { isSelected, isIndeterminate }) => (
          <>
            <span
              data-slot="checkbox-indicator"
              className="group-data-focus-visible/checkbox:wefit-focus grid size-4 shrink-0 place-content-center rounded-sm border border-wefit-border-control bg-wefit-ink group-data-indeterminate/checkbox:border-wefit-lime group-data-indeterminate/checkbox:bg-wefit-lime group-data-indeterminate/checkbox:text-wefit-ink group-data-invalid/checkbox:border-wefit-danger group-data-selected/checkbox:border-wefit-lime group-data-selected/checkbox:bg-wefit-lime group-data-selected/checkbox:text-wefit-ink [&>svg]:size-3.5"
            >
              {isIndeterminate ? (
                <MinusIcon aria-hidden="true" />
              ) : (
                isSelected && <CheckIcon aria-hidden="true" />
              )}
            </span>
            {children}
          </>
        )
      )}
    </CheckboxPrimitive>
  )
}

export { Checkbox }
