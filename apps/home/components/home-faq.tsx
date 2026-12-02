import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"
import { Card, CardTitle } from "@workspace/ui/components/card"

const questions = [
  {
    question: "What is WeFit?",
    answer:
      "WeFit is a whole-person platform that connects your health, growth and life so your guidance reflects your circumstances and goals.",
  },
  {
    question: "Does WeFit replace my doctor, therapist or financial advisor?",
    answer:
      "WeFit helps you understand your situation and reach the right professionals when you need their care or advice.",
  },
  {
    question: "Will the guidance fit my budget and my life?",
    answer:
      "WeFit considers your budget, time, responsibilities and access to services when recommending your next step.",
  },
  {
    question: "When will WeFit be available?",
    answer:
      "The first version of WeFit is in final development. The launch date will be shared once it’s confirmed.",
  },
  {
    question: "How much does WeFit cost?",
    answer: "WeFit membership pricing is still to be confirmed.",
  },
  {
    question: "What do founding members get?",
    answer:
      "Founding members get early access and the opportunity to help shape WeFit.",
  },
]

export function HomeFaq() {
  return (
    <Card
      aria-labelledby="faqs-title"
      className="mx-home-gutter tablet:my-8 tablet:p-6 desktop:p-8 my-6"
      id="faqs"
      role="region"
      tabIndex={-1}
    >
      <CardTitle
        aria-level={2}
        className="tablet:text-3xl text-2xl"
        id="faqs-title"
        role="heading"
      >
        FAQs
      </CardTitle>
      <Accordion
        allowsMultipleExpanded
        className="gap-4 **:data-[slot=accordion-content]:animate-none! **:data-[slot=accordion-content]:transition-none!"
      >
        {questions.map(({ question, answer }) => (
          <AccordionItem
            className="border-t border-wefit-border-subtle py-2 not-last:border-b-0"
            id={question}
            key={question}
          >
            <AccordionTrigger className="focus-visible:wefit-focus! items-center border-0 py-0 text-base leading-[1.55] font-bold hover:no-underline **:data-[slot=accordion-trigger-icon]:text-wefit-white">
              {question}
            </AccordionTrigger>
            <AccordionContent className="pt-2 pb-0 text-base leading-[1.55]">
              {answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Card>
  )
}
