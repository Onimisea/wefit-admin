import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"
import {
  BookOpen,
  CalendarCheck,
  HeartPulse,
  Leaf,
  Network,
  Zap,
} from "lucide-react"

const reasons = [
  {
    Icon: Network,
    title: "Sees the whole you",
    detail: "Health, growth and life, connected.",
  },
  {
    Icon: Zap,
    title: "Tells you what matters now",
    detail: "A few clear, high-impact actions.",
  },
  {
    Icon: Leaf,
    title: "Fits your real life",
    detail: "Personal, flexible and sustainable.",
  },
  {
    Icon: HeartPulse,
    title: "Helps you stay ahead",
    detail: "Understand health risks while you feel well.",
  },
  {
    Icon: BookOpen,
    title: "Explains health information",
    detail: "Make sense of test results in plain language.",
  },
  {
    Icon: CalendarCheck,
    title: "Helps you follow through",
    detail: "Keep track of checkups and follow-ups.",
  },
]

const questions = [
  {
    id: "faq-what-is-prevent",
    question: "What is WeFit Prevent?",
    answer:
      "WeFit Prevent is the first product from WeFit, a platform for Health, Growth, and Life. Prevent helps you understand which health risks deserve attention and choose a practical next step.",
  },
  {
    id: "faq-feeling-healthy",
    question: "Can I use WeFit Prevent if I feel healthy?",
    answer:
      "Yes. WeFit Prevent is designed to help you understand your health risks while you feel well. Your assessment considers factors such as family health history, sleep, and daily habits alongside food and exercise.",
  },
  {
    id: "faq-first-health-assessment",
    question: "What will my first health assessment tell me?",
    answer:
      "You’ll answer questions about your health history and everyday life. Your Health Baseline will summarise what you’ve shared, what information is missing, and which steps are worth considering first.",
  },
  {
    id: "faq-smartwatch",
    question: "Do I need a smartwatch to get started?",
    answer:
      "You can start without a smartwatch. The first step is a health questionnaire. If you already have readings or test results, you can add them to give WeFit more context.",
  },
  {
    id: "faq-after-treatment",
    question: "Can WeFit Prevent help me after treatment?",
    answer:
      "It’s designed to help you track follow-up checks and keep a record of changes in your health. You can use that information to prepare for your next conversation with your clinician.",
  },
  {
    id: "faq-first-release",
    question: "Where will WeFit Prevent be available first?",
    answer:
      "The first release of WeFit Prevent is planned for Nigeria. We’ll share a launch date when it’s confirmed.",
  },
  {
    id: "faq-connected-apps",
    question: "Is it another super-app that does everything badly?",
    answer:
      "No. WeFit doesn’t try to replace every app you use. It connects your health, growth and life so it can tell you the few things that matter most right now.",
  },
  {
    id: "faq-motivation",
    question: "Will I feel guilty and abandon it?",
    answer:
      "WeFit gives you a few clear actions that fit your life, not a long list of tasks. Sometimes the best next step is to stay the course.",
  },
  {
    id: "faq-privacy",
    question: "Is my most personal data safe?",
    answer:
      "Your data is yours. You control what you share, and WeFit never sells sensitive health data to advertisers.",
  },
  {
    id: "faq-life-and-budget",
    question: "Will it fit my real life and budget?",
    answer:
      "WeFit considers your budget, time, responsibilities and access to services when recommending your next step.",
  },
  {
    id: "faq-professional-guidance",
    question: "Is it replacing my doctor or promising me success?",
    answer:
      "No. WeFit helps you understand your situation and reach the right professionals when you need their care or advice.",
  },
]

export function HomeReasonsAndFaq() {
  return (
    <div className="mx-auto grid w-4/5 max-w-6xl gap-10 pt-16 md:grid-cols-2 md:gap-12 lg:pt-21 xl:gap-16">
      <div className="grid content-start gap-6">
        <h2
          className="font-heading text-[clamp(1.75rem,1.2rem+1.2vw,2.25rem)]/tight font-bold max-md:text-center"
          id="why-people-choose-wefit"
          tabIndex={-1}
        >
          Why People <span className="block text-wefit-lime">Choose WeFit</span>
        </h2>

        <ItemGroup
          aria-label="Why people choose WeFit"
          className="w-fit max-w-full gap-5 justify-self-center md:justify-self-end"
        >
          {reasons.map(({ Icon, title, detail }) => (
            <Item className="gap-4 p-0" key={title} role="listitem">
              <ItemMedia className="translate-y-0! self-center!">
                <Icon
                  aria-hidden="true"
                  className="size-7 text-wefit-lime"
                  strokeWidth={1.75}
                />
              </ItemMedia>
              <ItemContent className="gap-0.5">
                <ItemTitle className="text-base font-bold">{title}</ItemTitle>
                <ItemDescription className="text-wefit-text-secondary">
                  {detail}
                </ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      </div>

      <section
        aria-labelledby="faqs-title"
        className="scroll-mt-6"
        id="faqs"
        tabIndex={-1}
      >
        <h2
          className="font-heading text-xl font-bold md:text-2xl"
          id="faqs-title"
        >
          Frequently Asked Questions
        </h2>
        <Accordion className="mt-3">
          {questions.map(({ id, question, answer }) => (
            <AccordionItem id={id} key={id}>
              <AccordionTrigger className="focus-visible:wefit-focus! min-h-12 items-center gap-3 hover:text-wefit-lime hover:no-underline aria-expanded:text-wefit-lime aria-expanded:**:data-[slot=accordion-trigger-icon]:text-wefit-lime md:text-base">
                {question}
              </AccordionTrigger>
              <AccordionContent className="pb-3 text-sm leading-relaxed text-wefit-lime md:text-base">
                {answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>
  )
}
