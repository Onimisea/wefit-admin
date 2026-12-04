import Image from "next/image"

export function HomeShift() {
  return (
    <section
      aria-labelledby="shift-title"
      className="tablet-md:grid-cols-[27%_36%_27%] tablet-md:gap-x-[5%] mx-auto grid w-4/5 max-w-5xl grid-cols-1 items-center justify-center gap-y-6 py-10 text-center text-base leading-relaxed md:py-12 xl:text-xl"
      id="the-shift"
      tabIndex={-1}
    >
      <h2
        className="col-span-full row-start-1 mb-8 text-xs font-bold tracking-[0.35em] text-wefit-lime uppercase"
        id="shift-title"
      >
        The Shift
      </h2>

      <p className="tablet-md:col-start-1 tablet-md:row-start-2 mx-auto w-full max-w-md">
        All of it sits inside your{" "}
        <strong className="text-wefit-lime">Context</strong> &mdash; your
        family, your community, your money, your time, your location, your
        access to care.
      </p>

      <Image
        src="/home/wefit-shift-diagram.webp"
        alt="WeFit connects health, growth and life. Health includes your body, mind, resilience and long-term health. Growth includes your capability, habits and inner life. Life includes your purpose, work and financial wellbeing."
        width={1384}
        height={1037}
        className="tablet-md:col-start-2 tablet-md:row-start-2 mx-auto h-auto w-full max-w-sm"
        unoptimized
      />

      <div className="tablet-md:col-start-3 tablet-md:row-start-2 mx-auto w-full max-w-md space-y-5">
        <p>
          All of it is connected by{" "}
          <strong className="text-wefit-lime">one intelligence layer</strong>{" "}
          that sees how the pieces fit together.
        </p>
        <p>
          WeFit was built with{" "}
          <strong className="text-wefit-lime">licensed professionals</strong>,
          including clinical advisors, wellbeing experts, and health and life
          specialists.
        </p>
      </div>
    </section>
  )
}
