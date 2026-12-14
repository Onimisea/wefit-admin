/** "User" is what every account is; it is not a staff role. */
export const staffRoles = (roles: string[]) =>
  roles.filter((role) => role !== "user")

export const tabListClassName =
  "h-auto max-w-full flex-wrap justify-start rounded-full border border-wefit-border-subtle bg-wefit-forest/40 p-1 group-data-horizontal/tabs:h-auto"

export const tabClassName =
  "h-auto min-h-11 cursor-pointer rounded-full px-3 text-sm font-bold sm:px-5 text-wefit-white data-selected:bg-wefit-lime data-selected:text-wefit-ink dark:text-wefit-white dark:hover:text-wefit-white dark:data-selected:border-transparent dark:data-selected:bg-wefit-lime dark:data-selected:text-wefit-ink"

export const badgeClassName =
  "inline-flex max-w-full items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold wrap-anywhere"

export const stateStyles: Record<string, string> = {
  accepted: "bg-wefit-lime/15 text-wefit-lime",
  pending: "bg-wefit-caution/15 text-wefit-caution",
  expired: "bg-wefit-coral/15 text-wefit-coral",
  damaged: "bg-wefit-coral/15 text-wefit-coral",
  neutral: "bg-wefit-white/10 text-wefit-white",
  positive: "bg-wefit-lime/15 text-wefit-lime",
  danger: "bg-wefit-coral/15 text-wefit-coral",
}

export const stateLabels: Record<string, string> = {
  accepted: "Accepted",
  pending: "Pending",
  expired: "Expired",
}
