import { Check } from "lucide-react"
import Image from "next/image"

const observations = [
  "Your sleep has been declining for three weeks.",
  "Your work hours went up over the same period.",
  "Your stress markers are higher than normal.",
  "You’ve done less exercise and ordered more takeout.",
]

export function HomeHowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-title"
      className="mx-auto w-4/5 py-10 md:py-14"
      id="how-it-works"
      tabIndex={-1}
    >
      <div className="flex flex-col items-center gap-8 text-base leading-relaxed md:flex-row md:justify-between md:gap-[6%]">
        <div className="w-full md:w-1/2 md:shrink-0">
          <div className="space-y-6">
            <div className="text-center md:text-left">
              <p className="mb-2 text-xs font-bold tracking-[0.25em] text-balance text-wefit-lime uppercase">
                What it looks like when it works
              </p>

              <h2
                className="mx-auto max-w-[24ch] font-heading text-[clamp(1.625rem,1rem+2.4vw,2.75rem)]/tight font-bold text-balance md:mx-0"
                id="how-it-works-title"
              >
                Imagine WeFit noticing what{" "}
                <span className="text-wefit-lime">no separate app</span> would.
              </h2>
            </div>

            <ul className="mx-auto w-fit space-y-3 md:mx-0" role="list">
              {observations.map((observation) => (
                <li className="flex items-start gap-2.5" key={observation}>
                  <Check
                    aria-hidden="true"
                    className="mt-1 size-4 shrink-0 text-wefit-lime"
                    strokeWidth={3}
                  />
                  {observation}
                </li>
              ))}
            </ul>

            <p className="text-center text-pretty md:text-left">
              Instead of five separate tips, WeFit sees the pattern, understands
              your context, and gives you one clear next step that fits your
              life right now &mdash; like a short sleep reset, a simpler meal
              plan and a realistic movement target.
            </p>
          </div>
        </div>

        <div className="w-full md:order-first md:w-md md:min-w-0">
          <Image
            alt="Two phones show the WeFit Health Map, with ratings for heart health, sleep and nutrition, and the Health Baseline screen."
            className="mx-auto h-auto w-full max-w-sm md:max-w-none"
            height={1401}
            src="/home/baseline-map-mockup.webp"
            unoptimized
            width={1123}
          />
        </div>
      </div>
    </section>
  )
}
