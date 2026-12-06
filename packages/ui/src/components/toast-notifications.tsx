"use client"

import { ToastContainer } from "react-toastify"

export function ToastNotifications() {
  return (
    <ToastContainer
      aria-label="Notifications"
      position="top-center"
      theme="dark"
      autoClose={6500}
      transition={false}
      className="[--toastify-color-dark:var(--color-wefit-forest)] [--toastify-color-error:var(--color-wefit-danger)] [--toastify-color-success:var(--color-wefit-lime)] [--toastify-icon-color-error:var(--color-wefit-danger)] [--toastify-icon-color-success:var(--color-wefit-lime)] [--toastify-text-color-dark:var(--color-wefit-white)]"
      toastClassName={String.raw`border border-wefit-border-subtle font-sans [&.Toastify\_\_toast--error]:[--toastify-color-dark:#991b1b]`}
    />
  )
}
