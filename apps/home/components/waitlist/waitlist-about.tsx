import { Fingerprint, Rainbow, ShieldCheck } from "lucide-react"
import Image from "next/image"

const principles = [
  {
    icon: ShieldCheck,
    title: "Evidence-informed",
    description: "Built on trusted preventive-health principles.",
  },
  {
    icon: Fingerprint,
    title: "Personalised",
    description: "Tailored to your unique health profile and goals.",
  },
  {
    icon: Rainbow,
    title: "Ongoing support",
    description: "A long-term partner in your health journey.",
  },
]

export function WaitlistAbout() {
  return (
    <section
      aria-labelledby="waitlist-about-title"
      className="mx-auto mt-10 w-4/5 scroll-mt-6 pb-16"
      id="about"
    >
      <div className="tablet-lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] tablet-lg:grid-rows-[auto_1fr] tablet-lg:gap-x-8 tablet-lg:text-left grid gap-y-8 text-center lg:gap-x-12 xl:gap-x-14">
        <div className="tablet-lg:col-start-2 tablet-lg:row-start-1">
          <h2
            id="waitlist-about-title"
            className="max-tablet-lg:text-balance tablet-lg:text-[clamp(2rem,4.2vw,2.75rem)]/[1.08] font-heading text-[clamp(1.75rem,6.6vw,2.75rem)]/[1.08] font-bold lg:text-[clamp(2.75rem,4.1vw,3.75rem)]/[1.08]"
          >
            A preventive health platform designed for{" "}
            <span className="whitespace-nowrap text-wefit-lime">real life</span>
          </h2>
          <p className="tablet-lg:mx-0 mx-auto mt-4 max-w-prose text-base/6 text-wefit-text-secondary lg:text-lg/7">
            WeFit Prevent helps you understand what your health needs now, take
            the next meaningful action, and stay ahead for a healthier, longer
            and more fulfilling life.
          </p>
        </div>
        <Image
          alt="An older couple smiling together by a window"
          className="tablet-lg:col-start-1 tablet-lg:row-span-2 tablet-lg:row-start-1 tablet-lg:aspect-[2/3] aspect-[5/4] w-full self-start rounded-3xl object-cover object-[center_32%] md:aspect-[4/3]"
          height={1536}
          src="/waitlist/about-couple.webp"
          unoptimized
          width={1024}
        />
        <div
          id="what-to-expect"
          className="tablet-lg:col-start-2 tablet-lg:row-start-2 scroll-mt-6"
        >
          <h3 className="font-heading text-[clamp(1.75rem,3.1vw,2.75rem)]/tight font-bold">
            What to expect
          </h3>
          <ul className="mt-2" role="list">
            {principles.map(({ icon: Icon, title, description }) => (
              <li
                className="tablet-lg:flex-row tablet-lg:gap-4 flex flex-col items-center gap-3 py-4 lg:gap-6"
                key={title}
              >
                <Icon
                  aria-hidden="true"
                  className="size-8 shrink-0 text-wefit-lime lg:size-10 xl:size-12"
                  strokeWidth={1.5}
                />
                <div>
                  <h4 className="font-heading text-xl/tight font-bold xl:text-2xl/tight">
                    {title}
                  </h4>
                  <p className="mt-1 text-base/6 text-wefit-text-secondary lg:text-lg/7">
                    {description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
