import { Leaf, Stethoscope, UsersRound } from "lucide-react"

const advisors = [
  { Icon: Stethoscope, label: "Clinical", detail: "Advisors" },
  { Icon: Leaf, label: "Wellbeing", detail: "Experts" },
  { Icon: UsersRound, label: "Health & Life", detail: "Specialists" },
]

export function HomeAdvisors() {
  return (
    <aside
      className="lg:text-shadow-wefit-hero mt-3 flex flex-wrap items-center gap-3 lg:mt-7"
      aria-label="WeFit advisors"
    >
      <p className="text-[10px] font-bold md:text-xs xl:text-sm">
        Built with licensed professionals
      </p>
      <ul className="flex flex-wrap gap-4" role="list">
        {advisors.map(({ Icon, label, detail }) => (
          <li
            className="flex items-center gap-1.5 text-[7px] leading-tight font-bold md:text-[9px] xl:text-[11px]"
            key={label}
          >
            <Icon aria-hidden="true" className="size-5 shrink-0" />
            <span>
              {label}
              <br />
              {detail}
            </span>
          </li>
        ))}
      </ul>
    </aside>
  )
}
