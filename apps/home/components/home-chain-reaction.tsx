import {
  Brain,
  ChevronRight,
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
      className="tablet-md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] tablet-md:gap-16 mx-auto grid w-4/5 grid-cols-1 items-center gap-[66px] py-[15%] md:py-[8%] lg:gap-8"
      id="chain-reaction"
      tabIndex={-1}
    >
      <div className="tablet-md:text-left mx-auto w-full max-w-xl text-center">
        <p className="mb-2 text-[0.625rem] font-bold tracking-[0.2em] text-wefit-lime uppercase md:text-xs md:tracking-[0.35em]">
          The Chain Reaction
        </p>

        <h2
          className="font-heading text-[clamp(1.125rem,4vw,2.25rem)]/tight font-bold text-balance xl:text-5xl/tight"
          id="reaction-title"
        >
          <span className="max-lg:block">Here’s what actually happens</span>{" "}
          <em className="text-wefit-lime not-italic max-lg:block">
            in a life.
          </em>
        </h2>

        <p className="mt-4 text-sm leading-relaxed text-pretty md:text-base">
          Financial pressure can raise your work stress, cut into your sleep,
          reduce your <span className="text-wefit-coral">exercise</span>, worsen
          what you eat, push your blood pressure up, drain your focus &mdash;
          and make the financial pressure worse.
        </p>
      </div>

      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 md:gap-6">
        <ol
          aria-label="The chain reaction"
          className="mobile-sm:[--chain-columns:3] mx-auto flex w-full max-w-md flex-wrap justify-center gap-y-6 text-center text-sm/tight font-bold [--chain-columns:2] min-[60rem]:[--chain-columns:4] lg:max-w-none lg:flex-nowrap lg:gap-y-0 lg:text-xs/tight"
          role="list"
        >
          {chainReaction.map(({ Icon, label }, index) => (
            <li
              className="group max-mobile-sm:nth-6:[--connector-columns:1.5] mobile-sm:max-[60rem]:nth-6:[--connector-columns:2] relative flex min-w-0 basis-[calc(100%/var(--chain-columns))] flex-col items-center gap-2 px-1 min-[60rem]:max-lg:nth-4:[--connector-columns:3.5] lg:flex-1"
              key={label}
            >
              <Icon
                aria-hidden="true"
                className="size-9 shrink-0 rounded-full border border-transparent p-2 [background:linear-gradient(var(--background),var(--background))_padding-box,linear-gradient(to_right,var(--color-wefit-coral),var(--color-wefit-lime))_border-box]"
              />
              <span className="max-w-full wrap-anywhere">{label}</span>
              {index < chainReaction.length - 1 && (
                <span
                  aria-hidden="true"
                  className="max-mobile-sm:group-even:block mobile-sm:max-[60rem]:group-nth-[3n]:block pointer-events-none absolute inset-0 hidden before:absolute before:top-[1.125rem] before:right-px before:left-[calc(50%+1.3125rem)] before:border-t before:border-wefit-lime/45 after:absolute after:top-[1.125rem] after:right-px after:-bottom-3 after:w-[calc(var(--connector-columns,var(--chain-columns))*100%+5px)] after:rounded-br-md after:border-r after:border-b after:border-wefit-lime/45 min-[60rem]:max-lg:group-nth-[4n]:block"
                />
              )}
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className="max-mobile-sm:group-odd:block mobile-sm:max-[60rem]:group-nth-[3n+1]:block pointer-events-none absolute -top-3 right-[calc(50%+1.625rem)] -left-1.5 hidden h-[1.875rem] rounded-bl-md border-b border-l border-wefit-lime/45 min-[60rem]:max-lg:group-nth-[4n+1]:block"
                >
                  <ChevronRight
                    className="absolute -right-2 -bottom-[9px] size-4 text-wefit-lime/75"
                    strokeWidth={1.75}
                  />
                </span>
              )}
              {index < chainReaction.length - 1 && (
                <ChevronRight
                  aria-hidden="true"
                  className="max-mobile-sm:group-even:hidden mobile-sm:max-[60rem]:group-nth-[3n]:hidden absolute top-2.5 -right-2 size-4 text-wefit-lime/75 min-[60rem]:max-lg:group-nth-[4n]:hidden"
                  strokeWidth={1.75}
                />
              )}
            </li>
          ))}
        </ol>

        <blockquote className="mx-auto max-w-lg px-1 text-center font-heading text-base/tight font-bold italic md:px-3 md:text-xl/tight lg:px-0 xl:text-2xl/tight">
          You can’t fix a connected system one piece at a time.
        </blockquote>
      </div>
    </section>
  )
}
