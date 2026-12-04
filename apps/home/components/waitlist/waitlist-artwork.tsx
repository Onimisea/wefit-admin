import Image from "next/image"

export function WaitlistArtwork() {
  return (
    <Image
      alt="Two phones showing the WeFit Prevent home screen and Health Map"
      className="tablet-lg:max-lg:self-center mx-auto h-auto w-full max-w-sm lg:max-w-none"
      height={628}
      preload
      src="/waitlist/hero-phones.webp"
      unoptimized
      width={544}
    />
  )
}
