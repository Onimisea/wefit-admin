import { readFile, writeFile } from "node:fs/promises"

const source = process.argv[2]
if (!source) throw new Error("Pass the path to FastAPI's openapi.json.")

const spec = JSON.parse(await readFile(source, "utf8"))
const paths = {}
for (const path of [
  "/v1/waitlist/verify/email",
  "/v1/waitlist/verify/email/verify",
  "/v1/waitlist",
]) {
  const post = spec.paths[path]?.post
  if (!post) throw new Error(`FastAPI OpenAPI is missing POST ${path}.`)
  paths[path] = { post }
}

const schemas = {}
function includeRefs(value) {
  if (!value || typeof value !== "object") return
  if (typeof value.$ref === "string") {
    const prefix = "#/components/schemas/"
    if (!value.$ref.startsWith(prefix))
      throw new Error(`Unsupported ref: ${value.$ref}`)
    const name = value.$ref.slice(prefix.length)
    if (Object.hasOwn(schemas, name)) return
    const schema = spec.components.schemas[name]
    if (!schema) throw new Error(`Missing OpenAPI schema: ${name}`)
    schemas[name] = schema
    includeRefs(schema)
    return
  }
  Object.values(value).forEach(includeRefs)
}
includeRefs(paths)

const snapshot = {
  openapi: spec.openapi,
  info: { title: "WeFit public waitlist", version: spec.info.version },
  paths,
  components: { schemas },
}
await writeFile(
  new URL("../contracts/waitlist.openapi.json", import.meta.url),
  JSON.stringify(snapshot, null, 2) + "\n"
)
