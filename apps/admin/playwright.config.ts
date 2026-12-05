import { defineConfig } from "@playwright/test"

const url = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3001"

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  outputDir: ".next/playwright-results",
  use: { baseURL: url },
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        reuseExistingServer: !process.env.CI,
        url: new URL("/wefit-icon.png", url).href,
      },
})
