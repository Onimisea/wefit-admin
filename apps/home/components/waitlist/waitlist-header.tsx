"use client"

import Image from "next/image"
import Link from "next/link"

import { jumpToHomeSection } from "@/lib/scroll-to-home-section"

const links = [
  { text: "About", target: "about" },
  { text: "Why WeFit", target: "why-wefit" },
  { text: "What to Expect", target: "what-to-expect" },
  { text: "FAQs", target: "faqs" },
]

export function WaitlistHeader() {
  return (
    <header className="px-home-gutter lg:pe-home-wide-gutter flex flex-col gap-1 py-3 md:min-h-24 md:flex-row md:items-center md:justify-between lg:min-h-[clamp(6rem,9.375vw,8.4375rem)] lg:py-0 lg:ps-[5.625%]">
      <Link
        className="focus-visible:wefit-focus focus:start-home-gutter sr-only rounded-sm bg-wefit-ink px-3 py-2 focus:not-sr-only focus:absolute focus:top-3 focus:z-50"
        href="#main-content"
        onNavigate={jumpToHomeSection.bind(null, "#main-content")}
      >
        Skip to main content
      </Link>
      <Link
        aria-label="WeFit home"
        className="focus-visible:wefit-focus block w-fit rounded-sm lg:mt-2"
        href="/"
      >
        <Image
          src="/wefit-logo.png"
          alt="WeFit"
          width={1024}
          height={607}
          className="h-auto w-29 md:w-30 lg:w-[clamp(7.5rem,11.72vw,10.55rem)]"
          unoptimized
        />
      </Link>
      <nav aria-label="Waitlist navigation" className="lg:-translate-y-1">
        <ul className="flex flex-wrap gap-x-4 md:gap-x-8">
          {links.map(({ text, target }) => (
            <li key={target}>
              <Link
                className="focus-visible:wefit-focus inline-flex min-h-11 items-center rounded-sm text-sm hover:text-wefit-lime xl:text-base"
                href={`#${target}`}
              >
                {text}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
