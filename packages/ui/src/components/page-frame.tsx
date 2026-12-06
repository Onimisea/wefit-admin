import { cn } from "cn"
import type { ReactNode } from "react"

export function PageFrame({
  header,
  children,
  className,
  mainTabIndex = -1,
}: {
  header?: ReactNode
  children: ReactNode
  className?: string
  mainTabIndex?: -1 | 0
}) {
  return (
    <div className="max-w-wefit-page mx-auto min-h-screen" id="top">
      {header}
      <main
        id="main-content"
        tabIndex={mainTabIndex}
        className={cn("focus-visible:wefit-focus", className)}
      >
        {children}
      </main>
    </div>
  )
}
