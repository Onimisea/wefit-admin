import { ToastNotifications } from "@workspace/ui/components/toast-notifications"
import type { Metadata, Viewport } from "next"

import "./globals.css"

export const metadata: Metadata = {
  title:
    "WeFit | A whole-person platform for your health, your growth and your life",
  description:
    "WeFit connects your health, growth and life to help you focus on what matters most right now.",
  icons: {
    icon: { url: "/wefit-icon.png", type: "image/png", sizes: "512x512" },
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark",
  themeColor: "#0D1613",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark wefit-document font-sans antialiased">
      <body className="bg-background text-foreground">
        {children}
        <ToastNotifications />
      </body>
    </html>
  )
}
