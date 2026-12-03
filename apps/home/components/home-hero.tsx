import { ShieldCheck } from "lucide-react"

import { HomeEarlyAccessLink } from "./home-early-access-link"
import { HomeHeroArtwork } from "./home-hero-artwork"

export function HomeHero() {
  return (
    <section
      className="grid content-center py-[3%] lg:relative lg:isolate lg:min-h-[clamp(30rem,48vw,43rem)]"
      aria-labelledby="hero-title"
    >
      <div className="px-home-gutter lg:px-home-wide-gutter md:max-[theme(--breakpoint-tablet-lg)]:max-w-[80%] grid w-full max-w-full justify-items-start max-lg:mx-auto max-lg:justify-items-center max-lg:text-center md:max-w-[70%] lg:max-w-[60%]">
        <h1
          className="lg:text-shadow-wefit-hero font-heading text-[22px] font-bold text-balance md:text-4xl/[1.15] xl:text-[42px]"
          id="hero-title"
        >
          <span>Stop Juggling Five Apps for One Life.</span>{" "}
          <span className="text-wefit-lime">
            WeFit Helps You Live Well With One App.
          </span>
        </h1>
        <p className="my-[2em] w-full text-xs leading-[1.8] md:text-sm lg:text-justify xl:text-base">
          WeFit is a whole-person platform for your <strong>health</strong>,
          your <strong>growth</strong> and your <strong>life</strong>. It
          understands how they affect each other, tells you the few things that
          matter most right now, and helps you act on them.
        </p>
        <HomeEarlyAccessLink className="px-6 lg:min-w-64" />
        <p className="mt-4 flex w-fit max-w-3/4 max-mobile-xl:max-w-[90%] items-start gap-2 max-lg:gap-1 text-[10px] leading-relaxed md:text-xs lg:text-justify xl:text-sm">
          <ShieldCheck aria-hidden="true" className="size-[1lh] shrink-0" />
          <span>
            Founding members get{" "}
            <em className="text-wefit-lime not-italic">early</em> access and
            exclusive benefits. Your data is yours. We never sell sensitive
            health data to advertisers.
          </span>
        </p>
      </div>
      <HomeHeroArtwork />
    </section>
  )
}
