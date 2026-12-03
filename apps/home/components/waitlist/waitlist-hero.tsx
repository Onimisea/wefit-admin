import { Check } from "lucide-react"

import { WaitlistArtwork } from "./waitlist-artwork"
import { WaitlistEmailPreview } from "./waitlist-email-preview"

const earlyAccessBenefits = [
  "15% off first subscription",
  "Chance to join the January Wellness Competition",
  "Be the first to know",
]

export function WaitlistHero() {
  return (
    <section
      aria-labelledby="waitlist-title"
      className="px-home-gutter lg:ps-home-wide-gutter grid min-w-0 grid-cols-1 items-start gap-8 pt-5 lg:min-h-[min(61.7vw,55.5rem)] lg:grid-cols-[4fr_5fr] lg:gap-4 lg:pe-0 lg:pt-0"
    >
      <div className="max-w-xl min-w-0 lg:pt-7 xl:pt-9">
        <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-wefit-border-subtle bg-wefit-forest/35 px-2.5 py-1 text-xs/5 font-bold tracking-wide text-wefit-lime uppercase xl:mb-4 xl:px-3 xl:text-sm/6">
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-wefit-lime"
          />
          Coming soon
        </p>
        <h1
          id="waitlist-title"
          className="font-heading text-[2.5rem]/[1.08] font-bold md:text-5xl/[1.06] lg:text-[clamp(3.5rem,5.65vw,5rem)]/[1.04]"
        >
          <span className="block">Know what</span>{" "}
          <span className="block text-wefit-lime">your health</span>{" "}
          <span className="block">needs next.</span>
        </h1>
        <p className="mt-3 max-w-prose text-lg/7 text-wefit-text-secondary lg:text-[1.1875rem]/7 xl:mt-5 xl:text-[1.375rem]/8">
          Understand your risks. Take the right actions. Stay ahead of your
          health.
        </p>
        <p className="mt-3 max-w-prose text-base/6 text-wefit-text-secondary xl:mt-5 xl:text-lg/7">
          Join the WeFit waitlist to be among the first to access WeFit Prevent
          and get 15% off your first subscription, plus a chance to qualify for
          our Wellness Competition coming up in January.
        </p>
        <WaitlistEmailPreview />
        <ul className="mt-3 grid gap-2 md:grid-cols-[auto_1fr_auto] lg:grid-cols-[1.05fr_1.15fr_0.86fr] lg:gap-2.5 xl:gap-4">
          {earlyAccessBenefits.map((benefit) => (
            <li
              className="flex items-start gap-2 text-xs/4 text-wefit-text-secondary lg:gap-1.5 lg:text-[0.625rem]/4 xl:text-xs/5"
              key={benefit}
            >
              <Check
                aria-hidden="true"
                className="mt-px size-3.5 shrink-0 rounded-full bg-wefit-lime p-0.5 text-wefit-ink"
                strokeWidth={3}
              />
              {benefit}
            </li>
          ))}
        </ul>
      </div>
      <WaitlistArtwork
        name="phones"
        className="mx-auto w-full max-w-sm lg:max-w-none"
      />
    </section>
  )
}
