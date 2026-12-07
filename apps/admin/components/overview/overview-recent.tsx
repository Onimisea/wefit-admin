import { LinkButton } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { limeOutlineButtonClassName } from "@workspace/ui/lib/button-variants"
import { cn } from "@workspace/ui/lib/utils"
import { CalendarDays, Clock3, Mail, Users } from "lucide-react"
import Link from "next/link"

import type { Overview } from "@/lib/overview-contract"
import { Group, Heading, Text } from "./overview-aria"
import {
  emptyClassName,
  panelClassName,
  panelHeaderClassName,
  panelTitleClassName,
} from "./overview-classes"

type WaitlistRows = NonNullable<NonNullable<Overview["waitlist"]>["recent"]>
type MemberRows = NonNullable<NonNullable<Overview["members"]>["recent"]>
type RecentProps =
  | { group: "waitlist"; rows: WaitlistRows | undefined }
  | { group: "members"; rows: MemberRows | undefined }

const actionClassName =
  "focus-visible:wefit-focus inline-flex min-h-10 shrink-0 items-center justify-center rounded-full border border-[#7de699] bg-transparent px-[0.72rem] text-[0.85rem] font-bold whitespace-nowrap text-wefit-lime"

const headerCellClassName =
  "h-auto border-y border-[#d3fdec22] bg-white/[0.043] px-[0.42rem] py-2 text-start font-bold text-[#f5fffa] first:rounded-l-xl first:border-l last:rounded-r-xl last:border-r xl:h-[2.4rem] xl:px-3.5"

const cellClassName =
  "border-b border-[#d3fdec22] px-[0.42rem] py-1 align-middle text-[#f3fcf6] xl:h-10 xl:px-2"

const personClassName =
  "flex min-w-0 items-center gap-1.5 whitespace-normal xl:gap-3 [&>:last-child]:min-w-0"

const rowIconClassName = "size-4 shrink-0 text-[#d4ef92]"

const date = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  year: "numeric",
  month: "short",
  day: "numeric",
})
const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

export function OverviewRecent(props: RecentProps) {
  const waitlist = props.group === "waitlist"
  const title = waitlist ? "Recent waitlist signups" : "Recent member signups"
  const Icon = waitlist ? Users : Mail
  return (
    <Card
      className={cn(
        panelClassName,
        "overview-recent xl:min-h-[332px] xl:gap-3.5 xl:px-5 xl:pt-3 xl:pb-5"
      )}
    >
      <Group className={cn(panelHeaderClassName, "xl:pl-2")}>
        <Heading level={2} className={panelTitleClassName}>
          <Icon aria-hidden="true" />
          {title}
        </Heading>
        {waitlist || props.rows ? (
          <Link
            href={waitlist ? "/waitlists" : "/users"}
            prefetch={waitlist ? undefined : false}
            className={cn(limeOutlineButtonClassName, actionClassName)}
          >
            {waitlist ? "View waitlist" : "View users"}
          </Link>
        ) : (
          <LinkButton
            variant="lime-outline"
            isDisabled
            className={actionClassName}
          >
            View users
          </LinkButton>
        )}
      </Group>
      <Table
        aria-label={title}
        className="min-w-64 border-separate border-spacing-0 text-start xl:text-[0.95rem]"
      >
        <TableHeader>
          <TableRow>
            <TableHead scope="col" className={headerCellClassName}>
              {waitlist ? "Full name" : "Email"}
            </TableHead>
            {waitlist ? (
              <TableHead scope="col" className={headerCellClassName}>
                WhatsApp number
              </TableHead>
            ) : (
              <>
                <TableHead scope="col" className={headerCellClassName}>
                  Date joined
                </TableHead>
                <TableHead scope="col" className={headerCellClassName}>
                  Time (WAT)
                </TableHead>
              </>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {!props.rows?.length ? (
            <TableRow>
              <TableCell colSpan={waitlist ? 2 : 3} className={emptyClassName}>
                {props.rows
                  ? "No recent signups."
                  : "Recent signup data is currently unavailable."}
              </TableCell>
            </TableRow>
          ) : props.group === "waitlist" ? (
            props.rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className={cellClassName}>
                  <Text className={personClassName}>
                    <Text
                      className="inline-flex size-[1.85rem] shrink-0 items-center justify-center rounded-full bg-[#266a50] text-[0.68rem] font-bold text-[#e9fff1]"
                      aria-hidden="true"
                    >
                      {row.full_name
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((name) => name[0])
                        .join("")}
                    </Text>
                    <Text>{row.full_name}</Text>
                  </Text>
                </TableCell>
                <TableCell className={cellClassName}>
                  <Text className="whitespace-nowrap">
                    {row.whatsapp_number ?? "Unavailable"}
                  </Text>
                </TableCell>
              </TableRow>
            ))
          ) : (
            props.rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className={cellClassName}>
                  <Text className={personClassName}>
                    <Mail
                      className="size-7 shrink-0 rounded-full bg-[#0d4934] p-1.5 text-wefit-lime"
                      aria-hidden="true"
                    />
                    <Text className="[overflow-wrap:anywhere]">
                      {row.email}
                    </Text>
                  </Text>
                </TableCell>
                <TableCell className={cellClassName}>
                  <Text className={cn(personClassName, "whitespace-nowrap")}>
                    <CalendarDays
                      className={rowIconClassName}
                      aria-hidden="true"
                    />
                    {date.format(new Date(row.joined_at))}
                  </Text>
                </TableCell>
                <TableCell className={cellClassName}>
                  <Text className={cn(personClassName, "whitespace-nowrap")}>
                    <Clock3 className={rowIconClassName} aria-hidden="true" />
                    {time.format(new Date(row.joined_at))}
                  </Text>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Card>
  )
}
