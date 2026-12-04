import { cn } from "cn"
import type { ComponentProps } from "react"

function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="card"
      className={cn(
        "flex flex-col gap-4 rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10",
        className
      )}
      {...props}
    />
  )
}

export { Card }
