"use client"

import { ErrorPage } from "@workspace/ui/components/error-page"

export default function HomeError({ retry }: { retry?: () => void }) {
  return <ErrorPage homeLabel="WeFit home" retry={retry} />
}
