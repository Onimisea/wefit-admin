import { cn } from "@workspace/ui/lib/utils"
import Image from "next/image"

const source = {
  src: "/waitlist/launch-artwork.webp",
  width: 1024,
  height: 1536,
}

// Both windows use pixel coordinates from the same source image.
const artwork = {
  phones: {
    alt: "Two phones showing the WeFit Prevent home screen and Health Map",
    bounds: { x: 480, y: 96, width: 544, height: 628 },
    maskComposite: "intersect, intersect, add",
    // Feather the canvas edges and hide the text next to the phones.
    maskImage: [
      "linear-gradient(to bottom, transparent, #000 2%, #000 96%, transparent)",
      "linear-gradient(to right, transparent, #000 1.25%)",
      "linear-gradient(to right, transparent 5.5%, #000 12%)",
      "radial-gradient(ellipse 10% 22% at 5% 38%, #000 67%, transparent)",
    ].join(", "),
  },
  trophy: {
    alt: "",
    bounds: { x: 730, y: 950, width: 268, height: 330 },
    maskComposite: "intersect",
    maskImage: [
      "linear-gradient(to bottom, transparent, #000 8%, #000 94%, transparent)",
      "linear-gradient(to right, transparent, #000 7%)",
    ].join(", "),
  },
} as const

export function WaitlistArtwork({
  name,
  className,
}: {
  name: keyof typeof artwork
  className: string
}) {
  const { alt, bounds, maskComposite, maskImage } = artwork[name]
  const { x, y, width, height } = bounds

  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ aspectRatio: `${width} / ${height}`, maskComposite, maskImage }}
    >
      <Image
        alt={alt}
        className="absolute h-auto max-w-none"
        preload={name === "phones"}
        style={{
          insetInlineStart: `${(-100 * x) / width}%`,
          top: `${(-100 * y) / height}%`,
          width: `${(100 * source.width) / width}%`,
        }}
        unoptimized
        {...source}
      />
    </div>
  )
}
