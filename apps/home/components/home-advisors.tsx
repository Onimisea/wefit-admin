import { Leaf, Stethoscope, UsersRound } from "lucide-react"

const advisors = [
  { Icon: Stethoscope, label: "Clinical", detail: "Advisors" },
  { Icon: Leaf, label: "Wellbeing", detail: "Experts" },
  { Icon: UsersRound, label: "Health & Life", detail: "Specialists" },
]

export function HomeAdvisors() {
  return (
    <section
      className="flex max-w-[90%] flex-col items-center justify-center gap-6 md:gap-9 xl:gap-12 py-[5%] mx-auto"
      aria-label="WeFit advisors"
    >
      <h3 className="text-[12px] font-bold md:text-[18px] xl:text-[24px] capitalize text-center">
        Built with licensed professionals
      </h3>
      <ul className="flex flex-wrap justify-center gap-6 md:gap-24 md:w-[50%] w-full" role="list">
        {advisors.map(({ Icon, label, detail }) => (
          <li
            className="flex flex-col items-center justify-center gap-4 "
            key={label}
          >
            <Icon aria-hidden="true" className="size-6 shrink-0 text-wefit-coral" />
            <span className="text-center text-[7px] leading-tight font-bold md:text-[9px] xl:text-[16px]">
              {label}
              <br />
              {detail}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
