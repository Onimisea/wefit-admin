import assert from "node:assert/strict"
import { test } from "node:test"

import { renderToStaticMarkup } from "react-dom/server"

test("the root page renders the admin heading in the shared page layout", async () => {
  const { default: Page } = await import("../app/page")
  const html = renderToStaticMarkup(<Page />)

  assert.match(html, /<main\b[^>]*\bid="main-content"/)
  assert.deepEqual(
    [...html.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/g)].map(([, text]) => text),
    ["Admin Dashboard"]
  )
})
