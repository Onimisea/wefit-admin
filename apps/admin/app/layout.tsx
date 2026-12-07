import { ToastNotifications } from "@workspace/ui/components/toast-notifications"
import type { Metadata, Viewport } from "next"

import "./globals.css"

export const metadata: Metadata = {
  title: "Admin Dashboard | WeFit",
  robots: { index: false, follow: false },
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
      <body className="bg-background text-foreground [--toastify-font-family:--theme(--font-sans)] [&_h1]:font-heading [&_h2]:font-heading">
        {children}
        <ToastNotifications />
      </body>
    </html>
  )
}
