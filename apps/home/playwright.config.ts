import { defineConfig } from "@playwright/test"

const url = "http://localhost:3000"

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  outputDir: ".next/playwright-results",
  use: { baseURL: url },
  webServer: {
    command: "npm run dev -- --port 3000",
    reuseExistingServer: !process.env.CI,
    url,
  },
})
