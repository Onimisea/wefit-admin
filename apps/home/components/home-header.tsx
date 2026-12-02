"use client"

import { Button } from "@workspace/ui/components/button"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@workspace/ui/components/navigation-menu"
import {
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetTitle,
  SheetTrigger,
  type SheetAnimation,
} from "@workspace/ui/components/sheet"
import { buttonVariants } from "@workspace/ui/lib/button-variants"
import { cn } from "@workspace/ui/lib/utils"
import { motion, useReducedMotion, type Variants } from "framer-motion"
import { MenuIcon, XIcon } from "lucide-react"
import Image from "next/image"
import Link, { type LinkProps } from "next/link"
import { useState, useSyncExternalStore } from "react"

import {
  changeHomeMenuState,
  completeHomeMenuAnimation,
  earlyAccessColors,
  homeMenuItemMotion,
  homeMenuToggleColors,
  homeNavigationLinkAppearance,
  useHomeInteractionMotion,
} from "@/lib/home-interaction-motion"
import {
  getHomeHash,
  getServerHomeHash,
  jumpToHomeSection,
  navigateFromHomeMenu,
  scrollToHomeSection,
  subscribeToHomeHash,
} from "@/lib/scroll-to-home-section"

const MotionLink = motion.create(Link)
const MotionButton = motion.create(Button)
const MotionNavigationItem = motion.create(NavigationMenuItem)
const MotionSheetFooter = motion.create(SheetFooter)

const navigation = [
  { label: "Why WeFit", href: "#why-wefit" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "What You Get", href: "#what-you-get" },
  { label: "Safety & Privacy", href: "#safety-and-privacy" },
  { label: "FAQs", href: "#faqs" },
]

type NavigateToSection = typeof scrollToHomeSection

function HomeNavigationItem({
  label,
  href,
  isCurrent,
  onNavigate,
  entryMotion,
}: {
  label: string
  href: string
  isCurrent: boolean
  onNavigate: NavigateToSection
  entryMotion?: Variants
}) {
  const { ariaCurrent, colors } = homeNavigationLinkAppearance(isCurrent)
  const linkMotion = useHomeInteractionMotion(colors)

  return (
    <MotionNavigationItem variants={entryMotion}>
      <NavigationMenuLink
        asChild
        className="focus-visible:wefit-focus min-h-11 text-[10px] font-normal hover:font-bold focus:font-bold md:text-xs xl:text-sm"
      >
        <MotionLink
          {...linkMotion}
          aria-current={ariaCurrent}
          href={href}
          onNavigate={onNavigate.bind(null, href)}
        >
          {label}
        </MotionLink>
      </NavigationMenuLink>
    </MotionNavigationItem>
  )
}

function HomeNavigation({
  className,
  listClassName,
  currentHash,
  onNavigate,
  entryMotion,
}: {
  className?: string
  listClassName: string
  currentHash: string
  onNavigate: NavigateToSection
  entryMotion?: Variants
}) {
  return (
    <NavigationMenu aria-label="Main navigation" className={className}>
      <NavigationMenuList className={listClassName}>
        {navigation.map(({ label, href }) => (
          <HomeNavigationItem
            key={href}
            href={href}
            label={label}
            isCurrent={href === currentHash}
            onNavigate={onNavigate}
            entryMotion={entryMotion}
          />
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  )
}

function HomeEarlyAccessLink({
  className,
  onNavigate,
}: {
  className: string
  onNavigate?: LinkProps["onNavigate"]
}) {
  const ctaMotion = useHomeInteractionMotion(earlyAccessColors)

  return (
    <MotionLink
      {...ctaMotion}
      href="#early-access"
      onNavigate={onNavigate}
      className={cn(
        buttonVariants(),
        "focus-visible:wefit-focus! h-12 rounded-full px-5 text-xs font-bold transition-none md:text-sm xl:text-base",
        className
      )}
    >
      Early Access
    </MotionLink>
  )
}

export function HomeHeader() {
  const logoMotion = useHomeInteractionMotion({
    rest: { opacity: 1 },
    active: { opacity: 0.9 },
  })
  const [menuAnimation, setMenuAnimation] = useState<SheetAnimation>("closed")
  const toggleMotion = useHomeInteractionMotion(homeMenuToggleColors)
  const menuItemsMotion = homeMenuItemMotion(useReducedMotion())
  const currentHash = useSyncExternalStore(
    subscribeToHomeHash,
    getHomeHash,
    getServerHomeHash
  )
  const closeMenu = setMenuAnimation.bind(null, "closed")

  return (
    <header className="mx-auto flex max-w-[90%] items-center justify-between gap-4 py-7.5">
      <MotionLink
        {...logoMotion}
        className="focus-visible:wefit-focus inline-block shrink-0"
        href="#top"
        onNavigate={jumpToHomeSection.bind(null, "#top")}
        aria-label="WeFit Landing Page"
      >
        <Image
          alt="WeFit Logo"
          className="h-auto w-37.5"
          src="/wefit-logo.png"
          width={1024}
          height={607}
          unoptimized
        />
      </MotionLink>
      <HomeNavigation
        className="header-inline:block hidden"
        listClassName="flex-wrap gap-x-2"
        currentHash={currentHash}
        onNavigate={scrollToHomeSection}
      />
      <HomeEarlyAccessLink
        className="header-inline:inline-flex hidden"
        onNavigate={jumpToHomeSection.bind(null, "#early-access")}
      />
      <SheetTrigger
        isOpen={menuAnimation === "open"}
        onOpenChange={changeHomeMenuState.bind(null, setMenuAnimation)}
      >
        <MotionButton
          {...toggleMotion}
          aria-label="Menu"
          className="focus-visible:wefit-focus! header-inline:hidden size-12 transition-none"
          size="icon"
          variant="ghost"
        >
          <MenuIcon aria-hidden="true" className="size-6" />
        </MotionButton>
        <SheetContent
          animation={menuAnimation}
          className="bg-home-menu-surface px-3"
          panelClassName="w-2/5 max-w-48"
          onAnimationComplete={completeHomeMenuAnimation.bind(null, closeMenu)}
        >
          <SheetTitle className="sr-only" level={2}>
            Menu
          </SheetTitle>
          <SheetClose
            aria-label="Close menu"
            className="focus-visible:wefit-focus! ms-auto mb-4 flex size-12 text-wefit-coral transition-none hover:text-wefit-coral"
            size="icon"
            variant="ghost"
          >
            <XIcon aria-hidden="true" className="size-6" />
          </SheetClose>
          <HomeNavigation
            listClassName="flex-col items-stretch gap-1"
            currentHash={currentHash}
            onNavigate={navigateFromHomeMenu.bind(
              null,
              closeMenu,
              scrollToHomeSection
            )}
            entryMotion={menuItemsMotion}
          />
          <MotionSheetFooter variants={menuItemsMotion}>
            <HomeEarlyAccessLink
              className="w-full px-3"
              onNavigate={navigateFromHomeMenu.bind(
                null,
                closeMenu,
                jumpToHomeSection,
                "#early-access"
              )}
            />
          </MotionSheetFooter>
        </SheetContent>
      </SheetTrigger>
    </header>
  )
}
