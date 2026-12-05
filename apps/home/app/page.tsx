import { PageFrame } from "@workspace/ui/components/page-frame"

import { HomeChainReaction } from "@/components/home-chain-reaction"
import { HomeFooter } from "@/components/home-footer"
import { HomeFooterBottom } from "@/components/home-footer-bottom"
import { HomeHeader } from "@/components/home-header"
import { HomeHero } from "@/components/home-hero"
import { HomeHowItWorks } from "@/components/home-how-it-works"
import { HomeProblem } from "@/components/home-problem"
import { HomeReasonsAndFaq } from "@/components/home-reasons-and-faq"
import { HomeSectionDivider } from "@/components/home-section-divider"
import { HomeShift } from "@/components/home-shift"

export default function Page() {
  return (
    <>
      <PageFrame header={<HomeHeader />}>
        <HomeHero />
        <HomeProblem />
        <HomeChainReaction />
        <HomeSectionDivider />
        <HomeShift />
        <HomeSectionDivider />
        <div className="home-how-it-works-band">
          <HomeHowItWorks />
        </div>
        <HomeReasonsAndFaq />
      </PageFrame>
      <HomeFooter />
      <HomeFooterBottom />
    </>
  )
}
