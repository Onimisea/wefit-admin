"use client"

import { Card } from "@workspace/ui/components/card"
import { useState } from "react"

import { WaitlistLinkCTA } from "./waitlist-cta"
import { WaitlistDetailsForm } from "./waitlist-details-form"
import { WaitlistEmailForm } from "./waitlist-email-form"
import { WaitlistVerificationForm } from "./waitlist-verification-form"

type Step =
  | { name: "email"; email: string }
  | { name: "verify"; email: string; challengeId: string }
  | { name: "details"; email: string; token: string }
  | { name: "joined"; whatsappUrl: string }

export function WaitlistSignup() {
  const [step, setStep] = useState<Step>({ name: "email", email: "" })

  switch (step.name) {
    case "email":
      return (
        <WaitlistEmailForm
          initialEmail={step.email}
          onConfirmed={(email, challengeId) =>
            setStep({ name: "verify", email, challengeId })
          }
        />
      )
    case "verify":
      return (
        <WaitlistVerificationForm
          email={step.email}
          challengeId={step.challengeId}
          onChangeEmail={() => setStep({ name: "email", email: step.email })}
          onVerified={(token) =>
            setStep({ name: "details", email: step.email, token })
          }
        />
      )
    case "details":
      return (
        <WaitlistDetailsForm
          token={step.token}
          onChangeEmail={() => setStep({ name: "email", email: step.email })}
          onJoined={(whatsappUrl) => setStep({ name: "joined", whatsappUrl })}
        />
      )
    case "joined":
      return (
        <Card className="mt-6 bg-wefit-forest/35">
          <WaitlistLinkCTA href={step.whatsappUrl}>
            Send WhatsApp request
          </WaitlistLinkCTA>
        </Card>
      )
  }
}
