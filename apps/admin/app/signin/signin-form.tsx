"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { FieldDescription } from "@workspace/ui/components/field"
import {
  PillFormSubmit,
  PillFormTextAction,
} from "@workspace/ui/components/pill-form-controls"
import { Info } from "lucide-react"
import { useState } from "react"
import { Form, Heading, Text } from "react-aria-components"
import { useForm } from "react-hook-form"
import { toast } from "react-toastify"
import { z } from "zod"

import { signinErrorMessage, startSignin } from "@/lib/signin-client"
import {
  backupCode,
  chosenPassword,
  emailedCode,
  signinCode,
  signinRequest,
  workEmail,
  type SigninStep,
} from "@/lib/signin-contract"

import { SigninField, signinFieldWidth } from "./signin-fields"

export function SigninIntro() {
  return (
    <>
      <Heading
        level={1}
        className="text-[clamp(2.25rem,5.2vw,5rem)] leading-[1.04] font-bold tracking-[-0.045em]"
      >
        <Text elementType="span" className="block">
          Sign in to
        </Text>{" "}
        <Text elementType="span" className="block pb-1 text-wefit-lime">
          WeFit Admin
        </Text>
      </Heading>
      <Text
        elementType="p"
        className="mt-3 text-base leading-snug md:text-xl lg:mt-5 xl:text-2xl"
      >
        Sign in with your work email and password.
      </Text>
    </>
  )
}

export function PasswordForm({
  onNext,
  onForgot,
}: {
  onNext: (step: SigninStep) => void
  onForgot: () => void
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signinRequest),
    defaultValues: { email: "", password: "" },
  })

  return (
    <Form
      aria-label="Admin signin"
      method="post"
      validationBehavior="aria"
      className="mt-6 grid grid-cols-1 gap-3"
      onSubmit={handleSubmit(async (values) => {
        try {
          onNext(await startSignin(values))
        } catch (error) {
          toast.error(signinErrorMessage(error))
        }
      })}
    >
      <SigninField
        {...register("email")}
        label="Work email"
        type="email"
        autoComplete="username"
        placeholder="name@wefitwow.com"
        required
        readOnly={isSubmitting}
        error={errors.email}
      />
      <SigninField
        {...register("password")}
        label="Password"
        secret
        autoComplete="current-password"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="Enter password"
        error={errors.password}
      />
      <PillFormSubmit className={signinFieldWidth} isPending={isSubmitting}>
        Sign in
      </PillFormSubmit>
      <PillFormTextAction
        className={textActionClassName}
        isDisabled={isSubmitting}
        onPress={onForgot}
      >
        Forgot password?
      </PillFormTextAction>
      <FieldDescription className="flex items-center gap-2 text-sm text-white/90 lg:gap-3 lg:text-base">
        <Info
          aria-hidden="true"
          className="size-5 shrink-0 text-wefit-lime lg:size-6"
        />
        Need help? Contact a super admin.
      </FieldDescription>
    </Form>
  )
}

const textActionClassName = "w-fit max-w-full px-0 text-left whitespace-normal"

const codeForm = z.object({ code: signinCode })
const backupForm = z.object({ code: backupCode })

/** The authenticator code, or one of the saved backup codes in its place. */
export function CodeForm({
  submitLabel,
  onCode,
  allowBackup = false,
}: {
  submitLabel: string
  onCode: (code: string, backup: boolean) => Promise<void>
  allowBackup?: boolean
}) {
  const [backup, setBackup] = useState(false)
  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(backup ? backupForm : codeForm),
    defaultValues: { code: "" },
  })

  return (
    <Form
      aria-label="Verify your code"
      method="post"
      validationBehavior="aria"
      className="grid gap-3"
      onSubmit={handleSubmit(async ({ code }) => {
        await onCode(code, backup)
        resetField("code")
      })}
    >
      <SigninField
        {...register("code")}
        key={String(backup)}
        label={backup ? "Backup code" : "Authenticator code"}
        inputMode={backup ? "text" : "numeric"}
        autoComplete="one-time-code"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="Enter code"
        maxLength={backup ? 10 : 6}
        autoFocus
        readOnly={isSubmitting}
        error={errors.code}
      />
      <PillFormSubmit className={signinFieldWidth} isPending={isSubmitting}>
        {submitLabel}
      </PillFormSubmit>
      {allowBackup && (
        <PillFormTextAction
          className={textActionClassName}
          isDisabled={isSubmitting}
          onPress={() => {
            resetField("code")
            setBackup(!backup)
          }}
        >
          {backup ? "Use authenticator code" : "Use a backup code"}
        </PillFormTextAction>
      )}
    </Form>
  )
}

const passwordForm = z.object({ password: chosenPassword })

export function NewPasswordForm({
  onPassword,
}: {
  onPassword: (password: string) => Promise<void>
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(passwordForm),
    defaultValues: { password: "" },
  })

  return (
    <Form
      aria-label="Choose your password"
      method="post"
      validationBehavior="aria"
      className="grid gap-3"
      onSubmit={handleSubmit(({ password }) => onPassword(password))}
    >
      <Heading level={1} className="text-3xl font-bold">
        Choose a new password
      </Heading>
      <Text elementType="p">
        Your temporary password works once. Choose your own to continue.
      </Text>
      <SigninField
        {...register("password")}
        label="New password"
        secret
        autoComplete="new-password"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="Enter new password"
        readOnly={isSubmitting}
        error={errors.password}
      />
      <PillFormSubmit className={signinFieldWidth} isPending={isSubmitting}>
        Save password
      </PillFormSubmit>
    </Form>
  )
}

const forgotForm = z.object({ email: workEmail })

export function ForgotForm({
  onSend,
  onBack,
}: {
  onSend: (email: string) => Promise<void>
  onBack: () => void
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotForm),
    defaultValues: { email: "" },
  })

  return (
    <Form
      aria-label="Ask for a reset code"
      method="post"
      validationBehavior="aria"
      className="grid gap-3"
      onSubmit={handleSubmit(({ email }) => onSend(email))}
    >
      <Heading level={1} className="text-3xl font-bold">
        Reset your password
      </Heading>
      <Text elementType="p">
        Enter your work email and we will send you a code.
      </Text>
      <SigninField
        {...register("email")}
        autoFocus
        label="Work email"
        type="email"
        autoComplete="username"
        placeholder="name@wefitwow.com"
        readOnly={isSubmitting}
        error={errors.email}
      />
      <PillFormSubmit className={signinFieldWidth} isPending={isSubmitting}>
        Send code
      </PillFormSubmit>
      <PillFormTextAction className={textActionClassName} onPress={onBack}>
        Back to sign in
      </PillFormTextAction>
    </Form>
  )
}

const resetForm = z.object({ code: emailedCode, password: chosenPassword })

export function ResetForm({
  onReset,
  onBack,
}: {
  onReset: (code: string, password: string) => Promise<void>
  onBack: () => void
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetForm),
    defaultValues: { code: "", password: "" },
  })

  return (
    <Form
      aria-label="Choose a password with the code"
      method="post"
      validationBehavior="aria"
      className="grid gap-3"
      onSubmit={handleSubmit(({ code, password }) => onReset(code, password))}
    >
      <Heading level={1} className="text-3xl font-bold">
        Check your email
      </Heading>
      <Text elementType="p">
        If an account uses that address, a code is on its way. Your
        authenticator stays as it is.
      </Text>
      <SigninField
        {...register("code")}
        autoFocus
        label="Emailed code"
        autoComplete="one-time-code"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={6}
        placeholder="Enter code"
        readOnly={isSubmitting}
        error={errors.code}
      />
      <SigninField
        {...register("password")}
        label="New password"
        secret
        autoComplete="new-password"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="Enter new password"
        readOnly={isSubmitting}
        error={errors.password}
      />
      <PillFormSubmit className={signinFieldWidth} isPending={isSubmitting}>
        Reset password
      </PillFormSubmit>
      <PillFormTextAction className={textActionClassName} onPress={onBack}>
        Back to sign in
      </PillFormTextAction>
    </Form>
  )
}
