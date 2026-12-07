"use client"

import { cn } from "cn"
import type { ComponentProps, ReactNode } from "react"
import { Menu, MenuItem, MenuTrigger, Popover } from "react-aria-components"

export { MenuTrigger as DropdownMenuTrigger }

export function DropdownMenu({
  children,
  className,
  ...props
}: Omit<ComponentProps<typeof Menu<object>>, "children" | "className"> & {
  children: ReactNode
  className?: string
}) {
  return (
    <Popover
      data-slot="dropdown-menu-content"
      placement="bottom end"
      className={cn(
        "z-50 min-w-40 rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10",
        className
      )}
    >
      <Menu className="outline-hidden" {...props}>
        {children}
      </Menu>
    </Popover>
  )
}

export function DropdownMenuItem({
  className,
  ...props
}: Omit<ComponentProps<typeof MenuItem<object>>, "className"> & {
  className?: string
}) {
  return (
    <MenuItem
      data-slot="dropdown-menu-item"
      className={cn(
        "flex min-h-10 cursor-default items-center gap-2 rounded-md px-2 py-1 text-sm outline-hidden data-focused:bg-accent data-focused:text-accent-foreground data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
        className
      )}
      {...props}
    />
  )
}
