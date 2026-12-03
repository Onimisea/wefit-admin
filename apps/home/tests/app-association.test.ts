import assert from "node:assert/strict"
import { test } from "node:test"

import { GET as getAndroidAssociation } from "../app/association/android/route"
import { GET as getAppleAssociation } from "../app/association/apple/route"
import {
  androidAssociation,
  appAssociation,
  appleAssociation,
  type AppAssociation,
} from "../lib/app-association"
import nextConfig from "../next.config"

const fingerprint = Array.from({ length: 32 }, (_, index) =>
  index.toString(16).padStart(2, "0").toUpperCase()
).join(":")

const configured: AppAssociation = {
  apple: { teamId: "ABCDE12345", bundleId: "com.example.app" },
  android: { packageName: "com.example.app", sha256CertFingerprints: [fingerprint] },
}

test("the Apple file lists the app that may use this domain's passkeys", async () => {
  const response = appleAssociation(configured)

  assert.equal(response.status, 200)
  assert.equal(response.headers.get("content-type"), "application/json")
  assert.equal(response.headers.get("x-content-type-options"), "nosniff")
  assert.match(response.headers.get("cache-control") ?? "", /^public, max-age=\d+$/)
  assert.deepEqual(await response.json(), {
    webcredentials: { apps: ["ABCDE12345.com.example.app"] },
  })
})

test("the Android file grants login credentials to every listed signing key", async () => {
  const second = fingerprint.replace(/^00/, "FF")
  const response = androidAssociation({
    ...configured,
    android: { ...configured.android, sha256CertFingerprints: [fingerprint, second] },
  })

  assert.equal(response.status, 200)
  assert.equal(response.headers.get("content-type"), "application/json")
  assert.equal(response.headers.get("x-content-type-options"), "nosniff")
  assert.deepEqual(await response.json(), [
    {
      relation: ["delegate_permission/common.get_login_creds"],
      target: {
        namespace: "android_app",
        package_name: "com.example.app",
        sha256_cert_fingerprints: [fingerprint, second],
      },
    },
  ])
})

const unusableApple = [
  { label: "an unset Team ID", apple: { ...configured.apple, teamId: "" } },
  { label: "a lowercase Team ID", apple: { ...configured.apple, teamId: "abcde12345" } },
  { label: "a short Team ID", apple: { ...configured.apple, teamId: "ABCDE1234" } },
  { label: "an unset bundle ID", apple: { ...configured.apple, bundleId: "" } },
  { label: "a bundle ID with a space", apple: { ...configured.apple, bundleId: "com.wefit app" } },
  { label: "a bundle ID with a slash", apple: { ...configured.apple, bundleId: "com/wefit" } },
]

for (const scenario of unusableApple) {
  test(`the Apple file is withheld for ${scenario.label}`, async () => {
    const response = appleAssociation({ ...configured, apple: scenario.apple })

    assert.equal(response.status, 404)
    assert.equal(await response.text(), "")
  })
}

const unusableAndroid = [
  { label: "an unset package", android: { ...configured.android, packageName: "" } },
  { label: "a package with a space", android: { ...configured.android, packageName: "com wefit" } },
  { label: "a package without a dot", android: { ...configured.android, packageName: "wefit" } },
  { label: "no fingerprints", android: { ...configured.android, sha256CertFingerprints: [] } },
  {
    label: "a lowercase fingerprint",
    android: { ...configured.android, sha256CertFingerprints: [fingerprint.toLowerCase()] },
  },
  {
    label: "a short fingerprint",
    android: { ...configured.android, sha256CertFingerprints: [fingerprint.slice(3)] },
  },
  {
    label: "a fingerprint without colons",
    android: { ...configured.android, sha256CertFingerprints: [fingerprint.replaceAll(":", "")] },
  },
  {
    label: "one valid and one malformed fingerprint",
    android: { ...configured.android, sha256CertFingerprints: [fingerprint, "AA:BB"] },
  },
]

for (const scenario of unusableAndroid) {
  test(`the Android file is withheld for ${scenario.label}`, async () => {
    const response = androidAssociation({ ...configured, android: scenario.android })

    assert.equal(response.status, 404)
    assert.equal(await response.text(), "")
  })
}

test("the routes serve the site's configured association", async () => {
  const apple = await getAppleAssociation()
  const android = await getAndroidAssociation()
  const expectedApple = appleAssociation(appAssociation)
  const expectedAndroid = androidAssociation(appAssociation)

  assert.equal(apple.status, expectedApple.status)
  assert.equal(await apple.text(), await expectedApple.text())
  assert.equal(android.status, expectedAndroid.status)
  assert.equal(await android.text(), await expectedAndroid.text())
})

test("the platform well-known URLs are served by the association routes", async () => {
  const rewrites = await nextConfig.rewrites?.()

  assert.deepEqual(rewrites, [
    { source: "/.well-known/apple-app-site-association", destination: "/association/apple" },
    { source: "/.well-known/assetlinks.json", destination: "/association/android" },
  ])
})
