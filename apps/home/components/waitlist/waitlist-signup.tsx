"use client"

import { Card } from "@workspace/ui/components/card"
import { useState } from "react"
import { Heading, Text } from "react-aria-components"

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
          <Heading level={2} className="text-lg font-bold text-wefit-lime">
            You’re on the WeFit waitlist!
          </Heading>
          <Text elementType="p" className="text-sm/6 text-wefit-text-secondary">
            Send us the WhatsApp message so we can add you to the WeFit
            community. You’ll get quick updates and announcements, plus games,
            knowledge-sharing, and other fun activities.
          </Text>
          <WaitlistLinkCTA href={step.whatsappUrl}>
            Send WhatsApp request
          </WaitlistLinkCTA>
        </Card>
      )
  }
}
