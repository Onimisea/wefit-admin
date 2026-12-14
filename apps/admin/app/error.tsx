"use client"

import { ErrorPage } from "@workspace/ui/components/error-page"

export default function AdminError({ retry }: { retry?: () => void }) {
  return <ErrorPage homeLabel="WeFit Admin home" retry={retry} />
}
