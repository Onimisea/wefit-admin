import { LinkButton } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { PageFrame } from "@workspace/ui/components/page-frame"
import { pillSubmitClassName } from "@workspace/ui/components/pill-form-controls"

import { Heading } from "@/components/overview/overview-aria"

export default function NotFound() {
  return (
    <PageFrame className="grid min-h-svh place-items-center p-6">
      <Card className="w-full max-w-sm items-start gap-4 p-6">
        <Heading level={1} className="text-3xl font-bold">
          Page not found
        </Heading>
        <LinkButton href="/" className={pillSubmitClassName}>
          Back to Overview
        </LinkButton>
      </Card>
    </PageFrame>
  )
}
