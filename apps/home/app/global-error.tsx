"use client"

import { GlobalErrorPage } from "@workspace/ui/components/global-error-page"

import "./globals.css"

export default function HomeGlobalError({ error }: { error: unknown }) {
  return <GlobalErrorPage error={error} homeLabel="WeFit home" />
}
