import { Card } from "@workspace/ui/components/card"
import Image from "next/image"

import { Text } from "@/components/overview/overview-aria"
import { panelClassName } from "@/components/overview/overview-classes"
import { OverviewShell } from "@/components/overview/overview-shell"
import { AccountSecurity } from "@/components/profile/account-security"
import { ProfileCard } from "@/components/profile/profile-card"
import { getAdminViewer, requireAdminHandle } from "@/lib/server/admin-viewer"
import { getOverview } from "@/lib/server/overview"

export default async function ProfilePage() {
  const handle = await requireAdminHandle()
  const [viewer, overview] = await Promise.all([
    getAdminViewer(handle),
    getOverview(handle, "daily", "daily"),
  ])

  return (
    <OverviewShell
      data={overview}
      viewer={viewer}
      title="Profile"
      subtitle="Your account, security and access."
    >
      {viewer ? (
        <>
          <ProfileCard viewer={viewer} />
          <AccountSecurity />
          {/* The design's own arc, cut from its mockup. */}
          <Image
            src="/profile/corner-glow.webp"
            alt=""
            width={519}
            height={153}
            unoptimized
            className="pointer-events-none absolute right-0 bottom-0 -z-10 h-auto w-[min(70%,34rem)]"
          />
        </>
      ) : (
        <Card className={panelClassName}>
          <Text role="status" className="text-wefit-text-secondary">
            Profile details are currently unavailable.
          </Text>
        </Card>
      )}
    </OverviewShell>
  )
}
