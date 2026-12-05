import { PageFrame } from "@workspace/ui/components/page-frame"
import type { Metadata } from "next"

import { WaitlistAbout } from "@/components/waitlist/waitlist-about"
import { WaitlistHeader } from "@/components/waitlist/waitlist-header"
import { WaitlistHero } from "@/components/waitlist/waitlist-hero"
import { WaitlistHighlights } from "@/components/waitlist/waitlist-highlights"

export const metadata: Metadata = {
  title: "WeFit Prevent early access",
  description:
    "Learn about early access to WeFit Prevent, a preventive health platform designed for real life.",
}

export default function WaitlistPage() {
  return (
    <PageFrame header={<WaitlistHeader />}>
      <WaitlistHero />
      <WaitlistHighlights />
      <WaitlistAbout />
    </PageFrame>
  )
}
