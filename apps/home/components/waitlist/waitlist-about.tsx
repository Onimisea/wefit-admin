import { Brain, RefreshCw, ShieldCheck } from "lucide-react"

const principles = [
  {
    icon: ShieldCheck,
    title: "Evidence-informed",
    description: "Built on trusted preventive-health principles.",
  },
  {
    icon: Brain,
    title: "Personalised",
    description: "Tailored to your unique health profile and goals.",
  },
  {
    icon: RefreshCw,
    title: "Ongoing support",
    description: "A long-term partner in your health journey.",
  },
]

export function WaitlistAbout() {
  return (
    <section
      aria-labelledby="waitlist-about-title"
      className="px-home-gutter grid scroll-mt-6 gap-6 lg:mt-[4.1%] lg:grid-cols-[47.5%_1fr] lg:gap-0 lg:ps-[4.4%] lg:pe-[2.5%]"
      id="about"
    >
      <div className="lg:pe-6">
        <h2
          id="waitlist-about-title"
          className="text-[1.75rem]/[1.17] font-bold xl:text-4xl/[1.14]"
        >
          A preventive health platform designed for{" "}
          <span className="text-wefit-lime">real life</span>
        </h2>
        <p className="mt-3 text-base/6 text-wefit-text-secondary">
          WeFit Prevent helps you understand what your health needs now, take
          the next meaningful action, and stay ahead for a healthier, longer and
          more fulfilling life.
        </p>
      </div>
      <div
        id="what-to-expect"
        className="scroll-mt-6 lg:border-s lg:border-wefit-border-subtle lg:ps-7.5"
      >
        <h3 className="sr-only">What to expect</h3>
        <ul className="grid gap-5 text-sm/5 md:grid-cols-3 xl:text-base/6">
          {principles.map(({ icon: Icon, title, description }) => (
            <li key={title}>
              <Icon
                aria-hidden="true"
                className="mb-3 size-11 rounded-2xl bg-wefit-forest/45 p-2.5 text-wefit-lime"
              />
              <h4 className="font-bold">{title}</h4>
              <p className="mt-1 text-wefit-text-secondary">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
