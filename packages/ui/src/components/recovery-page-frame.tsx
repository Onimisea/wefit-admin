import { PageFrame } from "@workspace/ui/components/page-frame"
import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"

export function RecoveryPageFrame({
  background,
  homeLabel,
  className,
  children,
}: {
  background: string
  homeLabel: string
  className: string
  children: ReactNode
}) {
  return (
    <div className="relative isolate bg-wefit-ink">
      <Image
        src={background}
        alt=""
        fill
        unoptimized
        loading="eager"
        fetchPriority="low"
        className="pointer-events-none -z-10 object-fill"
      />
      <PageFrame
        header={
          <header className="mx-home-gutter border-b border-wefit-white/25 py-4 md:py-5">
            <Link
              href="/"
              aria-label={homeLabel}
              className="focus-visible:wefit-focus inline-flex rounded"
            >
              <Image
                src="/not-found/wefit-logo.png"
                alt="WeFit"
                width={1024}
                height={607}
                unoptimized
                loading="eager"
                className="h-auto w-28 md:w-36 xl:w-44"
              />
            </Link>
          </header>
        }
        className={className}
      >
        {children}
      </PageFrame>
    </div>
  )
}

export function RecoverySupportLink() {
  return (
    <Link
      href="https://www.instagram.com/wefit.wow/"
      aria-label="Contact support on Instagram"
      className="focus-visible:wefit-focus rounded-sm text-wefit-white underline underline-offset-4 hover:text-wefit-lime"
    >
      Contact support
    </Link>
  )
}
