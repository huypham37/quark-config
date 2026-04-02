// ToolServer Runtime — standalone version
// Copy this file to your tool directory

import * as readline from "readline"
import type { ZodType, ZodObject, ZodRawShape } from "zod"

// Protocol types
interface DescribeRequest { type: "describe"; id: string }
interface ExecuteRequest { type: "execute"; id: string; args: Record<string, unknown>; context: { sessionId: string; messageId: string } }
interface ShutdownRequest { type: "shutdown"; id: string }
type AtomRequest = DescribeRequest | ExecuteRequest | ShutdownRequest

interface JsonSchema {
  type: "object"
  properties: Record<string, JsonSchemaProperty>
  required?: string[]
  additionalProperties?: boolean
}

interface JsonSchemaProperty {
  type: "string" | "number" | "boolean" | "array" | "object"
  description?: string
  enum?: (string | number)[]
  items?: JsonSchemaProperty
  properties?: Record<string, JsonSchemaProperty>
  required?: string[]
  default?: unknown
}

export interface ToolServerDef<T extends ZodType = ZodType> {
  id: string
  description: string
  parameters: T
  execute: (
    args: T extends ZodType<infer U> ? U : never,
    ctx: { sessionId: string; messageId: string }
  ) => Promise<{ title: string; output: string; metadata: Record<string, unknown> }>
}

export function createToolServer<T extends ZodType>(def: ToolServerDef<T>): void {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false,
  })

  const send = (msg: object) => console.log(JSON.stringify(msg))

  rl.on("line", async (line) => {
    let request: AtomRequest
    try {
      request = JSON.parse(line)
    } catch {
      send({ type: "error", id: "0", error: { code: "PARSE_ERROR", message: "Invalid JSON" } })
      return
    }

    try {
      switch (request.type) {
        case "describe":
          send({
            type: "describe",
            id: request.id,
            tool: {
              id: def.id,
              description: def.description,
              parameters: zodToJsonSchema(def.parameters),
            },
          })
          break
        case "execute":
          const parseResult = def.parameters.safeParse(request.args)
          if (!parseResult.success) {
            send({ type: "error", id: request.id, error: { code: "VALIDATION_ERROR", message: parseResult.error.message } })
            return
          }
          const result = await def.execute(parseResult.data, request.context)
          send({ type: "execute", id: request.id, result })
          break
        case "shutdown":
          process.exit(0)
      }
    } catch (err: any) {
      send({ type: "error", id: request.id, error: { code: "EXECUTION_ERROR", message: err.message } })
    }
  })

  rl.on("close", () => process.exit(0))
  send({ type: "ready" })
}

function zodToJsonSchema(schema: ZodType): JsonSchema {
  const def = (schema as any)._def
  if (def.typeName !== "ZodObject") {
    return { type: "object", properties: {} }
  }

  const shape = (schema as ZodObject<ZodRawShape>).shape
  const properties: Record<string, JsonSchemaProperty> = {}
  const required: string[] = []

  for (const [key, value] of Object.entries(shape)) {
    properties[key] = zodPropertyToJsonSchema(value as ZodType)
    const valueDef = (value as any)._def
    if (valueDef.typeName !== "ZodOptional" && valueDef.typeName !== "ZodDefault") {
      required.push(key)
    }
  }

  return { type: "object", properties, required: required.length > 0 ? required : undefined, additionalProperties: false }
}

function zodPropertyToJsonSchema(schema: ZodType): JsonSchemaProperty {
  const def = (schema as any)._def
  const typeName = def.typeName

  if (typeName === "ZodOptional" || typeName === "ZodNullable") return zodPropertyToJsonSchema(def.innerType)
  if (typeName === "ZodDefault") {
    const inner = zodPropertyToJsonSchema(def.innerType)
    inner.default = def.defaultValue()
    return inner
  }

  const description = def.description
  switch (typeName) {
    case "ZodString": return { type: "string", description }
    case "ZodNumber": return { type: "number", description }
    case "ZodBoolean": return { type: "boolean", description }
    case "ZodEnum": return { type: "string", enum: def.values, description }
    case "ZodArray": return { type: "array", items: zodPropertyToJsonSchema(def.type), description }
    case "ZodObject":
      const objSchema = zodToJsonSchema(schema)
      return { type: "object", properties: objSchema.properties, required: objSchema.required, description }
    default: return { type: "string", description }
  }
}
