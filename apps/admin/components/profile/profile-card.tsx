import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Card } from "@workspace/ui/components/card"
import { Separator } from "@workspace/ui/components/separator"
import { cn } from "@workspace/ui/lib/utils"
import { CalendarDays, ShieldCheck, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { badgeClassName, stateStyles } from "@/components/admins/admins-styles"
import { Group, Heading, Text } from "@/components/overview/overview-aria"
import { panelClassName } from "@/components/overview/overview-classes"
import { formatAdminDay } from "@/lib/admin-date"
import type { AdminViewer } from "@/lib/server/admin-viewer"

import { CopyUserId } from "./copy-user-id"

// As in the design: deep teal with one Coral light in the top right corner, which
// also catches the border there. The last two layers are the border.
const cardBackground = cn(
  "border-transparent [background-clip:padding-box,padding-box,border-box,border-box] bg-origin-border",
  "bg-[radial-gradient(ellipse_52%_66%_at_100%_0%,#ff755cf2,#e06a54a6_28%,#8c5a4545_58%,transparent_80%),linear-gradient(105deg,#0a372b,#062b23_55%,#052820),radial-gradient(ellipse_56%_95%_at_100%_0%,#ffc9bb,#ff7a62_38%,transparent_74%),linear-gradient(105deg,#3fae84b3,#9adcc438_35%,#9adcc438_70%,#9adcc480)]"
)

/** One fact beside the account, set off by a rule where there is room for one. */
function Fact({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon
  label: string
  children: ReactNode
}) {
  return (
    <>
      <Separator
        orientation="vertical"
        className="hidden bg-(--overview-line) xl:block"
      />
      <Group className="flex items-center gap-4 xl:px-5">
        <Icon aria-hidden="true" className="size-8 shrink-0" />
        <Group className="flex flex-col items-start gap-1">
          <Text className="text-sm text-wefit-text-secondary md:text-base">
            {label}
          </Text>
          {children}
        </Group>
      </Group>
    </>
  )
}

export function ProfileCard({ viewer }: { viewer: NonNullable<AdminViewer> }) {
  const active = viewer.status === "active"

  return (
    <Card className={cn(panelClassName, cardBackground, "md:p-6")}>
      <Group className="flex flex-col gap-6 xl:flex-row xl:items-stretch">
        <Group className="flex min-w-0 flex-1 flex-col items-start gap-5 md:flex-row md:items-center">
          <Avatar aria-hidden="true" className="size-24 md:size-28">
            <AvatarFallback className="border border-wefit-white/20 bg-[linear-gradient(150deg,#17a673,#05382a)] font-heading text-4xl font-bold text-wefit-white">
              {viewer.role
                .split(" ")
                .map((word) => word[0])
                .join("")}
            </AvatarFallback>
          </Avatar>
          <Group className="flex min-w-0 flex-col items-start gap-2">
            <Heading
              level={2}
              className="max-w-full font-heading text-xl font-bold wrap-anywhere md:text-2xl"
            >
              {viewer.email}
            </Heading>
            <Text className={cn(badgeClassName, stateStyles.positive)}>
              <ShieldCheck aria-hidden="true" className="size-4" />
              {viewer.role}
            </Text>
            <Text className="text-wefit-text-secondary">User ID</Text>
            <Group className="flex max-w-full flex-wrap items-center gap-x-2">
              <Text
                className="max-w-[calc(100%-3.25rem)] min-w-0 wrap-anywhere"
                data-testid="user-id"
              >
                {viewer.user_id}
              </Text>
              <CopyUserId id={viewer.user_id} />
            </Group>
            {viewer.role !== "Super Admin" && (
              <Text className="text-sm text-wefit-text-secondary">
                Send this ID to a super admin if you need to be promoted.
              </Text>
            )}
          </Group>
        </Group>
        <Separator className="bg-(--overview-line) xl:hidden" />
        <Group className="flex flex-col gap-5 md:flex-row md:justify-between xl:items-stretch xl:justify-end xl:gap-0">
          <Fact icon={CalendarDays} label="Member since">
            <Text className="text-lg font-bold">
              {formatAdminDay(Date.parse(viewer.created_at))}
            </Text>
          </Fact>
          <Fact icon={ShieldCheck} label="Account status">
            <Text
              className={cn(
                badgeClassName,
                active ? stateStyles.positive : stateStyles.neutral
              )}
            >
              {active && (
                <Text
                  aria-hidden="true"
                  className="size-2 rounded-full bg-current"
                />
              )}
              {viewer.status.charAt(0).toUpperCase() + viewer.status.slice(1)}
            </Text>
          </Fact>
        </Group>
      </Group>
    </Card>
  )
}
