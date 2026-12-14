"use client"

import {
  PillOutlineLink,
  PillPrimaryAction,
} from "@workspace/ui/components/pill-form-controls"
import {
  RecoveryPageFrame,
  RecoverySupportLink,
} from "@workspace/ui/components/recovery-page-frame"
import { Layers, RefreshCw } from "lucide-react"
import Image from "next/image"
import { useState } from "react"

const formatErrorTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Africa/Lagos",
})

export function GlobalErrorPage({
  error,
  homeLabel,
}: {
  error: unknown
  homeLabel: string
}) {
  const [timestamp] = useState(() => new Date())
  const errorId =
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string" &&
    /^\d{1,10}$/.test(error.digest)
      ? error.digest
      : null

  return (
    <html lang="en" className="dark wefit-document font-sans antialiased">
      <head>
        <title>Application error | WeFit</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
      </head>
      <body className="bg-background text-foreground">
        <RecoveryPageFrame
          background="/error/rhythm-background.webp"
          homeLabel={homeLabel}
          className="px-home-gutter mx-auto grid max-w-[42rem] items-center gap-8 py-9 md:gap-9 md:py-12 lg:min-h-[min(48rem,calc(100svh-9.5rem))] lg:max-w-none lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8 lg:py-14"
        >
          <div className="grid min-w-0 justify-items-start gap-5 md:gap-6 xl:gap-7">
            <p
              role="alert"
              className="inline-flex items-center gap-2 rounded-full border border-wefit-lime/40 bg-wefit-lime/10 px-4 py-2 text-sm font-bold text-wefit-white md:text-base"
            >
              <Layers
                aria-hidden="true"
                className="size-5 shrink-0 text-wefit-lime"
              />
              Application error
            </p>
            <h1 className="font-heading text-[clamp(2rem,8.5vw,3.75rem)] leading-[1.05] font-bold tracking-tight lg:text-[clamp(2.75rem,4.7vw,4.625rem)]">
              Let’s get back{" "}
              <span className="block">
                in <span className="text-wefit-lime">rhythm.</span>
              </span>
            </h1>
            <p className="max-w-[46ch] text-base leading-relaxed text-wefit-text-secondary md:text-lg xl:text-xl">
              We ran into a critical issue and couldn’t keep WeFit running.
              Reload the application to try again.
            </p>
            <div className="mobile-md:grid-cols-2 grid w-full max-w-lg gap-3">
              <PillPrimaryAction onPress={() => globalThis.location.reload()}>
                <RefreshCw aria-hidden="true" data-icon="inline-start" />
                Reload application
              </PillPrimaryAction>
              <PillOutlineLink href="/">Back to home</PillOutlineLink>
            </div>
            <p className="text-sm leading-relaxed text-wefit-text-secondary md:text-base">
              Still having issues? <RecoverySupportLink />
            </p>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs leading-relaxed text-wefit-text-secondary md:text-sm">
              {errorId && <span>Error ID: {errorId}</span>}
              <span>
                Timestamp:{" "}
                <time
                  dateTime={timestamp.toISOString()}
                  suppressHydrationWarning
                >
                  {formatErrorTime.format(timestamp)} WAT
                </time>
              </span>
            </p>
          </div>
          <div className="mx-auto aspect-square w-full max-w-[40rem] overflow-hidden [mask-image:radial-gradient(ellipse_51%_51%_at_center,black_76%,transparent_99%)]">
            <Image
              src="/error/rhythm-orbit.webp"
              alt=""
              width={1024}
              height={1024}
              unoptimized
              loading="eager"
              className="h-auto w-full scale-[1.12] lg:scale-[1.2]"
            />
          </div>
        </RecoveryPageFrame>
      </body>
    </html>
  )
}
