"use client"

import * as NavigationMenuPrimitive from "@radix-ui/react-navigation-menu"
import { cn } from "cn"
import type { ComponentProps } from "react"

function NavigationMenu(
  props: ComponentProps<typeof NavigationMenuPrimitive.Root>
) {
  return <NavigationMenuPrimitive.Root data-slot="navigation-menu" {...props} />
}

function NavigationMenuList({
  className,
  ...props
}: ComponentProps<typeof NavigationMenuPrimitive.List>) {
  return (
    <NavigationMenuPrimitive.List
      data-slot="navigation-menu-list"
      className={cn("flex list-none items-center", className)}
      {...props}
    />
  )
}

function NavigationMenuItem(
  props: ComponentProps<typeof NavigationMenuPrimitive.Item>
) {
  return (
    <NavigationMenuPrimitive.Item data-slot="navigation-menu-item" {...props} />
  )
}

function NavigationMenuLink({
  className,
  ...props
}: ComponentProps<typeof NavigationMenuPrimitive.Link>) {
  return (
    <NavigationMenuPrimitive.Link
      data-slot="navigation-menu-link"
      className={cn("flex items-center rounded-lg p-2 text-sm", className)}
      {...props}
    />
  )
}

export {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuLink,
}
