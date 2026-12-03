import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"

const questions = [
  {
    id: "joining-the-waitlist",
    title: "What happens when I join the waitlist?",
    answer:
      "People on the waitlist will hear about early access and have a chance to qualify for the January Wellness Competition.",
  },
  {
    id: "wefit-prevent-launch",
    title: "When will WeFit Prevent launch?",
    answer:
      "We’ll share launch and early access updates with people on the waitlist.",
  },
  {
    id: "working-with-your-clinician",
    title: "Can WeFit Prevent replace my clinician?",
    answer:
      "WeFit Prevent does not replace a clinician. It helps you prepare for care and follow through on preventive actions. Keep working with your clinician for diagnosis, treatment and medical advice.",
  },
]

export function WaitlistFaq() {
  return (
    <section
      aria-labelledby="waitlist-faq-title"
      className="mx-home-gutter max-w-3xl scroll-mt-6 lg:mx-[4.4%] lg:mt-20"
      id="faqs"
    >
      <h2
        className="mb-4 font-heading text-[1.75rem]/9 font-bold md:text-[2rem]/10"
        id="waitlist-faq-title"
      >
        FAQs
      </h2>
      <Accordion className="**:data-[slot=accordion-content]:animate-none! **:data-[slot=accordion-content]:transition-none!">
        {questions.map(({ id, title, answer }) => (
          <AccordionItem
            className="border-wefit-border-subtle first:border-t"
            id={id}
            key={id}
          >
            <AccordionTrigger className="focus-visible:wefit-focus! min-h-12 text-start text-base font-bold transition-none">
              {title}
            </AccordionTrigger>
            <AccordionContent className="pb-4 text-base/6 text-wefit-text-secondary">
              {answer}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  )
}
