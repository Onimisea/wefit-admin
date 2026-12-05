"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  PillFormSubmit,
  PillFormTextAction,
  pillFieldClassName,
  pillFieldLabelClassName,
  pillInputClassName,
} from "@workspace/ui/components/pill-form-controls"
import { cn } from "@workspace/ui/lib/utils"
import { Eye, EyeOff, Info } from "lucide-react"
import { useRouter } from "next/navigation"
import { useId, useState } from "react"
import { Form, Heading, Text } from "react-aria-components"
import { useForm } from "react-hook-form"
import { toast } from "react-toastify"
import { z } from "zod"

import {
  finishPasskeySignin,
  notifyCodeStepUnavailable,
  notifySigninResult,
  passkeySigninErrorMessage,
  signinErrorMessage,
  startSignin,
} from "@/lib/signin-client"
import { signinPassword, workEmail } from "@/lib/signin-contract"

// The password stays exactly as typed; it is only required for the password method.
const signinForm = z.object({
  email: workEmail,
  password: z.string(),
  code: z.string(),
})

const passwordSigninForm = signinForm.extend({ password: signinPassword })
const signinFieldWidth = "signin-split:max-w-none mobile-xl:max-w-[50vw]"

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
        Enter your work email to continue.
      </Text>
    </>
  )
}

export function SigninForm() {
  const router = useRouter()
  const emailId = useId()
  const errorId = emailId + "-error"
  const passwordFieldsId = useId()
  const [usesPassword, setUsesPassword] = useState(false)
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [passkeyStatus, setPasskeyStatus] = useState("")
  const [passkeyError, setPasskeyError] = useState("")
  // The code step opens only after the API confirms the password and an authenticator.
  const [needsCode, setNeedsCode] = useState(false)
  const passwordId = passwordFieldsId + "-password"
  const passwordErrorId = passwordId + "-error"
  const codeId = passwordFieldsId + "-code"
  const codeErrorId = codeId + "-error"
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof signinForm>>({
    resolver: zodResolver(
      usesPassword && !needsCode ? passwordSigninForm : signinForm
    ),
    defaultValues: { email: "", password: "", code: "" },
  })

  return (
    <Form
      aria-label="Admin signin"
      method="post"
      validationBehavior="aria"
      className="mt-6 grid grid-cols-1 gap-3"
      onSubmit={handleSubmit(async ({ email, password, code }) => {
        setPasskeyError("")
        if (!usesPassword) setPasskeyStatus("Preparing passkey…")
        if (usesPassword && needsCode) {
          if (!/^\d{6}$/.test(code)) {
            setError("code", {
              message: "Enter the 6-digit code from your authenticator app.",
            })
            return
          }
          notifyCodeStepUnavailable()
          return
        }
        try {
          const result = await startSignin(
            usesPassword
              ? { email, method: "password_totp", password }
              : { email, method: "passkey" }
          )
          if (result.result === "passkey_ready") {
            setPasskeyStatus("Confirm with your passkey.")
            await finishPasskeySignin(result, () => {
              setPasskeyStatus("Verifying passkey…")
            })
            router.replace("/")
            return
          }
          notifySigninResult(result.result)
          setPasswordVisible(false)
          setNeedsCode(result.result === "code_required")
        } catch (error) {
          if (usesPassword) toast.error(signinErrorMessage(error))
          else setPasskeyError(passkeySigninErrorMessage(error))
        } finally {
          setPasskeyStatus("")
        }
      })}
    >
      <Field data-invalid={Boolean(errors.email)} className={signinFieldWidth}>
        <FieldLabel
          htmlFor={emailId}
          className={cn(pillFieldLabelClassName, "mx-0 text-left")}
        >
          Work email
        </FieldLabel>
        <FieldContent
          className={cn(
            pillFieldClassName,
            "mobile-xl:flex-col mobile-xl:rounded-[1.75rem] md:flex-row md:rounded-full"
          )}
        >
          <Input
            {...register("email", { onChange: () => setNeedsCode(false) })}
            id={emailId}
            type="email"
            autoComplete="username"
            placeholder="name@wefitwow.com"
            required
            readOnly={isSubmitting}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email && errorId}
            className={cn(pillInputClassName, "md:w-auto md:flex-1")}
          />
          {!usesPassword && (
            <PillFormSubmit
              className="w-full md:w-auto"
              isPending={isSubmitting}
            >
              Continue with passkey
            </PillFormSubmit>
          )}
        </FieldContent>
        <FieldError
          id={errorId}
          errors={[errors.email]}
          className="text-left"
        />
      </Field>
      {passkeyStatus && (
        <FieldDescription role="status" className="text-left">
          {passkeyStatus}
        </FieldDescription>
      )}
      {passkeyError && (
        <FieldDescription role="alert" className="text-destructive">
          {passkeyError}
        </FieldDescription>
      )}
      <FieldGroup
        id={passwordFieldsId}
        hidden={!usesPassword}
        className={cn("gap-3", signinFieldWidth)}
      >
        {usesPassword && !needsCode && (
          <>
            <Field data-invalid={Boolean(errors.password)}>
              <FieldLabel
                htmlFor={passwordId}
                className={cn(pillFieldLabelClassName, "mx-0 text-left")}
              >
                Password
              </FieldLabel>
              <FieldContent
                className={cn(pillFieldClassName, "flex-row rounded-full")}
              >
                <Input
                  {...register("password")}
                  id={passwordId}
                  type={passwordVisible ? "text" : "password"}
                  autoComplete="current-password"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Enter password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password && passwordErrorId}
                  className={pillInputClassName}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={
                    passwordVisible ? "Hide password" : "Show password"
                  }
                  aria-controls={passwordId}
                  className="size-11 rounded-full text-wefit-lime"
                  onPress={() => setPasswordVisible(!passwordVisible)}
                >
                  {passwordVisible ? (
                    <EyeOff aria-hidden="true" />
                  ) : (
                    <Eye aria-hidden="true" />
                  )}
                </Button>
              </FieldContent>
              <FieldError
                id={passwordErrorId}
                errors={[errors.password]}
                className="text-left"
              />
            </Field>
            <PillFormSubmit isPending={isSubmitting}>
              Continue with password
            </PillFormSubmit>
          </>
        )}
        {usesPassword && needsCode && (
          <>
            <Field data-invalid={Boolean(errors.code)}>
              <FieldLabel
                htmlFor={codeId}
                className={cn(pillFieldLabelClassName, "mx-0 text-left")}
              >
                Authenticator code
              </FieldLabel>
              <FieldContent className={pillFieldClassName}>
                <Input
                  {...register("code")}
                  id={codeId}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Enter code"
                  maxLength={6}
                  autoFocus
                  aria-invalid={Boolean(errors.code)}
                  aria-describedby={errors.code && codeErrorId}
                  className={pillInputClassName}
                />
              </FieldContent>
              <FieldError
                id={codeErrorId}
                errors={[errors.code]}
                className="text-left"
              />
            </Field>
            <PillFormSubmit isPending={isSubmitting}>Sign in</PillFormSubmit>
          </>
        )}
      </FieldGroup>
      <PillFormTextAction
        aria-controls={passwordFieldsId}
        aria-expanded={usesPassword}
        className="h-auto w-fit max-w-full justify-self-start px-0 text-left whitespace-normal"
        isDisabled={isSubmitting}
        onPress={() => {
          setUsesPassword(!usesPassword)
          setPasswordVisible(false)
          setNeedsCode(false)
          setPasskeyError("")
        }}
      >
        {usesPassword
          ? "Use passkey instead"
          : "Use password + authenticator code"}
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
