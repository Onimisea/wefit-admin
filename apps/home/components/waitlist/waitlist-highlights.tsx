import Image from "next/image"

const highlights = [
  {
    artwork: "heart",
    title: "Understand your risks",
    description: "Get a clear picture of what matters for you.",
  },
  {
    artwork: "target",
    title: "Take the right actions",
    description: "Personalised, practical and achievable.",
  },
  {
    artwork: "ridge",
    title: "Stay ahead",
    description: "Prevent problems before they become serious.",
  },
  {
    artwork: "sunrise",
    title: "A healthier, brighter you",
    description: "More energy, capability and peace of mind.",
  },
]

export function WaitlistHighlights() {
  return (
    <section
      aria-labelledby="waitlist-benefits-title"
      id="why-wefit"
      className="mx-auto mt-10 w-4/5 scroll-mt-6 lg:mt-0 lg:py-8"
    >
      <h2 className="sr-only" id="waitlist-benefits-title">
        Why WeFit
      </h2>
      <ul
        className="grid gap-x-6 gap-y-7 md:grid-cols-2 lg:grid-cols-4 lg:gap-x-8"
        role="list"
      >
        {highlights.map(({ artwork, title, description }) => (
          <li
            className="grid items-center gap-y-3 md:grid-cols-[6.75rem_minmax(0,1fr)] md:gap-x-3.5 lg:grid-cols-1 lg:content-start lg:gap-y-5"
            key={title}
          >
            <Image
              alt=""
              className="mx-auto h-auto w-full max-w-40 mask-y-from-85% mask-x-from-90% md:max-w-none"
              height={320}
              src={`/waitlist/benefits-${artwork}.webp`}
              unoptimized
              width={424}
            />
            <div className="mx-auto w-full max-w-xs text-center md:max-w-none">
              <h3 className="font-heading text-2xl/[1.14] font-bold lg:mx-auto lg:min-h-[2lh] lg:max-w-[14ch] lg:text-[clamp(1.75rem,2.4vw,2.25rem)]/[1.14] lg:text-balance">
                {title}
              </h3>
              <p className="mt-1.5 text-base/[1.4] text-wefit-text-secondary lg:text-lg/6">
                {description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
