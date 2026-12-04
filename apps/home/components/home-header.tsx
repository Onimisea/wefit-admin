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
import { motion, useReducedMotion, type Variants } from "framer-motion"
import { MenuIcon, XIcon } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useState, useSyncExternalStore } from "react"

import {
  changeHomeMenuState,
  completeHomeMenuAnimation,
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

import { HomeEarlyAccessLink } from "./home-early-access-link"

const MotionLink = motion.create(Link)
const MotionButton = motion.create(Button)
const MotionNavigationItem = motion.create(NavigationMenuItem)
const MotionSheetFooter = motion.create(SheetFooter)

const navigation = [
  { label: "The Problem", href: "#why-wefit" },
  { label: "The Chain Reaction", href: "#chain-reaction" },
  { label: "The Shift", href: "#the-shift" },
  { label: "How It Works", href: "#how-it-works" },
  { label: "Why Choose WeFit", href: "#why-people-choose-wefit" },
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
        className="focus-visible:wefit-focus header-inline:max-xl:px-1 min-h-11 text-[10px] font-normal hover:font-bold focus:font-bold md:text-xs xl:text-sm"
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
    <header className="mx-auto flex max-w-4/5 items-center justify-between gap-4 py-7.5">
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
          src="/home/wefit-logo.webp"
          width={450}
          height={267}
          unoptimized
        />
      </MotionLink>
      <HomeNavigation
        className="header-inline:block hidden"
        listClassName="flex-wrap gap-x-0.5 xl:gap-x-2"
        currentHash={currentHash}
        onNavigate={scrollToHomeSection}
      />
      <HomeEarlyAccessLink className="header-inline:inline-flex hidden">
        Early Access
      </HomeEarlyAccessLink>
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
            <HomeEarlyAccessLink className="w-full px-3" onNavigate={closeMenu}>
              Early Access
            </HomeEarlyAccessLink>
          </MotionSheetFooter>
        </SheetContent>
      </SheetTrigger>
    </header>
  )
}
