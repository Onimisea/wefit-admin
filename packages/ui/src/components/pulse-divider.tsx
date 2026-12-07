import { Card } from "@workspace/ui/components/card"
import { Separator } from "@workspace/ui/components/separator"
import { cn } from "@workspace/ui/lib/utils"

const waveBackground =
  "bg-transparent [background-image:var(--background-image-wefit-pulse-wave)]"

// The glow and stroke share the same silhouette.
const waveShape =
  "[clip-path:polygon(0_52%,_calc(50%_-_var(--pulse-width)_*_0.53)_52%,_calc(50%_-_var(--pulse-width)_*_0.46)_43%,_calc(50%_-_var(--pulse-width)_*_0.3)_65%,_calc(50%_-_var(--pulse-width)_*_0.025)_8%,_calc(50%_+_var(--pulse-width)_*_0.24)_75%,_calc(50%_+_var(--pulse-width)_*_0.41)_24%,_calc(50%_+_var(--pulse-width)_*_0.52)_52%,_100%_52%,_100%_calc(52%_+_var(--coral-stroke-thickness,_var(--wave-thickness))),_72%_calc(52%_+_var(--coral-stroke-thickness,_var(--wave-thickness))),_calc(50%_+_var(--pulse-width)_*_0.48)_calc(52%_+_var(--wave-thickness)),_calc(50%_+_var(--pulse-width)_*_0.415)_36%,_calc(50%_+_var(--pulse-width)_*_0.245)_90%,_calc(50%_-_var(--pulse-width)_*_0.028)_20%,_calc(50%_-_var(--pulse-width)_*_0.29)_77%,_calc(50%_-_var(--pulse-width)_*_0.475)_48%,_calc(50%_-_var(--pulse-width)_*_0.51)_calc(52%_+_var(--wave-thickness)),_0_calc(52%_+_var(--wave-thickness)))]"

export function PulseDivider({
  className,
  ...props
}: {
  className?: string
  "data-slot"?: string
}) {
  return (
    <Card
      aria-hidden="true"
      className={cn(
        "pointer-events-none relative block h-[clamp(4rem,6vw,6rem)] overflow-clip rounded-none bg-transparent [mask-image:linear-gradient(90deg,transparent,black_9%_91%,transparent)] p-0 ring-0 [--pulse-width:clamp(3.5rem,6.5vw,5.75rem)]",
        className
      )}
      data-slot="pulse-divider"
      {...props}
    >
      <Card
        data-slot="pulse-divider-glow"
        className="absolute inset-x-0 inset-y-[12%] block [transform:scaleX(-1)] rounded-none bg-transparent [mask-image:linear-gradient(90deg,black_50%,rgb(0_0_0_/_40%)_79%)] p-0 opacity-85 ring-0 [filter:blur(clamp(4px,0.65vw,10px))] [--wave-thickness:clamp(5px,0.8vw,12px)]"
      >
        <Card
          className={cn(
            "absolute inset-0 block rounded-none p-0 ring-0",
            waveBackground,
            waveShape
          )}
        />
      </Card>
      <Separator
        className={cn(
          "absolute inset-x-0 inset-y-[12%] h-auto! w-auto! [transform:scaleX(-1)] [--coral-stroke-thickness:calc(var(--wave-thickness)/2)] [--wave-thickness:clamp(1.5px,0.15vw,2.5px)]",
          waveBackground,
          waveShape
        )}
      />
    </Card>
  )
}
