import { Separator } from "@workspace/ui/components/separator"

export function HomeSectionDivider() {
  return (
    <div
      aria-hidden="true"
      className="home-section-divider"
      data-slot="home-section-divider"
    >
      <div className="home-section-divider-glow" />
      <Separator className="home-section-divider-wave" />
    </div>
  )
}
