import type { ComponentProps, ReactNode } from "react"

import { Card } from "@workspace/ui/components/card"
import { PageFrame } from "@workspace/ui/components/page-frame"
import { cn } from "@workspace/ui/lib/utils"

import type { Overview } from "@/lib/overview-contract"
import type { AdminViewer } from "@/lib/server/admin-viewer"
import { OverviewHeaderGlow } from "./overview-header-glow"
import { OverviewNavigation } from "./overview-navigation"
import { OverviewSidebar } from "./overview-sidebar"
import { OverviewToolbar } from "./overview-toolbar"
import { Group, Heading, Text } from "./overview-aria"
import { SignOutProvider } from "./signout-button"

export function OverviewShell({
  data,
  viewer,
  title,
  subtitle,
  activeHref,
  children,
}: {
  data: Overview | null
  viewer: AdminViewer
  title: string
  subtitle?: string
  activeHref?: ComponentProps<typeof OverviewNavigation>["activeHref"]
  children: ReactNode
}) {
  return (
    <SignOutProvider>
      <Card
        className={cn(
          "min-h-svh gap-0 rounded-none bg-[#031b18] p-0 text-wefit-white shadow-none ring-0",
          "[--overview-gap:clamp(1rem,1.65vw,1.5625rem)] [--overview-line:rgb(152_218_188_/_25%)]",
          "[&>#top]:flex [&>#top]:h-svh [&>#top]:min-h-0 [&>#top]:w-full [&>#top]:max-w-[108rem]"
        )}
      >
        <PageFrame
          mainTabIndex={0}
          header={
            <OverviewSidebar>
              <OverviewNavigation activeHref={activeHref} />
            </OverviewSidebar>
          }
          className={cn(
            "min-w-0 flex-1 [scrollbar-gutter:stable] overflow-auto",
            "[--dashboard-scroll-thumb:color-mix(in_srgb,var(--color-wefit-lime)_55%,var(--color-wefit-forest))]",
            "not-forced-colors:[@supports_not_selector(::-webkit-scrollbar)]:[scrollbar-color:var(--dashboard-scroll-thumb)_var(--color-wefit-ink)]",
            "not-forced-colors:[&::-webkit-scrollbar]:size-3 not-forced-colors:[&::-webkit-scrollbar-corner]:bg-wefit-ink not-forced-colors:[&::-webkit-scrollbar-track]:bg-wefit-ink",
            "not-forced-colors:[&::-webkit-scrollbar-thumb]:rounded-full not-forced-colors:[&::-webkit-scrollbar-thumb]:border-2 not-forced-colors:[&::-webkit-scrollbar-thumb]:border-solid not-forced-colors:[&::-webkit-scrollbar-thumb]:border-wefit-ink not-forced-colors:[&::-webkit-scrollbar-thumb]:bg-[linear-gradient(var(--color-wefit-lime),var(--dashboard-scroll-thumb))]",
            "not-forced-colors:[&::-webkit-scrollbar-thumb:hover]:bg-[linear-gradient(var(--color-wefit-lime),var(--color-wefit-primary-pressed))]"
          )}
        >
          <Group className="overview-content relative isolate flex min-h-full min-w-0 flex-col gap-(--overview-gap) p-[clamp(1rem,2vw,2rem)] pt-16 lg:pt-6 xl:pr-[1.65vw]">
            <OverviewHeaderGlow />
            <Group className="relative isolate flex min-h-[clamp(6rem,8vw,7.75rem)] min-w-0 flex-col-reverse items-end justify-between gap-x-4 gap-y-2.5 pb-2 md:flex-row xl:min-h-[125px] xl:pr-2 xl:pb-3.5 xl:pl-3">
              <Group className="min-w-0 self-stretch pt-8 md:self-auto lg:pt-[calc(40px+2rem)]">
                <Heading
                  level={1}
                  className="text-[clamp(1.875rem,3.25vw,2.75rem)] leading-[1.08] font-bold tracking-[-0.025em] xl:mb-1 xl:translate-y-1 xl:text-[2.625rem]"
                >
                  {title}
                </Heading>
                {subtitle && (
                  <Text
                    elementType="p"
                    className="text-sm text-white/90 md:text-base xl:text-lg"
                  >
                    {subtitle}
                  </Text>
                )}
              </Group>
              <OverviewToolbar
                initial={viewer?.email.charAt(0).toUpperCase()}
                notifications={data?.notifications}
              />
            </Group>
            {children}
          </Group>
        </PageFrame>
      </Card>
    </SignOutProvider>
  )
}
