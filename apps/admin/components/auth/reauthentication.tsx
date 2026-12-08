"use client"

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"
import {
  Dialog,
  DialogDescription,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { KeyRound, LockKeyhole, Smartphone } from "lucide-react"
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { z } from "zod"

import { Group, Text } from "@/components/overview/overview-aria"
import { glowingPanelBackground } from "@/components/overview/overview-classes"
import { SignOutButton } from "@/components/overview/signout-button"
import {
  reauthenticated,
  reauthenticationCodeFlow,
  reauthenticationMethods,
  reauthenticationPasskey,
  reauthenticationPasswordFlow,
} from "@/lib/reauthentication-contract"
import {
  canRetryMethodDiscovery,
  reauthenticationMessage,
  requestReauthentication,
} from "@/lib/reauthentication-client"
import { getPasskeyAssertion } from "@/lib/signin-client"
import { AuthenticatorCodeForm } from "./authenticator-code-form"
import { PasswordCodeForm } from "./password-code-form"

const ReauthenticationContext = createContext<(() => void) | null>(null)
const methodButtonLayout =
  "h-auto min-h-24 min-w-0 flex-col gap-2 px-2 py-3 text-center whitespace-normal"

export function useReauthentication() {
  return useContext(ReauthenticationContext)
}

export function ReauthenticationProvider({
  children,
  required: initiallyRequired = false,
}: {
  children: ReactNode
  required?: boolean
}) {
  const [requested, setRequested] = useState(false)
  const required = initiallyRequired || requested

  return (
    <ReauthenticationContext value={() => setRequested(true)}>
      <Card
        inert={required}
        aria-hidden={required || undefined}
        className="contents"
      >
        {children}
      </Card>
      {required && <ReauthenticationDialog />}
    </ReauthenticationContext>
  )
}

function ReauthenticationDialog() {
  const [methods, setMethods] =
    useState<z.infer<typeof reauthenticationMethods>["methods"]>()
  const [form, setForm] = useState<"totp" | "password">()
  const [discoveryIssue, setDiscoveryIssue] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [issue, setIssue] = useState<string>()
  const verifying = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    let retry: ReturnType<typeof setTimeout> | undefined

    function loadMethods(retryAllowed: boolean) {
      void requestReauthentication(
        { action: "methods" },
        reauthenticationMethods,
        controller.signal
      )
        .then(({ methods }) => {
          if (!controller.signal.aborted) setMethods(methods)
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return
          if (retryAllowed && canRetryMethodDiscovery(error)) {
            retry = setTimeout(() => loadMethods(false), 350)
          } else {
            setDiscoveryIssue(reauthenticationMessage(error))
          }
        })
    }

    loadMethods(true)
    return () => {
      controller.abort()
      clearTimeout(retry)
    }
  }, [])

  async function verify(proof: () => Promise<unknown>) {
    if (verifying.current) return
    verifying.current = true
    setBusy(true)
    setIssue(undefined)
    try {
      await proof()
      // Reload the same page with fresh data. Never replay the action that hit the freshness check.
      location.reload()
    } catch (error) {
      setIssue(
        error instanceof PasskeyPromptCancelled
          ? "The passkey prompt did not complete. Try again or use your authenticator app."
          : reauthenticationMessage(error)
      )
      verifying.current = false
      setBusy(false)
    }
  }

  function usePasskey() {
    void verify(async () => {
      const challenge = await requestReauthentication(
        { action: "passkey" },
        reauthenticationPasskey
      )
      const credential = await getPasskeyAssertion({
        ...challenge,
        result: "passkey_ready",
      }).catch(() => {
        throw new PasskeyPromptCancelled()
      })
      await requestReauthentication(
        { action: "verify_passkey", flow_id: challenge.flow_id, credential },
        reauthenticated
      )
    })
  }

  return (
    <Dialog
      isOpen
      isDismissable={false}
      isKeyboardDismissDisabled
      showCloseButton={false}
      overlayClassName="z-[10000] overscroll-none"
      className={cn(
        glowingPanelBackground,
        "@container max-h-[calc(100dvh-2rem)] touch-pan-y overflow-y-auto overscroll-contain border border-[#69bc9d66] p-5 font-sans text-white sm:max-w-md sm:p-6"
      )}
    >
      <DialogTitle className="text-xl font-bold">
        Verify your identity
      </DialogTitle>
      <DialogDescription className="text-white/85">
        Reauthenticate to continue using the dashboard.
      </DialogDescription>
      {!methods && !discoveryIssue && (
        <Text role="status">Loading verification options…</Text>
      )}
      {discoveryIssue && (
        <Text role="alert" className="text-[#ffab95]">
          {discoveryIssue}
        </Text>
      )}
      {!!methods?.length && (
        <Group
          aria-label="Verification methods"
          className="grid grid-cols-[repeat(auto-fit,minmax(6rem,1fr))] gap-2.5"
        >
          {methods.includes("passkey") && (
            <Button
              variant="lime-outline"
              onPress={usePasskey}
              isDisabled={busy}
              className={methodButtonLayout}
            >
              <KeyRound aria-hidden="true" className="size-6" />
              Use passkey
            </Button>
          )}
          {methods.includes("totp") && (
            <Button
              variant="lime-outline"
              isDisabled={busy}
              onPress={() => {
                setIssue(undefined)
                setForm((shown) => (shown === "totp" ? undefined : "totp"))
              }}
              aria-expanded={form === "totp"}
              className={methodButtonLayout}
            >
              <Smartphone aria-hidden="true" className="size-6" />
              Authenticator app
            </Button>
          )}
          {methods.includes("password_totp") && (
            <Button
              variant="lime-outline"
              isDisabled={busy}
              onPress={() => {
                setIssue(undefined)
                setForm((shown) =>
                  shown === "password" ? undefined : "password"
                )
              }}
              aria-expanded={form === "password"}
              className={methodButtonLayout}
            >
              <LockKeyhole aria-hidden="true" className="size-6" />
              Password + Authenticator code
            </Button>
          )}
        </Group>
      )}
      {methods?.length === 0 && (
        <Text elementType="p">
          No reauthentication methods are set up. Sign out, then set up an
          authenticator in Profile after signing in.
        </Text>
      )}
      {form === "totp" && (
        <AuthenticatorCodeForm
          pending={busy}
          onVerify={(code) =>
            void verify(() =>
              requestReauthentication(
                { action: "verify_totp", code },
                reauthenticated
              )
            )
          }
        />
      )}
      {form === "password" && (
        <PasswordCodeForm
          pending={busy}
          onVerify={({ password, code }) =>
            void verify(async () => {
              const started = await requestReauthentication(
                { action: "password_totp" },
                reauthenticationPasswordFlow
              )
              const asked = await requestReauthentication(
                {
                  action: "verify_password",
                  flow_id: started.flow_id,
                  password,
                },
                reauthenticationCodeFlow
              )
              await requestReauthentication(
                {
                  action: "verify_authenticator",
                  flow_id: asked.flow_id,
                  code,
                },
                reauthenticated
              )
            })
          }
        />
      )}
      {issue && (
        <Text role="alert" className="text-[#ffab95]">
          {issue}
        </Text>
      )}
      <SignOutButton className="mt-2" />
    </Dialog>
  )
}

class PasskeyPromptCancelled extends Error {}
