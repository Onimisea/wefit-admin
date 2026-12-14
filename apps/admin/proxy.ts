import type { NextRequest } from "next/server"

import { guardAdminRequest } from "./lib/server/auth-guard"
import { verifyAdminSession } from "./lib/server/admin-session"

export function proxy(request: NextRequest) {
  return guardAdminRequest(request, verifyAdminSession)
}

export const config = {
  matcher: [
    "/((?!signin(?:/?$|/(?:glows|portrait|wefit-logo)\\.webp$)|not-found/(?:luminous-(?:background|map)\\.webp|wefit-logo\\.png)$|error/rhythm-(?:background|pulse|orbit)\\.webp$|api/signin(?:/complete)?$|api/signout$|_next(?:/|$)|wefit-icon\\.png$).*)",
  ],
}
