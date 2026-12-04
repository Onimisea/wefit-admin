"use client"

import type { CSSProperties } from "react"
import { ToastContainer } from "react-toastify"

const toastTheme = {
  "--toastify-color-dark": "var(--color-wefit-forest)",
  "--toastify-text-color-dark": "var(--color-wefit-white)",
  "--toastify-color-success": "var(--color-wefit-lime)",
  "--toastify-icon-color-success": "var(--color-wefit-lime)",
  "--toastify-color-error": "var(--color-wefit-danger)",
  "--toastify-icon-color-error": "var(--color-wefit-danger)",
} as CSSProperties

export function ToastNotifications() {
  return (
    <ToastContainer
      aria-label="Notifications"
      position="top-center"
      theme="dark"
      autoClose={6500}
      transition={false}
      style={toastTheme}
      toastClassName="border border-wefit-border-subtle font-sans"
    />
  )
}
