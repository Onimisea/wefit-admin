"use client"

import { FieldDescription, FieldGroup } from "@workspace/ui/components/field"
import { PillPrimaryAction } from "@workspace/ui/components/pill-form-controls"
import { useRouter } from "next/navigation"
import { QRCodeSVG } from "qrcode.react"
import { useState } from "react"
import { Heading, Text } from "react-aria-components"
import { toast } from "react-toastify"
import type { z } from "zod"

import {
  changePassword,
  completeSignin,
  finishSignin,
  forgotPassword,
  noStaffAccess,
  resetPassword,
  signinEnded,
  signinErrorMessage,
} from "@/lib/signin-client"
import {
  authenticatorSetup,
  setupDone,
  type SigninStep,
} from "@/lib/signin-contract"

import {
  CodeForm,
  ForgotForm,
  NewPasswordForm,
  PasswordForm,
  ResetForm,
  SigninIntro,
} from "./signin-form"

type Setup = z.infer<typeof authenticatorSetup>
type Step =
  | { name: "password" }
  | { name: "forgot" }
  | { name: "reset"; token: string }
  | { name: "new_password"; token: string }
  | { name: "code"; token: string }
  | { name: "start_setup"; token: string }
  | { name: "setup"; token: string; setup: Setup }
  | { name: "backup_codes"; done: z.infer<typeof setupDone> }

const following = {
  password_change: "new_password",
  totp: "code",
  totp_setup: "start_setup",
} as const

function stepAfter({ next, step_token }: SigninStep): Step {
  return { name: following[next], token: step_token }
}

export function SigninEntry() {
  const router = useRouter()
  const [step, setStep] = useState<Step>({ name: "password" })
  const [pending, setPending] = useState(false)

  async function run(work: () => Promise<void>) {
    setPending(true)
    try {
      await work()
    } catch (error) {
      toast.error(signinErrorMessage(error))
      if (signinEnded(error)) setStep({ name: "password" })
    } finally {
      setPending(false)
    }
  }

  async function setUp(token: string) {
    const setup = await completeSignin(
      { step: "setup", step_token: token },
      authenticatorSetup
    )
    setStep({ name: "setup", token, setup })
  }

  if (step.name === "password")
    return (
      <>
        <SigninIntro />
        <PasswordForm
          onNext={(next) => setStep(stepAfter(next))}
          onForgot={() => setStep({ name: "forgot" })}
        />
      </>
    )

  if (step.name === "forgot")
    return (
      <ForgotForm
        onBack={() => setStep({ name: "password" })}
        onSend={(email) =>
          run(async () => {
            const { step_token } = await forgotPassword(email)
            setStep({ name: "reset", token: step_token })
          })
        }
      />
    )

  if (step.name === "reset")
    return (
      <ResetForm
        onBack={() => setStep({ name: "password" })}
        onReset={(code, password) =>
          run(async () => {
            await resetPassword(step.token, code, password)
            toast.success("Your password is reset. Sign in with the new one.")
            setStep({ name: "password" })
          })
        }
      />
    )

  if (step.name === "new_password")
    return (
      <NewPasswordForm
        onPassword={(password) =>
          run(async () =>
            setStep(stepAfter(await changePassword(step.token, password)))
          )
        }
      />
    )

  if (step.name === "code")
    return (
      <FieldGroup className="gap-3">
        <Heading level={1} className="text-3xl font-bold">
          Enter your code
        </Heading>
        <CodeForm
          submitLabel="Verify"
          allowBackup
          onCode={(code, backup) =>
            run(async () => {
              await finishSignin({
                step: backup ? "backup_code" : "totp",
                step_token: step.token,
                code,
              })
              router.replace("/")
            })
          }
        />
      </FieldGroup>
    )

  if (step.name === "start_setup")
    return (
      <FieldGroup className="gap-3">
        <Heading level={1} className="text-3xl font-bold">
          Set up your authenticator app
        </Heading>
        <Text elementType="p">
          Every account needs one. Have an authenticator app ready on your
          phone.
        </Text>
        <PillPrimaryAction
          isDisabled={pending}
          onPress={() => void run(() => setUp(step.token))}
        >
          Show my QR code
        </PillPrimaryAction>
      </FieldGroup>
    )

  if (step.name === "setup")
    return (
      <FieldGroup className="gap-3">
        <Heading level={1} className="text-3xl font-bold">
          Set up your authenticator app
        </Heading>
        <FieldDescription>
          Scan the QR code with your authenticator app or enter the setup key,
          then type the code it shows.
        </FieldDescription>
        <QRCodeSVG
          value={step.setup.uri}
          marginSize={4}
          size={160}
          title="Authenticator setup QR code"
          className="max-w-full rounded-sm"
        />
        <FieldDescription className="break-all">
          Setup key <Text elementType="strong">{step.setup.secret}</Text>
        </FieldDescription>
        <CodeForm
          submitLabel="Finish setup"
          onCode={(code) =>
            run(async () => {
              const done = await completeSignin(
                { step: "confirm", step_token: step.token, code },
                setupDone
              )
              setStep({ name: "backup_codes", done })
            })
          }
        />
      </FieldGroup>
    )

  const staff = step.done.result === "authenticated"
  return (
    <FieldGroup className="gap-3">
      <Heading level={1} className="text-3xl font-bold">
        Save your backup codes
      </Heading>
      <Text elementType="p">
        Each code signs you in once if you lose your authenticator. They are
        shown only now.
      </Text>
      <Text
        elementType="p"
        data-testid="backup-codes"
        className="font-mono text-lg leading-relaxed [overflow-wrap:anywhere] whitespace-pre-line"
      >
        {step.done.backup_codes.join("\n")}
      </Text>
      {!staff && <Text elementType="p">{noStaffAccess}</Text>}
      <PillPrimaryAction
        onPress={() =>
          staff ? router.replace("/") : setStep({ name: "password" })
        }
      >
        I have saved them
      </PillPrimaryAction>
    </FieldGroup>
  )
}
