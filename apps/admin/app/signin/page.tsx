import { Card } from "@workspace/ui/components/card"
import { PageFrame } from "@workspace/ui/components/page-frame"
import type { Metadata } from "next"
import Image from "next/image"

import { SigninForm, SigninIntro } from "./signin-form"

export const metadata: Metadata = {
  title: "Signin | WeFit Admin",
}

export default function SigninPage() {
  return (
    <Card className="signin-split:[--signin-gutter:4.5%] signin-split:[&>#top]:grid-rows-1 relative isolate block min-h-svh overflow-hidden rounded-none bg-[#031f1b] bg-[radial-gradient(ellipse_at_75%_52%,#074136,#031f1b_66%)] p-0 text-white ring-0 [--signin-gutter:clamp(1rem,6vw,5rem)] [--signin-logo-width:clamp(7.5rem,14vw,13.5rem)] [&>#top]:grid [&>#top]:min-h-svh [&>#top]:grid-rows-[auto_1fr]">
      <Image
        src="/signin/glows.webp"
        alt=""
        fill
        unoptimized
        sizes="100vw"
        className="signin-split:object-center signin-split:opacity-85 pointer-events-none -z-10 object-cover object-[65%_center] opacity-50"
      />
      <PageFrame
        header={
          <Image
            src="/signin/wefit-logo.webp"
            alt="WeFit"
            width={450}
            height={267}
            unoptimized
            className="signin-split:z-20 signin-split:col-start-1 signin-split:row-start-1 signin-split:mt-6 mt-4 ml-(--signin-gutter) h-auto w-(--signin-logo-width)"
          />
        }
        className="signin-split:col-start-1 signin-split:row-start-1 signin-split:grid-rows-1 signin-split:justify-items-start signin-split:py-[calc(var(--signin-logo-width)*267/450+2rem)] grid min-w-0 grid-cols-1 grid-rows-[1fr_auto] items-center justify-items-center gap-5 px-(--signin-gutter) pt-5 md:gap-7"
      >
        <Card className="signin-split:w-[47%] relative z-10 w-full gap-0 rounded-none bg-transparent p-0 text-inherit ring-0">
          <SigninIntro />
          <SigninForm />
        </Card>
        <Image
          src="/signin/portrait.webp"
          alt=""
          width={1071}
          height={1469}
          unoptimized
          className="signin-split:absolute signin-split:right-[6%] signin-split:bottom-0 signin-split:max-h-[79%] signin-split:w-auto signin-split:max-w-[min(42%,48rem)] pointer-events-none h-auto w-[min(92%,18rem)]"
        />
      </PageFrame>
    </Card>
  )
}
