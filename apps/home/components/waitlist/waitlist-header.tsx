import Image from "next/image"
import Link from "next/link"

export function WaitlistHeader() {
  return (
    <header className="mx-auto flex max-w-4/5 items-center justify-center py-7.5">
      <Link
        aria-label="WeFit homepage"
        className="focus-visible:wefit-focus inline-block"
        href="/"
      >
        <Image
          alt="WeFit"
          className="h-auto w-37.5"
          src="/home/wefit-logo.webp"
          width={450}
          height={267}
          unoptimized
        />
      </Link>
    </header>
  )
}
