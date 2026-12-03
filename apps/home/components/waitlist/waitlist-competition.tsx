import { Card } from "@workspace/ui/components/card"
import { buttonVariants } from "@workspace/ui/lib/button-variants"
import { cn } from "@workspace/ui/lib/utils"
import { ArrowRight, Trophy, UsersRound } from "lucide-react"
import Link from "next/link"

import { WaitlistArtwork } from "./waitlist-artwork"

const highlights = [
  {
    icon: UsersRound,
    title: "Build healthy habits",
    description: "Simple, guided challenges for real life.",
  },
  {
    icon: Trophy,
    title: "Win exciting rewards",
    description: "Prizes, recognition and more.",
  },
  {
    icon: UsersRound,
    title: "Be part of a supportive community",
    description: "Move, learn and grow together.",
  },
]

export function WaitlistCompetition() {
  return (
    <Card
      aria-labelledby="waitlist-competition-title"
      className="mx-home-gutter relative isolate grid items-center gap-6 overflow-hidden rounded-2xl bg-wefit-ink p-5 md:grid-cols-2 md:p-6 lg:mx-[2.5%] lg:mt-[3.4%] lg:min-h-[clamp(21.75rem,34vw,30.625rem)] lg:grid-cols-[1.29fr_1fr] lg:gap-8 lg:py-5 lg:ps-[5%] lg:pe-[26.5%] xl:py-7"
      role="region"
    >
      <div>
        <p className="mb-3 flex w-fit items-center gap-2 rounded-full bg-wefit-forest/30 px-2 py-1 text-xs/5 font-bold tracking-wider text-wefit-coral uppercase">
          <Trophy aria-hidden="true" className="size-5 shrink-0" />
          January challenge
        </p>
        <h2
          id="waitlist-competition-title"
          className="font-heading text-3xl/[1.08] font-bold lg:text-[2.625rem]/[1.04] xl:text-5xl/[1.06]"
        >
          WeFit <span className="text-wefit-lime">Wellness</span> Competition
        </h2>
        <p className="mt-3 max-w-prose text-base/6 text-wefit-text-secondary">
          Join the waitlist for a chance to qualify for our Wellness Competition
          coming up in January. Compete, build healthy habits and win exciting
          rewards.
        </p>
        <Link
          className={cn(
            buttonVariants({ variant: "secondary" }),
            "focus-visible:wefit-focus! mt-4 min-h-11.5 min-w-40 rounded-[1.25rem] px-5 text-sm font-bold transition-none lg:min-w-55 xl:min-h-14 xl:min-w-64 xl:text-base"
          )}
          href="#join-waitlist"
        >
          Join the waitlist <ArrowRight aria-hidden="true" />
        </Link>
      </div>
      <ul className="grid gap-2.5">
        {highlights.map(({ icon: Icon, title, description }) => (
          <li
            className="flex min-h-19.5 items-center gap-3 rounded-2xl bg-wefit-forest/25 p-3 lg:gap-3.5 xl:px-4 xl:py-4.5"
            key={title}
          >
            <Icon
              aria-hidden="true"
              className="size-11 shrink-0 rounded-xl bg-wefit-lime/10 p-2.5 text-wefit-lime"
            />
            <div>
              <h3 className="text-sm/5 font-bold">{title}</h3>
              <p className="mt-0.5 text-sm/5 text-wefit-text-secondary lg:text-xs/[1.45] xl:text-sm/5">
                {description}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <WaitlistArtwork
        name="trophy"
        className="mx-auto w-full max-w-56 md:max-lg:col-span-2 lg:absolute lg:inset-e-px lg:bottom-px lg:-z-10 lg:w-[27.55%] lg:max-w-none"
      />
    </Card>
  )
}
