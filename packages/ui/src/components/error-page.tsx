"use client"

import {
  PillOutlineLink,
  PillPrimaryAction,
} from "@workspace/ui/components/pill-form-controls"
import {
  RecoveryPageFrame,
  RecoverySupportLink,
} from "@workspace/ui/components/recovery-page-frame"
import { RefreshCw, TriangleAlert } from "lucide-react"
import Image from "next/image"
import { useTransition } from "react"

export function ErrorPage({
  homeLabel,
  retry,
}: {
  homeLabel: string
  retry?: () => void
}) {
  const [isPending, startTransition] = useTransition()

  return (
    <RecoveryPageFrame
      background="/error/rhythm-background.webp"
      homeLabel={homeLabel}
      className="px-home-gutter mx-auto grid max-w-[42rem] items-center gap-7 py-9 md:gap-9 md:py-12 lg:min-h-[min(48rem,calc(100svh-9.5rem))] lg:max-w-none lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-8 lg:py-14"
    >
      <div className="grid min-w-0 justify-items-start gap-5 md:gap-6 xl:gap-7">
        <p
          role="alert"
          className="inline-flex items-center gap-2 rounded-full border border-wefit-coral/45 bg-wefit-forest/65 px-4 py-2 text-sm font-bold text-wefit-white md:text-base"
        >
          <TriangleAlert
            aria-hidden="true"
            className="size-5 shrink-0 text-wefit-lime"
          />
          Something went wrong
        </p>
        <h1 className="font-heading text-[clamp(2rem,8.5vw,3.75rem)] leading-[1.05] font-bold tracking-tight lg:text-[clamp(2.75rem,4.7vw,4.625rem)]">
          A little interruption{" "}
          <span className="block">
            in <span className="text-wefit-lime">our rhythm.</span>
          </span>
        </h1>
        <p className="max-w-[46ch] text-base leading-relaxed text-wefit-text-secondary md:text-lg xl:text-xl">
          We couldn’t complete your request right now.{" "}
          <span className="md:block">Please try again in a moment.</span>
        </p>
        <div className="mobile-md:grid-cols-2 grid w-full max-w-lg gap-3">
          <PillPrimaryAction
            isPending={isPending}
            onPress={() =>
              startTransition(retry ?? (() => globalThis.location.reload()))
            }
          >
            <RefreshCw aria-hidden="true" data-icon="inline-start" />
            Try again
          </PillPrimaryAction>
          <PillOutlineLink href="/">Back to home</PillOutlineLink>
        </div>
        <p className="text-sm leading-relaxed text-wefit-text-secondary md:text-base">
          Still having issues? <RecoverySupportLink />
        </p>
      </div>
      <div className="mx-auto aspect-square w-full max-w-[38rem] overflow-hidden [mask-image:radial-gradient(ellipse_51%_51%_at_center,black_75%,transparent_98%)]">
        <Image
          src="/error/rhythm-pulse.webp"
          alt=""
          width={1024}
          height={1024}
          unoptimized
          loading="eager"
          className="h-auto w-full scale-[1.17] lg:scale-[1.33]"
        />
      </div>
    </RecoveryPageFrame>
  )
}
