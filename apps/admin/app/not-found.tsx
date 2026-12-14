import { NotFoundPage } from "@workspace/ui/components/not-found-page"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Page not found | WeFit Admin",
}

export default function NotFound() {
  return (
    <NotFoundPage
      homeLabel="WeFit Admin Overview"
      actionLabel="Back to Overview"
    />
  )
}
