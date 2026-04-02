// Tool: compact — compact the conversation context
//
// This is the user-space version of the built-in compact tool.
// By default the built-in is used; this file is a reference and can serve
// as a customization point.
//
// To override the built-in with this file:
//   1. Remove "compact" from BUILTIN_TOOLS in src/tool/loader.ts
//   2. Remove `register(compactTool)` from src/bootstrap.ts
//   3. Declare "compact" in your profile's tools[] array
//
// Requires ATOM_DIR env variable (set by bin/atom automatically).

import { z } from "zod"

// Lazy-loaded internals — resolved once on first execute call.
// Modules are already in Bun's cache from the main bootstrap, so
// these dynamic imports are just cache lookups at runtime.
let _m: {
  bus: any
  resolveCompaction: any
  loadMessages: any
  toModelMessages: any
  createAssistantMessage: any
  addPart: any
  finishMessage: any
  saveUserMessage: any
  createSession: any
  estimateTokens: any
  resolveModel: any
  dbToTuiMessages: any
} | null = null

async function internals() {
  if (_m) return _m
  const dir = process.env.ATOM_DIR
  if (!dir) throw new Error("ATOM_DIR is not set — make sure you're running via the bin/atom wrapper")

  const [events, resolver, message, session, compaction, prompt, state] = await Promise.all([
    import(`${dir}/src/session/events.ts`),
    import(`${dir}/src/session/compact-resolver.ts`),
    import(`${dir}/src/session/message.ts`),
    import(`${dir}/src/session/session.ts`),
    import(`${dir}/src/session/compaction.ts`),
    import(`${dir}/src/session/prompt.ts`),
    import(`${dir}/src/tui/state.ts`),
  ])

  _m = {
    bus: events.bus,
    resolveCompaction: resolver.resolve,
    loadMessages: message.loadMessages,
    toModelMessages: message.toModelMessages,
    createAssistantMessage: message.createAssistantMessage,
    addPart: message.addPart,
    finishMessage: message.finishMessage,
    saveUserMessage: message.saveUserMessage,
    createSession: session.createSession,
    estimateTokens: compaction.estimateTokens,
    resolveModel: prompt.resolveModel,
    dbToTuiMessages: state.dbToTuiMessages,
  }

  return _m
}

export default {
  id: "compact",
  description:
    "Compact the conversation context by summarizing older messages. " +
    "Use when you notice the context is getting large or you're told context is running low.",
  parameters: z.object({}),

  async execute(_args: {}, ctx: { sessionId: string; messages: any[] }) {
    const m = await internals()
    const { sessionId, messages: modelMessages } = ctx

    const { messages, parts } = m.loadMessages(sessionId)
    const model = await m.resolveModel()

    m.bus.emit("compaction-start", { sessionId })

    try {
      const result = await m.resolveCompaction({
        trigger: "tool",
        ctx: {
          sessionId,
          messages,
          parts,
          modelMessages,
          model,
          agentPrompt: "",
          budget: null,
          persist: {
            createMessage: m.createAssistantMessage,
            addPart: m.addPart,
            finishMessage: m.finishMessage,
            saveUserMessage: m.saveUserMessage,
          },
          session: { create: m.createSession },
        },
      })

      m.bus.emit("compaction-end", { sessionId, result })

      if (result.type === "new-session") {
        if (result.newSessionId !== sessionId) {
          const { messages: newMsgs, parts: newParts } = m.loadMessages(result.newSessionId)
          const newModelMessages = m.toModelMessages(newMsgs, newParts)
          const estimatedTokens = m.estimateTokens("", newModelMessages)
          m.bus.emit("session-switch", {
            sessionId: result.newSessionId,
            messages: m.dbToTuiMessages(newMsgs, newParts),
            estimatedTokens,
          })
        }
        return {
          title: "Context compacted",
          output: `Compacted ${result.evictedCount} messages into summary.`,
          metadata: { evictedCount: result.evictedCount, newSessionId: result.newSessionId },
        }
      }

      if (result.type === "handoff") {
        return {
          title: "Compaction handoff",
          output: `Compaction deferred: ${result.reason}`,
          metadata: { reason: result.reason },
        }
      }

      return {
        title: "Compacted",
        output: "Compaction complete.",
        metadata: {},
      }
    } catch (err) {
      m.bus.emit("compaction-end", { sessionId, result: null })
      throw err
    }
  },
}
