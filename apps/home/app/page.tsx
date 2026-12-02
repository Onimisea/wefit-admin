import { HomeHeader } from "@/components/home-header"
import { HomeHero } from "@/components/home-hero"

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
      </main>
    </div>
  )
}
