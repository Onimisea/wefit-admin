import type { Metadata } from "next"

import { WaitlistAbout } from "@/components/waitlist/waitlist-about"
import { WaitlistHero } from "@/components/waitlist/waitlist-hero"
import { WaitlistHighlights } from "@/components/waitlist/waitlist-highlights"

export const metadata: Metadata = {
  title: "Join the WeFit Prevent waitlist",
  description:
    "Join the WeFit Prevent waitlist for early access to a preventive health platform designed for real life.",
}

export default function WaitlistPage() {
  return (
    <div className="max-w-wefit-page mx-auto min-h-screen" id="top">
      <main
        id="main-content"
        tabIndex={-1}
        className="focus-visible:wefit-focus"
      >
        <WaitlistHero />
        <WaitlistHighlights />
        <WaitlistAbout />
      </main>
    </div>
  )
}
