import {
  ChartNoAxesColumnIncreasing,
  Heart,
  Target,
  UserRound,
} from "lucide-react"

const highlights = [
  {
    icon: Heart,
    title: "Understand your risks",
    description: "Get a clear picture of what matters for you.",
  },
  {
    icon: Target,
    title: "Take the right actions",
    description: "Personalised, practical and achievable.",
  },
  {
    icon: ChartNoAxesColumnIncreasing,
    title: "Stay ahead",
    description: "Prevent problems before they become serious.",
  },
  {
    icon: UserRound,
    title: "A healthier, brighter you",
    description: "More energy, capability and peace of mind.",
  },
]

export function WaitlistHighlights() {
  return (
    <section
      aria-labelledby="waitlist-benefits-title"
      id="why-wefit"
      className="px-home-gutter scroll-mt-6 lg:mx-auto lg:w-[92%] lg:px-0"
    >
      <h2 className="sr-only" id="waitlist-benefits-title">
        Why WeFit
      </h2>
      <ul className="grid gap-5 md:grid-cols-2 lg:min-h-[min(16.6vw,15rem)] lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-wefit-border-subtle">
        {highlights.map(({ icon: Icon, title, description }) => (
          <li
            className="group border-t border-wefit-border-subtle pt-4 lg:border-t-0 lg:ps-7 lg:pe-3 lg:pt-0 lg:not-first:ps-9.5 xl:px-9"
            key={title}
          >
            <Icon
              aria-hidden="true"
              className="mb-2 size-14 rounded-2xl bg-wefit-coral/15 p-3.5 text-wefit-coral group-first:fill-current group-last:fill-current xl:mb-3 xl:size-18 xl:p-4.5"
            />
            <h3 className="max-w-48 font-heading text-[1.5rem]/[1.16] font-bold xl:text-[1.75rem]/[1.15]">
              {title}
            </h3>
            <p className="mt-1.5 text-base/[1.4] text-wefit-text-secondary xl:text-lg/6">
              {description}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
