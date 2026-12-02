"use client"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogClose,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import { motion } from "framer-motion"
import { XIcon } from "lucide-react"
import type { ReactNode } from "react"

import {
  earlyAccessColors,
  useHomeInteractionMotion,
} from "@/lib/home-interaction-motion"

const MotionButton = motion.create(Button)

type HomeDialogProps = {
  children: ReactNode
  title: string
}

export function HomeDialog({ children, title }: HomeDialogProps) {
  const ctaMotion = useHomeInteractionMotion(earlyAccessColors)

  return (
    <DialogTrigger>
      <MotionButton
        {...ctaMotion}
        className="focus-visible:wefit-focus! h-auto min-h-12 rounded-full border-0 px-6 text-xs font-bold transition-none md:text-sm lg:min-w-64 xl:text-base"
      >
        {title}
      </MotionButton>
      <Dialog
        className="max-h-[calc(100dvh-2rem)] gap-0 overflow-auto overscroll-contain border bg-wefit-forest p-5 text-base text-wefit-white md:max-w-lg md:p-8"
        showCloseButton={false}
        isDismissable={false}
      >
        <DialogClose
          aria-label="Close"
          autoFocus
          className="focus-visible:wefit-focus! absolute top-3 right-3 size-11 rounded-full"
          size="icon"
          variant="ghost"
        >
          <XIcon aria-hidden="true" className="size-5" />
        </DialogClose>
        <DialogTitle
          className="pe-10 font-sans text-2xl font-bold md:text-3xl"
          level={2}
        >
          {title}
        </DialogTitle>
        <div className="mt-4 grid gap-4 text-base leading-[1.55]">
          {children}
        </div>
      </Dialog>
    </DialogTrigger>
  )
}
