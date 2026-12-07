import type { NextRequest } from "next/server"

import { guardAdminRequest } from "./lib/server/auth-guard"
import { verifyAdminSession } from "./lib/server/admin-session"

export function proxy(request: NextRequest) {
  return guardAdminRequest(request, verifyAdminSession)
}

export const config = {
  matcher: [
    "/((?!signin(?:/?$|/(?:glows|portrait|wefit-logo)\\.webp$)|api/signin(?:/(?:complete|invitation))?$|api/signout$|_next(?:/|$)|wefit-icon\\.png$).*)",
  ],
}
