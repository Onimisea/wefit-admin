import { HomeAdvisors } from "@/components/home-advisors"
import { HomeChainReaction } from "@/components/home-chain-reaction"
import { HomeHeader } from "@/components/home-header"
import { HomeHero } from "@/components/home-hero"
import { HomeProblem } from "@/components/home-problem"

export default function Page() {
  return (
    <div className="max-w-wefit-page mx-auto min-h-screen" id="top">
      <HomeHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="focus-visible:wefit-focus"
      >
        <HomeHero />
        <HomeAdvisors />
        <HomeProblem />
        <HomeChainReaction />
        
      </main>
    </div>
  )
}
