import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { ArrowRight, Mail } from "lucide-react"

export function WaitlistEmailPreview() {
  return (
    <section
      aria-label="Join the waitlist"
      className="focus-visible:wefit-focus @container mt-6 scroll-mt-6"
      id="join-waitlist"
      tabIndex={-1}
    >
      <div className="flex flex-col gap-2 rounded-[1.125rem] border border-wefit-border-control bg-wefit-forest/35 p-px md:@min-[24rem]:flex-row md:@min-[24rem]:gap-0">
        <div className="relative min-w-0 flex-1">
          <Mail
            aria-hidden="true"
            className="pointer-events-none absolute inset-s-4 top-1/2 size-4 -translate-y-1/2 text-wefit-text-secondary"
          />
          <Input
            aria-label="Email address"
            aria-describedby="waitlist-email-status"
            className="min-h-11.5 rounded-2xl border-0 ps-10 placeholder:text-sm disabled:bg-transparent disabled:opacity-100 dark:disabled:bg-transparent"
            disabled
            placeholder="Enter your email address"
            type="email"
          />
        </div>
        <Button
          className="min-h-11.5 rounded-2xl px-4 text-sm font-bold transition-none disabled:opacity-100 xl:min-h-14 xl:px-6 xl:text-base"
          isDisabled
        >
          Join the waitlist <ArrowRight aria-hidden="true" />
        </Button>
      </div>
      <p
        className="mt-1.5 text-xs text-wefit-text-secondary"
        id="waitlist-email-status"
      >
        Email submissions are unavailable in this preview.
      </p>
    </section>
  )
}
