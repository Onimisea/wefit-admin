import { PillPrimaryLink } from "@workspace/ui/components/pill-form-controls"
import { RecoveryPageFrame } from "@workspace/ui/components/recovery-page-frame"
import Image from "next/image"

export function NotFoundPage({
  homeLabel,
  actionLabel,
}: {
  homeLabel: string
  actionLabel: string
}) {
  return (
    <RecoveryPageFrame
      background="/not-found/luminous-background.webp"
      homeLabel={homeLabel}
      className="px-home-gutter mx-auto grid max-w-[42rem] items-center gap-8 py-9 md:py-12 lg:max-w-none lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-[clamp(2rem,4vw,4rem)] lg:py-[clamp(3rem,6vw,6rem)]"
    >
      <div className="grid min-w-0 justify-items-start gap-5 md:gap-6 xl:gap-7">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-bold tracking-[0.12em] text-wefit-text-secondary uppercase md:text-sm">
          <span className="rounded-full border border-wefit-lime/80 bg-wefit-forest/55 px-3 py-1 tracking-normal text-wefit-lime shadow-[0_0_14px_-5px_var(--color-wefit-lime)]">
            404
          </span>
          <span>Page not found</span>
        </p>
        <h1 className="font-heading text-[clamp(2rem,10vw,3.75rem)] leading-[1.02] font-bold tracking-tight lg:text-[clamp(3rem,5.25vw,4.75rem)]">
          This page took{" "}
          <span className="block text-wefit-lime">a detour.</span>
        </h1>
        <p className="max-w-[37ch] text-base leading-relaxed text-wefit-text-secondary md:text-lg xl:text-xl">
          The link may have changed, or the page may have moved.
        </p>
        <PillPrimaryLink href="/" className="min-w-44 lg:min-w-56">
          {actionLabel}
        </PillPrimaryLink>
      </div>
      <div className="rounded-3xl bg-linear-to-tr from-wefit-forest via-wefit-lime/65 to-wefit-coral/70 p-px shadow-[0_0_30px_-16px_var(--color-wefit-lime)] md:rounded-4xl">
        <Image
          src="/not-found/luminous-map.webp"
          alt=""
          width={1024}
          height={1024}
          unoptimized
          loading="eager"
          className="aspect-square w-full rounded-[inherit] bg-wefit-forest object-cover"
        />
      </div>
    </RecoveryPageFrame>
  )
}
