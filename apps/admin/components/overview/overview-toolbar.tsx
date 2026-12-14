"use client"

import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Popover,
  PopoverTitle,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { Separator } from "@workspace/ui/components/separator"
import { Bell, ChevronDown, UserRound } from "lucide-react"
import Link from "next/link"
import type { ComponentProps } from "react"
import { Dialog, Group, Text } from "react-aria-components"

import type { Overview } from "@/lib/overview-contract"
import { SignOutButton } from "./signout-button"

export function OverviewToolbar({
  initial,
  notifications,
}: {
  initial?: string
  notifications: Overview["notifications"]
}) {
  const unread = notifications?.unread_count ?? 0

  return (
    <Group className="ms-auto flex max-w-full items-center justify-end gap-2.5 lg:self-start">
      <PopoverTrigger>
        <Button
          variant="lime-outline"
          size="icon"
          className="relative h-11 w-14 rounded-2xl border-white/20 bg-white/5 [&_svg]:size-6"
          aria-label={
            notifications ? `Notifications, ${unread} unread` : "Notifications"
          }
        >
          <Bell aria-hidden="true" />
          {unread > 0 && (
            <Text
              aria-hidden="true"
              className="absolute top-1 right-1 size-2 rounded-full bg-wefit-coral"
            />
          )}
        </Button>
        <Popover
          placement="bottom end"
          className="w-68 max-w-[calc(100vw-2rem)] rounded-xl border bg-popover p-4 shadow-xl"
        >
          <Dialog aria-label="Notifications" className="outline-none">
            <PopoverTitle slot="title" className="text-lg font-bold">
              Notifications
            </PopoverTitle>
            {notifications?.recent.length ? (
              notifications.recent.map((notice) => (
                <Text
                  key={notice.id}
                  elementType="p"
                  className={`mt-2 text-sm ${notice.read ? "text-wefit-text-secondary" : "text-white"}`}
                >
                  {notice.title}
                </Text>
              ))
            ) : (
              <Text
                elementType="p"
                className="mt-2 text-sm text-wefit-text-secondary"
              >
                {notifications
                  ? "You’re all caught up."
                  : "Notifications are currently unavailable."}
              </Text>
            )}
          </Dialog>
        </Popover>
      </PopoverTrigger>
      <Separator
        orientation="vertical"
        className="mx-2 h-8 bg-white/55 aria-[orientation=vertical]:self-center"
      />
      <DropdownMenuTrigger>
        <Button
          variant="ghost"
          aria-label="Account menu"
          className="h-11 gap-2 rounded-full px-1"
        >
          <Avatar aria-hidden="true" className="size-9 xl:size-11">
            <AvatarFallback className="bg-wefit-forest text-base font-bold text-wefit-white xl:text-xl">
              {initial || <UserRound aria-hidden="true" />}
            </AvatarFallback>
          </Avatar>
          <ChevronDown aria-hidden="true" className="size-4" />
        </Button>
        <DropdownMenu className="w-44">
          <DropdownMenuItem
            href="/profile"
            textValue="Profile"
            // Always an anchor, as the item has an href.
            render={(props) => (
              <Link {...(props as ComponentProps<typeof Link>)} />
            )}
          >
            <UserRound aria-hidden="true" />
            Profile
          </DropdownMenuItem>
          <SignOutButton variant="menu" />
        </DropdownMenu>
      </DropdownMenuTrigger>
    </Group>
  )
}
