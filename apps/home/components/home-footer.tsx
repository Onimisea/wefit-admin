import { HomeEarlyAccessLink } from "./home-early-access-link"
import { HomeFooterRibbons } from "./home-footer-ribbons"

export function HomeFooter() {
  return (
    <footer
      aria-labelledby="footer-title"
      className="relative isolate overflow-hidden bg-wefit-ink"
    >
      <div className="to-wefit-obsidian relative isolate bg-linear-to-b from-wefit-ink from-10% to-90% px-[10%] pt-28 pb-24 text-center md:pt-36 md:pb-32 lg:pt-40 lg:pb-40">
        <HomeFooterRibbons />

        <h2
          className="font-heading text-[clamp(1.5rem,1rem+2.4vw,2.75rem)]/tight font-bold text-balance [text-shadow:0_2px_12px_var(--color-wefit-ink)]"
          id="footer-title"
        >
          Bring Your Whole Life Together.{" "}
          <span className="block text-wefit-lime">
            Join WeFit Early Access.
          </span>
        </h2>

        <HomeEarlyAccessLink className="mt-6 px-8 md:mt-8" />
      </div>
    </footer>
  )
}
