"use client"

import { LinkButton } from "@workspace/ui/components/button"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@workspace/ui/components/navigation-menu"
import { motion, MotionConfig, type Variants } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { FaFacebookF, FaInstagram, FaTiktok } from "react-icons/fa6"

type FooterDestination = {
  label: string
  href?: string
}

const legalLinks: FooterDestination[] = [
  { label: "Privacy Policy", href: undefined },
  { label: "Terms of Use", href: undefined },
]

const socialLinks: (FooterDestination & { Icon: typeof FaFacebookF })[] = [
  {
    label: "Facebook",
    href: "https://www.facebook.com/profile.php?id=61595509410261",
    Icon: FaFacebookF,
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/wefit.wow?cnvx=ZXNteHZxcGEwdzRi&utm_source=qr",
    Icon: FaInstagram,
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@wefit.wow?_r=1&_t=ZS-9BwLi4HptuZ",
    Icon: FaTiktok,
  },
]

const MotionNavigationMenuLink = motion.create(NavigationMenuLink)
const socialIconScale = {
  rest: { scale: 1 },
  active: { scale: 1.25 },
} satisfies Variants

export function HomeFooterBottom() {
  return (
    <div className="bg-wefit-obsidian" data-slot="home-footer-bottom">
      <div className="mobile-xl:w-11/12 mobile-xl:grid-cols-[auto_1fr_auto] mobile-xl:items-center mobile-xl:gap-2 mx-auto grid w-4/5 max-w-6xl justify-items-center gap-4 py-8 md:w-4/5 md:grid-cols-[1fr_auto_1fr] md:gap-6 md:py-10">
        <Link
          className="focus-visible:wefit-focus mobile-xl:justify-self-start cursor-pointer rounded-lg"
          href="/#top"
        >
          <Image
            alt="WeFit"
            className="mobile-xl:w-20 h-auto w-32 md:w-32"
            height={267}
            src="/home/wefit-logo.webp"
            unoptimized
            width={450}
          />
        </Link>

        <NavigationMenu aria-label="Legal">
          <NavigationMenuList className="mobile-xl:gap-2 gap-5 md:gap-5">
            {legalLinks.map(({ label, href }) => (
              <NavigationMenuItem key={label}>
                <LinkButton
                  className="focus-visible:wefit-focus mobile-xl:text-xs min-h-11 cursor-pointer px-0 text-wefit-sand no-underline transition-colors duration-240 ease-out hover:text-wefit-lime hover:no-underline motion-reduce:transition-none md:text-sm"
                  href={href}
                  isDisabled={!href}
                  variant="link"
                >
                  {label}
                </LinkButton>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>

        <MotionConfig
          reducedMotion="user"
          transition={{ duration: 0.24, ease: "easeOut" }}
        >
          <NavigationMenu
            aria-label="Social media"
            className="mobile-xl:justify-self-end"
          >
            <NavigationMenuList className="mobile-xl:gap-2 gap-3 md:gap-3">
              {socialLinks.map(({ label, href, Icon }) => (
                <NavigationMenuItem key={label}>
                  <MotionNavigationMenuLink
                    animate="rest"
                    aria-disabled={!href}
                    aria-label={label}
                    className="group size-11 cursor-pointer justify-center rounded-full p-0 text-wefit-sand outline-none"
                    href={href}
                    initial={false}
                    role="link"
                    tabIndex={0}
                    whileFocus="active"
                    whileHover="active"
                  >
                    <motion.span
                      className="group-focus-visible:wefit-focus pointer-events-none grid size-full rounded-full bg-linear-to-br from-wefit-coral to-wefit-lime p-0.5"
                      data-slot="footer-social-circle"
                      variants={socialIconScale}
                    >
                      <span className="bg-wefit-obsidian grid size-full place-items-center rounded-full">
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                    </motion.span>
                  </MotionNavigationMenuLink>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </MotionConfig>
      </div>
    </div>
  )
}
