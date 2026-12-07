import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
} from "@workspace/ui/components/navigation-menu"
import { cn } from "@workspace/ui/lib/utils"
import { ClipboardList, House, ShieldUser, Users } from "lucide-react"
import Link from "next/link"

import { Text } from "./overview-aria"
import { OverviewSidebarLabel } from "./overview-sidebar-label"

const enabledDestinations = [
  { href: "/", label: "Overview", icon: House },
  { href: "/waitlists", label: "Waitlist", icon: ClipboardList },
] as const

const disabledDestinations = [
  { label: "Users", icon: Users },
  { label: "Admins", icon: ShieldUser },
] as const

const navLinkClassName =
  "flex min-h-[3.4rem] items-center gap-[1.45rem] overflow-hidden rounded-[0.8rem] border border-transparent py-2 pl-[clamp(0.625rem,calc((100cqw-4rem)/3),1.35rem)] text-[0.95rem] font-bold xl:text-[1.125rem] [&_svg]:size-7 [&_svg]:shrink-0"

export function OverviewNavigation({
  activeHref,
}: {
  activeHref?: (typeof enabledDestinations)[number]["href"]
}) {
  return (
    <NavigationMenu aria-label="Admin navigation" orientation="vertical">
      <NavigationMenuList className="flex-col items-stretch gap-1">
        {enabledDestinations.map(({ href, label, icon: Icon }) => {
          const active = href === activeHref
          return (
            <NavigationMenuItem key={href}>
              <Link
                href={href}
                prefetch={href === "/" ? undefined : false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  navLinkClassName,
                  "focus-visible:wefit-focus hover:bg-[#82d6a421]",
                  active &&
                    "border-[#a8f47766] bg-[linear-gradient(105deg,#9cde5966,#1b8d5c38_56%,#0a4e3526)] [&_svg]:text-wefit-lime"
                )}
              >
                <Icon aria-hidden="true" />
                <OverviewSidebarLabel>{label}</OverviewSidebarLabel>
              </Link>
            </NavigationMenuItem>
          )
        })}
        {disabledDestinations.map(({ label, icon: Icon }) => (
          <NavigationMenuItem key={label}>
            <Text
              role="link"
              aria-disabled="true"
              aria-label={label}
              className={cn(navLinkClassName, "cursor-default opacity-50")}
            >
              <Icon aria-hidden="true" />
              <OverviewSidebarLabel>{label}</OverviewSidebarLabel>
            </Text>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  )
}
