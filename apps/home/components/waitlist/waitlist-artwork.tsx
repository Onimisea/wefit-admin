import Image from "next/image"

// Feather the canvas edges and hide the text next to the phones.
const maskImage = [
  "linear-gradient(to bottom, transparent, #000 2%, #000 96%, transparent)",
  "linear-gradient(to right, transparent, #000 1.25%)",
  "linear-gradient(to right, transparent 5.5%, #000 12%)",
  "radial-gradient(ellipse 10% 22% at 5% 38%, #000 67%, transparent)",
].join(", ")

export function WaitlistArtwork() {
  return (
    <Image
      alt="Two phones showing the WeFit Prevent home screen and Health Map"
      className="tablet-lg:max-lg:self-center mx-auto h-auto w-full max-w-sm lg:max-w-none"
      height={628}
      preload
      src="/waitlist/hero-phones.webp"
      style={{ maskComposite: "intersect, intersect, add", maskImage }}
      unoptimized
      width={544}
    />
  )
}
