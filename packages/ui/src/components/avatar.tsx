"use client"

import type { ComponentProps } from "react"
import { cn } from "cn"

export function Avatar({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar"
      className={cn(
        "relative flex size-8 shrink-0 rounded-full select-none",
        className
      )}
      {...props}
    />
  )
}

export function AvatarFallback({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-fallback"
      className={cn(
        "flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}
