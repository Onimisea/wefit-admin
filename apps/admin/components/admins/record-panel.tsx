"use client"

import { Button, LinkButton } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Separator } from "@workspace/ui/components/separator"
import { SheetContent, SheetTitle } from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"
import { X, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { Group, Heading, Text } from "@/components/overview/overview-aria"
import { glowingPanelBackground } from "@/components/overview/overview-classes"

// The Users page's side sheet and layout, for this page's three kinds of record.
export const dangerButtonClassName =
  "border border-wefit-coral/45 bg-transparent text-wefit-coral hover:bg-red-700 hover:text-wefit-white focus:bg-red-700 focus:text-wefit-white"

export const footerClassName =
  "mt-0 flex flex-col gap-3 border-t border-[#91b2a580] pt-3"

export function RecordSheet({
  id,
  open,
  onClose,
  onClosed,
  children,
}: {
  id: string
  open: boolean
  onClose: () => void
  onClosed: () => void
  children: ReactNode
}) {
  return (
    <SheetContent
      dialogId={id}
      animation={open ? "open" : "closing"}
      isOpen={open}
      onOpenChange={onClose}
      onAnimationComplete={(phase) => {
        if (phase === "closing") onClosed()
      }}
      overlayClassName="bg-transparent"
      panelClassName="w-full max-w-[30rem] border-l border-[#6be1af66]"
      className={cn(
        glowingPanelBackground,
        "overflow-hidden p-5 font-sans text-white sm:p-7"
      )}
    >
      {children}
    </SheetContent>
  )
}

export function RecordPanel({
  title,
  closeLabel,
  close,
  heading,
  badges,
  alert,
  details,
  children,
}: {
  title: string
  closeLabel: string
  close: () => void
  heading?: string
  badges?: ReactNode
  alert?: string
  details: { label: string; value: ReactNode; icon: LucideIcon }[]
  children?: ReactNode
}) {
  return (
    <Card className="h-full min-h-0 min-w-0 gap-4 rounded-none bg-transparent p-0 text-wefit-white ring-0">
      <Group className="flex shrink-0 items-start justify-between gap-3">
        <SheetTitle
          level={2}
          className="font-heading text-2xl leading-tight font-bold"
        >
          {title}
        </SheetTitle>
        <Button
          aria-label={closeLabel}
          autoFocus
          variant="ghost"
          size="icon"
          onPress={close}
          className="focus-visible:wefit-focus! -mt-1 -mr-2 size-11 hover:bg-white/10"
        >
          <X aria-hidden="true" className="size-6" />
        </Button>
      </Group>
      <Group className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain pe-1">
        <Group className="flex flex-col items-start gap-3">
          {heading && (
            <Heading
              level={3}
              className="desktop-lg:text-[1.75rem] text-xl leading-tight font-bold wrap-anywhere"
            >
              {heading}
            </Heading>
          )}
          {badges && <Group className="flex flex-wrap gap-2">{badges}</Group>}
          {alert && (
            <Text role="alert" className="text-wefit-coral">
              {alert}
            </Text>
          )}
        </Group>
        <Separator className="bg-[#91b2a580]" />
        <Group className="flex flex-col gap-3">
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
                <Group className="wrap-anywhere">{value}</Group>
              </Group>
            </Group>
          ))}
        </Group>
        {children}
      </Group>
    </Card>
  )
}

/** A failed list, with the way out of it. */
export function ListNotice({
  issue,
  message,
  disabled,
  retry,
}: {
  issue: string | null
  message: string
  disabled: boolean
  retry: () => void
}) {
  if (!issue) return null
  return (
    <Group className="flex flex-wrap items-center gap-3">
      <Text role="alert" className="text-sm text-wefit-coral">
        {message}
      </Text>
      {issue === "session_expired" ? (
        <LinkButton href="/signin" variant="lime-outline">
          Sign in
        </LinkButton>
      ) : (
        !disabled && (
          <Button variant="lime-outline" onPress={retry}>
            Retry
          </Button>
        )
      )}
    </Group>
  )
}
