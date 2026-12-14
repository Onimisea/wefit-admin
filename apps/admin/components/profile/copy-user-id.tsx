"use client"

import { Button } from "@workspace/ui/components/button"
import { Check, Copy } from "lucide-react"
import { useState } from "react"

import { Text } from "@/components/overview/overview-aria"

export function CopyUserId({ id }: { id: string }) {
  const [copied, setCopied] = useState<boolean>()

  async function copy() {
    try {
      await navigator.clipboard.writeText(id)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Copy user ID"
        className="size-11 rounded-full [&_svg:not([class*='size-'])]:size-5"
        onPress={() => void copy()}
      >
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </Button>
      <Text
        role="status"
        className={copied === false ? "text-sm text-wefit-coral" : "sr-only"}
      >
        {copied === undefined
          ? ""
          : copied
            ? "User ID copied."
            : "Couldn't copy. Select the ID instead."}
      </Text>
    </>
  )
}
