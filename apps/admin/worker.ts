import vinext from "vinext/server/fetch-handler"

type Bindings = {
  INVITATION_RATE_LIMIT: {
    limit: (options: { key: string }) => Promise<{ success: boolean }>
  }
}

export default {
  async fetch(
    request: Request,
    env: Bindings,
    context: { waitUntil: (work: Promise<unknown>) => void }
  ) {
    const url = new URL(request.url)
    if (
      request.method === "POST" &&
      url.pathname === "/api/signin/invitation" &&
      request.headers.get("origin") === url.origin
    ) {
      const { success } = await env.INVITATION_RATE_LIMIT.limit({
        key: request.headers.get("cf-connecting-ip") ?? "unknown",
      })
      if (!success)
        return Response.json(
          { error: "rate_limited" },
          {
            status: 429,
            headers: { "Cache-Control": "no-store", "Retry-After": "60" },
          }
        )
    }
    return vinext.fetch(request, env, context)
  },
}
