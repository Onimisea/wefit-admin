import { cn } from "cn"
import type { ReactNode } from "react"

export function PageFrame({
  header,
  children,
  className,
}: {
  header?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div className="max-w-wefit-page mx-auto min-h-screen" id="top">
      {header}
      <main
        id="main-content"
        tabIndex={-1}
        className={cn("focus-visible:wefit-focus", className)}
      >
        {children}
      </main>
    </div>
  )
}
