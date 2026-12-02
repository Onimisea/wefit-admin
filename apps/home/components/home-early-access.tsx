import { Card, CardDescription, CardTitle } from "@workspace/ui/components/card"

import { HomeDialog } from "./home-dialog"

export function HomeEarlyAccessDialog() {
  return (
    <HomeDialog title="Join WeFit Early Access">
      Early access registration is unavailable in this preview.
    </HomeDialog>
  )
}

export function HomeEarlyAccess() {
  return (
    <Card
      aria-labelledby="early-access-title"
      className="mx-home-gutter tablet:my-8 tablet:p-6 desktop:p-8 my-6 items-start"
      id="early-access"
      role="region"
    >
      <CardTitle
        aria-level={2}
        className="tablet:text-3xl text-2xl"
        id="early-access-title"
        role="heading"
      >
        Become a founding member
      </CardTitle>
      <CardDescription className="desktop:text-base">
        Founding members get early access and can share feedback directly with
        the team to help shape WeFit.
      </CardDescription>
      <HomeEarlyAccessDialog />
    </Card>
  )
}
