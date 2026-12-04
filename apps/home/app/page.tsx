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
      <div className="max-w-wefit-page mx-auto min-h-screen" id="top">
        <HomeHeader />
        <main
          id="main-content"
          tabIndex={-1}
          className="focus-visible:wefit-focus"
        >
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
        </main>
      </div>
      <HomeFooter />
      <HomeFooterBottom />
    </>
  )
}
