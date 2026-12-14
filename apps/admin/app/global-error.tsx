"use client"

import { GlobalErrorPage } from "@workspace/ui/components/global-error-page"

import "./globals.css"

export default function AdminGlobalError({ error }: { error: unknown }) {
  return <GlobalErrorPage error={error} homeLabel="WeFit Admin home" />
}
