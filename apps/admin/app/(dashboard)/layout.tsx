import type { ReactNode } from "react"

import { RealtimeProvider } from "@/components/realtime/realtime-provider"

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <RealtimeProvider enabled>{children}</RealtimeProvider>
}
