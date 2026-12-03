import type { Metadata } from "next"

import { WaitlistAbout } from "@/components/waitlist/waitlist-about"
import { WaitlistCompetition } from "@/components/waitlist/waitlist-competition"
import { WaitlistFaq } from "@/components/waitlist/waitlist-faq"
import { WaitlistHeader } from "@/components/waitlist/waitlist-header"
import { WaitlistHero } from "@/components/waitlist/waitlist-hero"
import { WaitlistHighlights } from "@/components/waitlist/waitlist-highlights"

export const metadata: Metadata = {
  title: "Join the WeFit Prevent waitlist",
  description:
    "Join the WeFit Prevent waitlist for early access to a preventive health platform designed for real life.",
}

export default function WaitlistPage() {
  return (
    <div className="max-w-wefit-page mx-auto min-h-screen pb-16">
      <WaitlistHeader />
      <main
        id="main-content"
        className="focus-visible:wefit-focus grid gap-10 lg:gap-0"
        tabIndex={-1}
      >
        <WaitlistHero />
        <WaitlistHighlights />
        <WaitlistCompetition />
        <WaitlistAbout />
        <WaitlistFaq />
      </main>
    </div>
  )
}
