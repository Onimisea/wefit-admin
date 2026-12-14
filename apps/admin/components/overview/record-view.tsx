"use client"

import { useEffect, useRef } from "react"

import type { ViewedPage } from "@/lib/view-contract"

/** Records that someone opened this page: once, however often it then reads itself again. */
export function RecordView({ page }: { page: ViewedPage }) {
  const sent = useRef(false)

  useEffect(() => {
    if (sent.current) return
    sent.current = true
    void fetch("/api/view", {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page }),
    }).catch(() => {})
  }, [page])

  return null
}
