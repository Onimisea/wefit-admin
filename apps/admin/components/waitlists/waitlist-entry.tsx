"use client"

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Separator } from "@workspace/ui/components/separator"
import { SheetFooter, SheetTitle } from "@workspace/ui/components/sheet"
import {
  Activity,
  Clock3,
  Fingerprint,
  History,
  Mail,
  MessageCircle,
  X,
} from "lucide-react"

import { Group, Heading, Text } from "@/components/overview/overview-aria"
import type { WaitlistPermissions } from "@/lib/server/waitlists"
import { formatWaitlistDate, type WaitlistEntry } from "@/lib/waitlist-contract"

import { waitlistPrimary } from "./waitlist-styles"
import { WaitlistStatusBadge } from "./waitlist-table"

export type EntryAction = "admit" | "edit" | "delete"

export function WaitlistEntryPanel({
  entry,
  permissions,
  busy,
  close,
  openAction,
}: {
  entry: WaitlistEntry
  permissions: WaitlistPermissions
  busy: boolean
  close: () => void
  openAction: (action: EntryAction) => void
}) {
  const details = [
    { label: "Email", value: entry.email, icon: Mail },
    {
      label: "WhatsApp number",
      value: entry.whatsapp_number,
      icon: MessageCircle,
    },
    { label: "Wellness goal", value: entry.wellness_goal, icon: Activity },
    {
      label: "Last updated",
      value:
        entry.updated_at === undefined
          ? "Unavailable"
          : formatWaitlistDate(entry.updated_at, true),
      icon: Clock3,
    },
    { label: "Entry ID", value: entry.id, icon: Fingerprint },
    { label: "Revision", value: entry.revision, icon: History },
  ]
  const history = [
    ...(entry.email_verified_at === undefined
      ? []
      : [{ label: "Email verified", at: entry.email_verified_at }]),
    { label: "Signed up for the waitlist", at: entry.created_at },
    ...(entry.status === "joined_group"
      ? [{ label: "Joined group", at: entry.group_joined_at }]
      : []),
  ]

  return (
    <Card className="h-full min-h-0 min-w-0 gap-4 rounded-none bg-transparent p-0 text-white ring-0">
      <Group className="flex shrink-0 items-start justify-between gap-3">
        <SheetTitle
          level={2}
          className="text-2xl leading-tight font-extrabold tracking-[-.015em]"
        >
          Waitlist entry
        </SheetTitle>
        <Button
          aria-label="Close waitlist entry"
          autoFocus
          variant="ghost"
          size="icon"
          onPress={close}
          className="focus-visible:wefit-focus! -mt-1 -mr-2 size-11 hover:bg-white/10"
        >
          <X aria-hidden="true" className="size-6" />
        </Button>
      </Group>

      <Group className="flex min-h-0 flex-1 [scrollbar-width:thin] [scrollbar-color:#70837b_#122c26] flex-col gap-4 overflow-y-auto overscroll-contain pr-1">
        <Group className="flex flex-col items-start gap-3">
          <Heading
            level={3}
            className="desktop-lg:text-[1.75rem] text-xl leading-tight font-extrabold [overflow-wrap:anywhere]"
          >
            {entry.full_name}
          </Heading>
          <WaitlistStatusBadge status={entry.status} className="px-6 py-2" />
        </Group>

        <Separator className="bg-[#91b2a580]" />
        <Group aria-label="Entry details" className="flex flex-col gap-3">
          {details.map(({ label, value, icon: Icon }) => (
            <Group
              key={label}
              className="desktop-lg:gap-6 grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-4"
            >
              <Icon
                aria-hidden="true"
                className="desktop-lg:size-8 size-7 text-[#a2f5b4]"
              />
              <Group className="desktop-lg:text-lg flex min-w-0 flex-col gap-0.5 leading-snug">
                <Text className="font-bold">{label}</Text>
                <Text className="[overflow-wrap:anywhere] whitespace-pre-wrap">
                  {value}
                </Text>
              </Group>
            </Group>
          ))}
        </Group>

        <Separator className="bg-[#91b2a580]" />
        <Group className="flex flex-col gap-3">
          <Heading
            level={3}
            className="desktop-lg:[font-family:Georgia,serif] desktop-lg:text-[1.65rem] text-xl font-bold"
          >
            History
          </Heading>
          <Group className="desktop-lg:ml-4 desktop-lg:pl-7 relative ml-3 flex flex-col gap-3 border-l border-wefit-lime/60 py-1 pl-6">
            {history.map(({ label, at }) => (
              <Group
                key={label}
                className="desktop-lg:before:-left-[calc(1.75rem+0.35rem)] relative flex flex-col gap-0.5 leading-snug before:absolute before:top-1.5 before:-left-[calc(1.5rem+0.35rem)] before:size-3 before:rounded-full before:bg-wefit-lime before:ring-4 before:ring-[#093229]"
              >
                <Text className="desktop-lg:text-lg">{label}</Text>
                <Text className="desktop-lg:text-base text-sm text-white/90">
                  {at == null
                    ? "Timestamp unavailable"
                    : formatWaitlistDate(at, true)}
                </Text>
              </Group>
            ))}
          </Group>
        </Group>
      </Group>

      <SheetFooter className="mt-0 flex shrink-0 flex-col gap-2 border-t border-[#91b2a580] pt-3">
        {permissions.admit !== false && entry.status === "confirmed" && (
          <Button
            onPress={() => openAction("admit")}
            isDisabled={busy}
            className={waitlistPrimary}
          >
            Mark as joined
          </Button>
        )}
        {(permissions.manage || permissions.delete) && (
          <Group className="flex flex-wrap justify-between gap-x-2">
            {permissions.manage && (
              <Button
                variant="ghost"
                onPress={() => openAction("edit")}
                isDisabled={busy}
                className="focus-visible:wefit-focus! desktop-lg:text-lg min-h-11 px-2 text-base underline underline-offset-2"
              >
                Edit details
              </Button>
            )}
            {permissions.delete && (
              <Button
                variant="ghost"
                onPress={() => openAction("delete")}
                isDisabled={busy}
                className="focus-visible:wefit-focus! desktop-lg:text-lg min-h-11 px-2 text-base font-bold text-[#ff876b]"
              >
                Delete entry
              </Button>
            )}
          </Group>
        )}
      </SheetFooter>
    </Card>
  )
}
