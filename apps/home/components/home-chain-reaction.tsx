import {
  ArrowDown,
  Brain,
  Coins,
  Crosshair,
  Footprints,
  HeartPulse,
  Moon,
  Utensils,
} from "lucide-react"

const chainReaction = [
  { Icon: Coins, label: "Financial pressure" },
  { Icon: Brain, label: "Work stress" },
  { Icon: Moon, label: "Poor sleep" },
  { Icon: Footprints, label: "Less exercise" },
  { Icon: Utensils, label: "Worse diet" },
  { Icon: HeartPulse, label: "Higher blood pressure" },
  { Icon: Crosshair, label: "Lower focus" },
]

export function HomeChainReaction() {
  return (
    <section
      aria-labelledby="reaction-title"
      className="px-home-gutter tablet-landscape:min-h-[clamp(18rem,28vw,25.25rem)] tablet-landscape:bg-[url('/home/chain-reaction.webp')] tablet-landscape:bg-size-[100%_100%] tablet-landscape:bg-no-repeat tablet-landscape:px-[5.6%] relative py-8"
    >
      <div className="tablet-landscape:max-w-[37%] max-w-lg">
        <p className="mb-2 text-xs font-bold tracking-[0.35em] text-wefit-lime uppercase">
          The Chain Reaction
        </p>
        <h2
          className="desktop:text-4xl/tight font-heading text-3xl/tight font-bold"
          id="reaction-title"
        >
          Here’s what actually happens{" "}
          <em className="text-wefit-lime not-italic">in a life.</em>
        </h2>
        <p className="mt-3 text-base leading-snug text-pretty">
          Financial pressure can raise your work stress, cut into your sleep,
          reduce your{" "}
          <span className="underline underline-offset-[0.17em]">exercise</span>,
          worsen what you eat, push your blood pressure up, drain your focus
          &mdash; and make the financial pressure worse.
        </p>
      </div>
      <ol
        aria-label="The chain reaction"
        className="tablet-landscape:absolute tablet-landscape:top-[37.5%] tablet-landscape:left-[40.7%] tablet-landscape:mt-0 tablet-landscape:w-[55.4%] tablet-landscape:grid-cols-7 tablet-landscape:gap-0 tablet-landscape:text-center tablet-landscape:text-xs/tight mt-5 grid gap-2 text-sm/tight font-bold"
        role="list"
      >
        {chainReaction.map(({ Icon, label }, index) => (
          <li
            className="tablet-landscape:grid-cols-1 tablet-landscape:justify-items-center tablet-landscape:gap-0 grid grid-cols-[2.25rem_1fr] items-center gap-2"
            key={label}
          >
            <span className="tablet-landscape:hidden grid size-9 place-items-center rounded-full border border-wefit-lime">
              <Icon aria-hidden="true" className="size-4" />
            </span>
            <span className="tablet-landscape:max-w-16">{label}</span>
            {index < chainReaction.length - 1 && (
              <ArrowDown
                aria-hidden="true"
                className="tablet-landscape:hidden size-4 justify-self-center"
              />
            )}
          </li>
        ))}
      </ol>
      <blockquote className="tablet-landscape:absolute tablet-landscape:top-[70%] tablet-landscape:right-home-gutter tablet-landscape:left-[48%] tablet-landscape:mt-0 desktop:text-3xl/tight mt-6 border-s-2 border-wefit-lime ps-3 font-heading text-2xl/tight font-bold italic">
        You can’t fix a connected system one piece at a time.
      </blockquote>
    </section>
  )
}
