import Image from "next/image"

export function HomeFooterRibbons() {
  return (
    <Image
      src="/home/wefit-footer-glows-original.png"
      alt=""
      width={1024}
      height={272}
      className="pointer-events-none absolute inset-x-0 top-12 -z-10 h-[min(calc(100%_-_6rem),max(12rem,26.5625vw))] w-full"
      unoptimized
    />
  )
}
