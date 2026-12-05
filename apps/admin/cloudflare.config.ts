import { bindings, defineConfig, defineWorker } from "cf/config"

const deployments = {
  staging: {
    name: "wefit-admin-staging",
    domain: "staging-admin.wefitwow.com",
    backend: "https://staging-api.wefitwow.com",
  },
  production: {
    name: "wefit-admin-production",
    domain: "admin.wefitwow.com",
    backend: "https://api.wefitwow.com",
  },
} as const

export default defineConfig(({ mode }) => {
  const environment =
    mode === "staging" || mode === "production" ? mode : "local"
  const deployment =
    environment === "local" ? undefined : deployments[environment]
  const backend =
    deployment?.backend ?? process.env.WEFIT_PREVIEW_BACKEND_BASE_URL

  return {
    worker: defineWorker({
      name: deployment?.name ?? "wefit-admin-local",
      entrypoint: "./worker.ts",
      compatibilityDate: "2026-12-01",
      compatibilityFlags: ["nodejs_compat"],
      workersDev: false,
      previewUrls: false,
      domains: deployment ? [deployment.domain] : [],
      observability: { enabled: true, redactQueryString: true },
      assets: {
        htmlHandling: "none",
        notFoundHandling: "none",
        runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
      },
      env: {
        APP_ENVIRONMENT: bindings.text(environment),
        ASSETS: bindings.assets(),
        INVITATION_RATE_LIMIT: bindings.rateLimit({
          namespace: { local: "18040", staging: "18041", production: "18042" }[
            environment
          ],
          simple: { limit: 30, period: 60 },
        }),
        ...(environment === "local"
          ? { WEFIT_DASHBOARD_KEY: bindings.secret() }
          : {}),
        ...(backend ? { BACKEND_BASE_URL: bindings.text(backend) } : {}),
      },
    }),
  }
})
