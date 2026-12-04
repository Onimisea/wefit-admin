import "server-only"

import { requestBackend } from "@workspace/api/server"
import type { paths } from "@workspace/api/waitlist-contract"
import type { ZodType } from "zod"

type WaitlistPath = keyof paths
type WaitlistRequest<Path extends WaitlistPath> =
  paths[Path]["post"]["requestBody"]["content"]["application/json"]

export async function postWaitlist<Path extends WaitlistPath, Result>(
  path: Path,
  body: WaitlistRequest<Path>,
  status: number,
  response: ZodType<Result>,
  signal: AbortSignal
) {
  const result = await requestBackend(path, {
    method: "POST",
    body,
    signal,
    decode: (value) => response.parse(value),
  })
  if (result.status !== status)
    throw new Error("Unexpected waitlist response status")
  return result.data
}
