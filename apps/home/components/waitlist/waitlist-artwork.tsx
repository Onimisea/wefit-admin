import { cn } from "@workspace/ui/lib/utils"
import Image from "next/image"

const source = {
  src: "/waitlist/launch-artwork.webp",
  width: 1024,
  height: 1536,
}

const phoneCrop = { x: 480, y: 96, width: 544, height: 628 }
// Feather the canvas edges and hide the text next to the phones.
const maskImage = [
  "linear-gradient(to bottom, transparent, #000 2%, #000 96%, transparent)",
  "linear-gradient(to right, transparent, #000 1.25%)",
  "linear-gradient(to right, transparent 5.5%, #000 12%)",
  "radial-gradient(ellipse 10% 22% at 5% 38%, #000 67%, transparent)",
].join(", ")

export function WaitlistArtwork({ className }: { className: string }) {
  const { x, y, width, height } = phoneCrop

  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{
        aspectRatio: `${width} / ${height}`,
        maskComposite: "intersect, intersect, add",
        maskImage,
      }}
    >
      <Image
        alt="Two phones showing the WeFit Prevent home screen and Health Map"
        className="absolute h-auto max-w-none"
        preload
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
