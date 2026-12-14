"use client"

import { Button } from "@workspace/ui/components/button"
import {
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"
import { cn } from "@workspace/ui/lib/utils"
import {
  ArrowRight,
  KeyRound,
  LockKeyhole,
  LogOut,
  Mail,
  QrCode,
  type LucideIcon,
} from "lucide-react"
import { useId, useState } from "react"

import { Group, Heading, Text } from "@/components/overview/overview-aria"
import { panelClassName } from "@/components/overview/overview-classes"

import { AccountDialog, accountTasks, type AccountTask } from "./account-dialog"

const tools: Record<AccountTask, { icon: LucideIcon; summary: string }> = {
  password: {
    icon: LockKeyhole,
    summary: "Use a strong, unique password to keep your account secure.",
  },
  email: {
    icon: Mail,
    summary: "Update the email address for your account.",
  },
  authenticator: {
    icon: QrCode,
    summary: "Set up a new authenticator app for two-factor sign-in.",
  },
  backup: {
    icon: KeyRound,
    summary: "Generate a fresh set of backup codes for account recovery.",
  },
  sign_out: {
    icon: LogOut,
    summary: "End all active sessions on your account across devices.",
  },
}

/** A whole tile that opens one tool. Sign out is set apart in Coral. */
function Tool({ task, open }: { task: AccountTask; open: () => void }) {
  const { icon: Icon, summary } = tools[task]
  const summaryId = useId()
  const leaving = task === "sign_out"

  return (
    <Button
      variant="ghost"
      aria-label={accountTasks[task].title}
      aria-describedby={summaryId}
      onPress={open}
      className={cn(
        panelClassName,
        "h-auto w-full items-center justify-start gap-3 text-left font-normal whitespace-normal hover:border-wefit-lime/60 hover:text-wefit-white md:gap-4 md:p-5",
        // Two to a row, then three and two, with an odd one out filling its row.
        "md:last:col-span-2 xl:col-span-2 xl:nth-[n+4]:col-span-3",
        leaving && "hover:border-wefit-coral/70"
      )}
    >
      <ItemMedia
        className={cn(
          "size-11 self-start rounded-xl md:size-14",
          leaving
            ? "bg-wefit-coral/15 text-wefit-coral"
            : "bg-wefit-lime/10 text-wefit-lime"
        )}
      >
        <Icon aria-hidden="true" className="size-6 md:size-7" />
      </ItemMedia>
      <ItemContent className="min-w-0 gap-1.5 self-start">
        <ItemTitle className="line-clamp-none text-base font-bold md:text-lg">
          {accountTasks[task].title}
        </ItemTitle>
        <ItemDescription
          id={summaryId}
          className="line-clamp-none text-wefit-text-secondary"
        >
          {summary}
        </ItemDescription>
      </ItemContent>
      <ItemActions
        className={leaving ? "text-wefit-coral" : "text-wefit-positive"}
      >
        <ArrowRight aria-hidden="true" className="size-6" />
      </ItemActions>
    </Button>
  )
}

export function AccountSecurity() {
  const [task, setTask] = useState<AccountTask>()
  const [announcement, setAnnouncement] = useState("")

  return (
    <Group className="flex min-w-0 flex-col gap-4">
      <Group className="flex flex-col gap-1">
        <Heading level={2} className="font-heading text-2xl font-bold">
          Account security
        </Heading>
        <Text elementType="p" className="text-sm text-white/90 md:text-base">
          Manage your sign-in details, authenticator and recovery options.
        </Text>
      </Group>
      <Group className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        {(Object.keys(tools) as AccountTask[]).map((each) => (
          <Tool
            key={each}
            task={each}
            open={() => {
              setAnnouncement("")
              setTask(each)
            }}
          />
        ))}
      </Group>
      <Text role="status" className="text-wefit-positive empty:sr-only">
        {announcement}
      </Text>
      {task && (
        <AccountDialog
          task={task}
          close={() => setTask(undefined)}
          done={setAnnouncement}
        />
      )}
    </Group>
  )
}
