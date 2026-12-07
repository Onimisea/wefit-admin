"use client"

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { PillPrimaryAction } from "@workspace/ui/components/pill-form-controls"
import { QRCodeSVG } from "qrcode.react"
import { useEffect, useState } from "react"

import { Group, Heading, Text } from "@/components/overview/overview-aria"
import { panelClassName } from "@/components/overview/overview-classes"
import {
  reauthenticationMethods,
  totpEnabled,
  totpProvisioning,
} from "@/lib/reauthentication-contract"
import {
  reauthenticationMessage,
  requestReauthentication,
} from "@/lib/reauthentication-client"
import { AuthenticatorCodeForm } from "./authenticator-code-form"

export function ReauthenticationSetup({ email }: { email: string }) {
  const [enabled, setEnabled] = useState<boolean>()
  const [secret, setSecret] = useState<string>()
  const [issue, setIssue] = useState<string>()
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void requestReauthentication(
      { action: "methods" },
      reauthenticationMethods,
      controller.signal
    )
      .then(({ methods }) => {
        if (!controller.signal.aborted) setEnabled(methods.includes("totp"))
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setIssue(
            "Couldn’t check authenticator setup. Refresh the page to try again."
          )
      })
    return () => controller.abort()
  }, [])

  async function update(code?: string) {
    setIssue(undefined)
    setBusy(true)
    try {
      if (code) {
        await requestReauthentication(
          { action: "confirm_totp", code },
          totpEnabled
        )
        setSecret(undefined)
        setEnabled(true)
      } else {
        const setup = await requestReauthentication(
          { action: "setup_totp" },
          totpProvisioning
        )
        setSecret(setup.secret)
      }
    } catch (error) {
      setIssue(reauthenticationMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className={panelClassName}>
      <Heading level={2} className="text-lg font-bold">
        Dashboard reauthentication
      </Heading>
      {enabled ? (
        <Text role="status">
          Authenticator app is ready for dashboard reauthentication.
        </Text>
      ) : (
        <Text elementType="p">
          Set up an authenticator to unlock the dashboard with a six-digit code.
          Complete setup within five minutes of signing in.
        </Text>
      )}
      {enabled === false && !secret && (
        <PillPrimaryAction
          onPress={() => void update()}
          isPending={busy}
          className="self-start"
        >
          Set up authenticator
        </PillPrimaryAction>
      )}
      {secret && (
        <Group className="grid max-w-sm gap-3">
          <Text elementType="p">
            Scan with your authenticator app or enter the setup key manually.
          </Text>
          <QRCodeSVG
            value={`otpauth://totp/${encodeURIComponent(`WeFit Dashboard:${email}`)}?${new URLSearchParams({ secret, issuer: "WeFit Dashboard" })}`}
            title="WeFit Dashboard authenticator setup"
            marginSize={2}
          />
          <Text className="[overflow-wrap:anywhere]">{secret}</Text>
          <AuthenticatorCodeForm
            pending={busy}
            onVerify={(code) => void update(code)}
          />
          <Button
            variant="outline"
            onPress={() => setSecret(undefined)}
            isDisabled={busy}
          >
            Cancel setup
          </Button>
        </Group>
      )}
      {issue && (
        <Text role="alert" className="text-[#ffab95]">
          {issue}
        </Text>
      )}
    </Card>
  )
}
