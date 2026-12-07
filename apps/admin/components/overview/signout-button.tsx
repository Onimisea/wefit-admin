"use client"

import { Button } from "@workspace/ui/components/button"
import { DropdownMenuItem } from "@workspace/ui/components/dropdown-menu"
import { cn } from "@workspace/ui/lib/utils"
import { LogOut } from "lucide-react"
import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { toast } from "react-toastify"

import { OverviewSidebarLabel } from "./overview-sidebar-label"

const label = "Sign Out"
const SignOutContext = createContext<{
  pending: boolean
  signOut: () => Promise<void>
} | null>(null)

export function SignOutProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState(false)
  const inFlight = useRef(false)

  async function signOut() {
    if (inFlight.current) return
    inFlight.current = true
    setPending(true)
    try {
      const response = await fetch("/api/signout", {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(10_000),
      })
      if (response.status !== 204 && response.status !== 401)
        throw new Error("Sign out failed")
      location.replace("/signin")
    } catch {
      toast.error("Sign out is currently unavailable. Try again.")
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  return (
    <SignOutContext value={{ pending, signOut }}>{children}</SignOutContext>
  )
}

export function SignOutButton({
  variant = "button",
  className,
}: { variant?: "button" | "menu"; className?: string } = {}) {
  const context = useContext(SignOutContext)
  if (!context) throw new Error("SignOutButton requires a SignOutProvider")
  const { pending, signOut } = context
  const activate = () => void signOut()
  const icon = <LogOut aria-hidden="true" />

  if (variant === "menu") {
    return (
      <DropdownMenuItem
        textValue={label}
        isDisabled={pending}
        onAction={activate}
        className="text-wefit-coral"
      >
        {icon}
        {label}
      </DropdownMenuItem>
    )
  }

  return (
    <Button
      variant="lime-outline"
      onPress={activate}
      isPending={pending}
      className={cn(
        "mx-auto mt-auto min-h-12 w-[clamp(3rem,calc(100cqw-3.5rem),12rem)] justify-start gap-4 overflow-hidden rounded-full border border-wefit-coral/50 bg-[linear-gradient(100deg,#301c1988,#67352966)] pr-0 pl-[clamp(0.75rem,calc((100cqw-5rem)/3),1.85rem)] text-base text-[#ff947c] hover:bg-none [&_svg]:size-6",
        className
      )}
    >
      {icon}
      <OverviewSidebarLabel>{label}</OverviewSidebarLabel>
    </Button>
  )
}
