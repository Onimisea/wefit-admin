/**
 * Domain association files that let the WeFit mobile apps use passkeys for this
 * domain (the WebAuthn relying party ID). Each file is served only when its
 * values are well formed, so a half-configured deploy answers 404 instead of
 * publishing a file the platforms would reject or, worse, trust wrongly.
 */
export type AppAssociation = {
  apple: { teamId: string; bundleId: string }
  android: { packageName: string; sha256CertFingerprints: string[] }
}

/**
 * Fill these in with the shipping app's identifiers (not secrets):
 * - Apple Team ID: developer.apple.com, Membership details (10 characters).
 * - Android fingerprints: SHA-256 of every key that signs the app (dev, release,
 *   Play App Signing), as 32 colon-separated uppercase hex bytes.
 * Until then both routes return 404.
 */
export const appAssociation: AppAssociation = {
  apple: { teamId: "", bundleId: "" },
  android: { packageName: "", sha256CertFingerprints: [] },
}

const TEAM_ID = /^[A-Z0-9]{10}$/
const BUNDLE_ID = /^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/
const PACKAGE_NAME = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/
const FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/

const headers = {
  "Cache-Control": "public, max-age=3600",
  "Content-Type": "application/json",
  "X-Content-Type-Options": "nosniff",
}

const withheld = () => new Response(null, { status: 404 })
const served = (body: unknown) => new Response(JSON.stringify(body), { headers })

export function appleAssociation({ apple }: AppAssociation): Response {
  if (!TEAM_ID.test(apple.teamId) || !BUNDLE_ID.test(apple.bundleId)) return withheld()
  return served({ webcredentials: { apps: [`${apple.teamId}.${apple.bundleId}`] } })
}

export function androidAssociation({ android }: AppAssociation): Response {
  const { packageName, sha256CertFingerprints } = android
  if (
    !PACKAGE_NAME.test(packageName) ||
    sha256CertFingerprints.length === 0 ||
    !sha256CertFingerprints.every((fingerprint) => FINGERPRINT.test(fingerprint))
  ) {
    return withheld()
  }
  return served([
    {
      relation: ["delegate_permission/common.get_login_creds"],
      target: {
        namespace: "android_app",
        package_name: packageName,
        sha256_cert_fingerprints: sha256CertFingerprints,
      },
    },
  ])
}
