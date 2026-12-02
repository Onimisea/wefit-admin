export function HomeProblem() {
  return (
    <section
      aria-labelledby="problem-title"
      className="tablet-landscape:min-h-[clamp(18rem,29vw,26rem)] tablet-landscape:grid-cols-[43%_1fr] tablet-landscape:items-center tablet-landscape:py-8 relative grid gap-4 pt-8"
      id="why-wefit"
      tabIndex={-1}
    >
      <div
        className="bg-wefit-problem tablet-landscape:pointer-events-none tablet-landscape:absolute tablet-landscape:inset-0 tablet-landscape:row-auto tablet-landscape:aspect-auto tablet-landscape:max-w-none row-start-2 mx-auto aspect-[1.43] w-full max-w-lg"
        role="img"
        aria-label="Five apps float above a phone: fitness, meditation, growth, money and goals."
      />
      <div className="px-home-gutter tablet-landscape:col-start-2 tablet-landscape:pl-0 relative row-start-1">
        <p className="mb-2 text-xs font-bold tracking-[0.35em] text-wefit-lime uppercase">
          The Problem
        </p>
        <h2
          className="tablet:text-5xl/tight font-heading text-3xl/tight font-bold text-balance"
          id="problem-title"
        >
          You’re trying to do the right things.
        </h2>
        <div className="mt-4 space-y-3 text-base leading-relaxed">
          <p className="text-pretty">
            A fitness app for your body. A meditation app for your mind. A
            course for your skills. A budget sheet for your money. A list of
            goals you wrote in January.
          </p>
          <p>
            And still,{" "}
            <strong className="text-wefit-coral">
              something doesn’t add up.
            </strong>
          </p>
          <p>Each app sees one slice of you. None of them sees the whole.</p>
        </div>
      </div>
    </section>
  )
}
