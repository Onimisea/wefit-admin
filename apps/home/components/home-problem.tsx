import Image from "next/image"

export function HomeProblem() {
  return (
    <section
      aria-labelledby="problem-title"
      className="relative isolate mx-auto grid w-[90%] grid-cols-1 items-center gap-6 py-6 md:gap-8 md:py-8 tablet-md:grid-cols-2"
      id="why-wefit"
      tabIndex={-1}
    >
      <Image
        src="/home/problem-corner-glow.png"
        alt=""
        width={1036}
        height={339}
        className="pointer-events-none absolute right-0 bottom-0 -z-10 h-auto w-full max-w-xl"
        unoptimized
      />

      <div className="mx-auto w-full max-w-xl text-center tablet-md:col-start-2 tablet-md:row-start-1 tablet-md:text-left">
        <p className="mb-2 text-xs font-bold tracking-[0.35em] text-wefit-lime uppercase">
          The Problem
        </p>

        <h2
          className="font-heading text-[clamp(1.625rem,1rem+3vw,3rem)]/tight font-bold text-balance"
          id="problem-title"
        >
          <span className="max-tablet-md:block">You’re trying to do the</span>{" "}
          <span className="text-wefit-lime max-tablet-md:block">right things.</span>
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

      <div className="relative mx-auto aspect-square w-full max-w-[clamp(20rem,55vw,28rem)] overflow-clip tablet-md:col-start-1 tablet-md:row-start-1">
        <Image
          src="/home/problem-artwork.png"
          alt="Fitness, meditation, growth, money, and goals app tiles float above a phone."
          width={1109}
          height={1162}
          className="absolute inset-x-0 -bottom-[7%] h-auto w-full"
          unoptimized
        />
      </div>
    </section>
  )
}
