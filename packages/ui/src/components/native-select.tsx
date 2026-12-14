import * as React from "react"
import { cn } from "cn"
import { ChevronDownIcon } from "lucide-react"

type NativeSelectProps = Omit<React.ComponentProps<"select">, "size"> & {
  size?: "sm" | "default"
}

function NativeSelect({
  className,
  size = "default",
  ...props
}: NativeSelectProps) {
  return (
    <div
      className={cn("relative w-fit", className)}
      data-slot="native-select-wrapper"
      data-size={size}
    >
      <select
        data-slot="native-select"
        data-size={size}
        className={cn(
          "peer min-h-12 w-full min-w-0 cursor-pointer appearance-none rounded-full border border-wefit-border-control bg-wefit-forest py-2 ps-5 pe-11 font-sans text-base font-bold text-wefit-white scheme-dark outline-none",
          "transition-colors duration-120 ease-out motion-reduce:transition-none",
          "enabled:hover:bg-[color-mix(in_srgb,var(--color-wefit-white)_8%,var(--color-wefit-forest))] enabled:active:bg-[color-mix(in_srgb,var(--color-wefit-white)_14%,var(--color-wefit-forest))]",
          "focus-visible:wefit-focus focus-visible:border-wefit-white disabled:cursor-not-allowed disabled:border-wefit-border-subtle disabled:text-wefit-white/48 aria-invalid:border-wefit-danger",
          "data-[size=sm]:min-h-11 data-[size=sm]:text-sm"
        )}
        {...props}
      />
      <ChevronDownIcon
        className="pointer-events-none absolute inset-e-4 top-1/2 size-5 -translate-y-1/2 text-wefit-text-secondary peer-disabled:text-wefit-white/48"
        aria-hidden="true"
        data-slot="native-select-icon"
      />
    </div>
  )
}

function NativeSelectOption({
  className,
  ...props
}: React.ComponentProps<"option">) {
  return (
    <option
      data-slot="native-select-option"
      className={cn(
        "bg-wefit-forest text-wefit-white checked:bg-wefit-lime checked:text-wefit-ink",
        className
      )}
      {...props}
    />
  )
}

export { NativeSelect, NativeSelectOption }
