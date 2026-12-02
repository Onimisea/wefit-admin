import { Card, CardDescription, CardTitle } from "@workspace/ui/components/card"

const cardClassName = "mx-home-gutter my-6 tablet:my-8 tablet:p-6 desktop:p-8"
const titleClassName = "text-2xl tablet:text-3xl"

export function HomeInformation() {
  return (
    <>
      <Card
        aria-labelledby="how-it-works-title"
        className={cardClassName}
        id="how-it-works"
        role="region"
        tabIndex={-1}
      >
        <CardTitle
          aria-level={2}
          className={titleClassName}
          id="how-it-works-title"
          role="heading"
        >
          How It Works
        </CardTitle>
        <CardDescription className="desktop:text-base">
          WeFit gets to know your health, goals, habits and circumstances. It
          identifies what matters right now, recommends the next best action,
          and adapts as your life changes. Sometimes the best next step is to
          stay the course.
        </CardDescription>
      </Card>
      <Card
        aria-labelledby="what-you-get-title"
        className={cardClassName}
        id="what-you-get"
        role="region"
        tabIndex={-1}
      >
        <CardTitle
          aria-level={2}
          className={titleClassName}
          id="what-you-get-title"
          role="heading"
        >
          What You Get
        </CardTitle>
        <CardDescription className="desktop:text-base">
          A profile that brings your health, growth and life together. See what
          to prioritise, get support for preventive health, habits and life
          planning, and track how your progress changes over time.
        </CardDescription>
      </Card>
      <Card
        aria-labelledby="safety-and-privacy-title"
        className={cardClassName}
        id="safety-and-privacy"
        role="region"
        tabIndex={-1}
      >
        <CardTitle
          aria-level={2}
          className={titleClassName}
          id="safety-and-privacy-title"
          role="heading"
        >
          Safety &amp; Privacy
        </CardTitle>
        <CardDescription className="desktop:text-base">
          When you need professional care, WeFit helps you reach the right
          professional. You control what you share. WeFit never sells sensitive
          health data to advertisers.
        </CardDescription>
      </Card>
    </>
  )
}
