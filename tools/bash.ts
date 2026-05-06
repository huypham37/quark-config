// Tool: bash — execute shell commands
//
// When the command is a `quark --sub-agent` invocation, uses spawn() with
// line-by-line stderr parsing to forward structured QUARK_EVENT: lines to
// the parent's event bus, enabling real-time sub-agent observability in TUI.

import { spawn } from "child_process"
import { exec } from "child_process"
import { promisify } from "util"
import { appendFileSync } from "fs"
import { z } from "zod"

const execAsync = promisify(exec)

const EVENT_PREFIX = "QUARK_EVENT:"
const MAX_OUTPUT = 50_000

/** Truncate output to prevent TUI crashes from massive tool results. */
function truncate(text: string): string {
  if (text.length <= MAX_OUTPUT) return text
  return text.slice(0, MAX_OUTPUT) + `\n\n... (truncated — ${text.length} bytes total)`
}

// Debug log to file (TUI captures stderr)
function debugLog(msg: string) {
  appendFileSync("/tmp/quark-bash-debug.log", `${new Date().toISOString()} ${msg}\n`)
}

/** Detect whether a command spawns a quark sub-agent */
function isSubAgentCommand(command: string): boolean {
  return /\bquark\b.*--sub-agent\b/.test(command)
}

/**
 * Strip stderr-to-stdout redirects (`2>&1`) from a command.
 *
 * When `2>&1` is present, the shell merges stderr into stdout.
 * Sub-agent events are written to stderr via QUARK_EVENT: prefix —
 * the redirect would cause the parent to never see them on the stderr pipe,
 * breaking SubAgentView rendering.
 */
function stripStderrRedirect(command: string): string {
  return command.replace(/\s+2>&1\b/g, "")
}

export default {
  id: "bash",
  description: `Execute a bash command in the shell. Use for running CLI tools, git commands, npm, etc. When you should NOT use it:
  - Reading files → use Read tool instead of cat
  - Searching files → use Grep instead of grep/rg
  - Finding files → use Glob instead of find
  - Editing files → use Edit instead of sed/awk
  - Creating files → use Write instead of echo >`,
  parameters: z.object({
    command: z.string().describe("The bash command to execute"),
    cwd: z.string().optional().describe("Working directory for the command"),
    timeout: z.number().optional().describe("Timeout in milliseconds (default: 30000)"),
  }),
  async execute(args: { command: string; cwd?: string; timeout?: number }, ctx?: any) {
    const { command, cwd, timeout: explicitTimeout } = args
    const isSubAgent = isSubAgentCommand(command)

    // Sub-agent commands get a much longer default timeout (10 minutes)
    // Regular commands default to 30s
    const timeout = explicitTimeout ?? (isSubAgent ? 600_000 : 30_000)

    // Sub-agent commands use spawn() for real-time stderr event parsing
    if (isSubAgent) {
      debugLog(`Sub-agent detected, ctx.callId=${ctx?.callId}, sessionId=${ctx?.sessionId}, messageId=${ctx?.messageId}`)
      return executeSubAgent(command, cwd, timeout, ctx)
    }

    // Regular commands use exec() as before
    try {
      const { stdout, stderr } = await execAsync(command, {
        cwd: cwd || process.cwd(),
        timeout,
        maxBuffer: 10 * 1024 * 1024,
        signal: ctx?.abort,
        env: {
          ...process.env,
          ...(ctx?.sessionId ? { QUARK_SESSION_ID: ctx.sessionId } : {}),
        },
      })

      const output = truncate([stdout, stderr].filter(Boolean).join("\n"))
      return {
        title: `bash: ${command.slice(0, 50)}${command.length > 50 ? "..." : ""}`,
        output: output || "(no output)",
        metadata: { command, cwd: cwd || process.cwd(), exitCode: 0 },
      }
    } catch (err: any) {
      const output = truncate([err.stdout, err.stderr, err.message].filter(Boolean).join("\n"))
      return {
        title: `bash (exit ${err.code || 1}): ${command.slice(0, 40)}`,
        output,
        metadata: { command, exitCode: err.code || 1 },
      }
    }
  },
}

// ---------------------------------------------------------------------------
// Sub-agent execution — spawn with streaming stderr parsing
// ---------------------------------------------------------------------------

async function executeSubAgent(
  command: string,
  cwd: string | undefined,
  timeout: number,
  ctx?: any,
) {
  // Strip 2>&1 so sub-agent events stay on the stderr pipe
  const cleanCommand = stripStderrRedirect(command)
  const profile = cleanCommand.match(/--profile\s+(\S+)/)?.[1] ?? "sub-agent"
  const parentCallId = ctx?.callId ?? ""
  const sessionId = ctx?.sessionId ?? ""
  const messageId = ctx?.messageId ?? ""

  // Lazily import bus from the project — works because the tool runs in
  // the same Bun process as the main agent.
  // Determine Quark project root from process.argv[1] (the script being run)
  // e.g., /Users/mac/.../Quark/src/cli.ts -> /Users/mac/.../Quark
  let atomDir = process.env.QUARK_DIR || ""
  if (!atomDir && process.argv[1]) {
    const scriptPath = process.argv[1]
    const srcIndex = scriptPath.lastIndexOf("/src/")
    if (srcIndex !== -1) {
      atomDir = scriptPath.slice(0, srcIndex)
    }
  }
  debugLog(`atomDir resolved to: ${atomDir}`)
  
  let bus: any = null
  try {
    const events = await import(`${atomDir}/src/session/events.ts`)
    bus = events.bus
    debugLog(`Bus imported OK, parentCallId=${parentCallId}, sessionId=${sessionId}, messageId=${messageId}`)
  } catch (err: any) {
    debugLog(`Bus import FAILED: ${err.message}`)
    // If import fails, fall back to no event forwarding
  }

  return new Promise<any>((resolve) => {
    let output = ""
    let killed = false
    const MAX_OUTPUT = 50_000

    const proc = spawn("/bin/sh", ["-c", cleanCommand], {
      cwd: cwd || process.cwd(),
      env: {
        ...process.env,
        ...(sessionId ? { QUARK_SESSION_ID: sessionId } : {}),
        QUARK_EMIT_EVENTS: "1",
      },
      stdio: ["ignore", "pipe", "pipe"],
    })

    const appendOutput = (text: string) => {
      if (output.length < MAX_OUTPUT) {
        output += text
      }
    }

    // stdout: collect output, but also parse QUARK_EVENT: lines as a safety
    // net in case stderr was still redirected via some other mechanism.
    let stdoutBuffer = ""
    proc.stdout?.on("data", (chunk: Buffer) => {
      stdoutBuffer += chunk.toString()
      const lines = stdoutBuffer.split("\n")
      stdoutBuffer = lines.pop() ?? ""

      for (const line of lines) {
        if (line.startsWith(EVENT_PREFIX) && bus) {
          try {
            const event = JSON.parse(line.slice(EVENT_PREFIX.length))
            forwardEvent(bus, sessionId, messageId, parentCallId, profile, event)
          } catch {
            appendOutput(line + "\n")
          }
        } else {
          appendOutput(line + "\n")
        }
      }
    })

    // stderr: parse line-by-line for QUARK_EVENT: prefix
    let stderrBuffer = ""
    proc.stderr?.on("data", (chunk: Buffer) => {
      stderrBuffer += chunk.toString()
      const lines = stderrBuffer.split("\n")
      stderrBuffer = lines.pop() ?? ""

      for (const line of lines) {
        if (line.startsWith(EVENT_PREFIX) && bus) {
          try {
            const event = JSON.parse(line.slice(EVENT_PREFIX.length))
            forwardEvent(bus, sessionId, messageId, parentCallId, profile, event)
          } catch {
            appendOutput(line + "\n")
          }
        } else {
          appendOutput(line + "\n")
        }
      }
    })

    // Timeout
    const timer = setTimeout(() => {
      killed = true
      proc.kill("SIGTERM")
      setTimeout(() => {
        if (!proc.killed) proc.kill("SIGKILL")
      }, 5000)
    }, timeout)

    // Abort
    const onAbort = () => {
      killed = true
      proc.kill("SIGTERM")
    }
    if (ctx?.abort) {
      ctx.abort.addEventListener("abort", onAbort, { once: true })
    }

    proc.on("close", (code) => {
      clearTimeout(timer)
      if (ctx?.abort) {
        ctx.abort.removeEventListener("abort", onAbort)
      }

      // Flush remaining stderr buffer
      if (stderrBuffer) {
        if (stderrBuffer.startsWith(EVENT_PREFIX) && bus) {
          try {
            const event = JSON.parse(stderrBuffer.slice(EVENT_PREFIX.length))
            forwardEvent(bus, sessionId, messageId, parentCallId, profile, event)
          } catch {
            appendOutput(stderrBuffer)
          }
        } else {
          appendOutput(stderrBuffer)
        }
        stderrBuffer = ""
      }

      // Flush remaining stdout buffer
      if (stdoutBuffer) {
        if (stdoutBuffer.startsWith(EVENT_PREFIX) && bus) {
          try {
            const event = JSON.parse(stdoutBuffer.slice(EVENT_PREFIX.length))
            forwardEvent(bus, sessionId, messageId, parentCallId, profile, event)
          } catch {
            appendOutput(stdoutBuffer)
          }
        } else {
          appendOutput(stdoutBuffer)
        }
        stdoutBuffer = ""
      }

      let finalOutput = output
      if (output.length >= MAX_OUTPUT) {
        finalOutput = output.slice(0, MAX_OUTPUT) + `\n\n... (truncated at ${MAX_OUTPUT} bytes)`
      }
      if (killed) {
        finalOutput += "\n\n(process killed — timeout or abort)"
      }

      resolve({
        title: `bash: ${command.slice(0, 50)}${command.length > 50 ? "..." : ""}`,
        output: finalOutput || "(no output)",
        metadata: {
          command,
          exitCode: code,
          killed,
          isSubAgent: true,
          subAgentProfile: profile,
        },
      })
    })

    proc.on("error", (err: Error) => {
      clearTimeout(timer)
      if (ctx?.abort) {
        ctx.abort.removeEventListener("abort", onAbort)
      }
      resolve({
        title: `bash error: ${command.slice(0, 40)}`,
        output: `Failed to execute command: ${err.message}`,
        metadata: { command, error: err.message },
      })
    })
  })
}

// ---------------------------------------------------------------------------
// Forward parsed sub-agent events to the parent's event bus
// ---------------------------------------------------------------------------

function forwardEvent(
  bus: any,
  sessionId: string,
  messageId: string,
  parentCallId: string,
  profile: string,
  event: any,
) {
  const base = { sessionId, messageId, parentCallId, profile }
  
  // DEBUG: log every event we forward
  debugLog(`Forwarding event: ${event.e}, parentCallId=${parentCallId}, tool=${event.t || "N/A"}`)

  switch (event.e) {
    case "tool-start":
      bus.emit("subagent-tool-start", { ...base, tool: event.t, callId: event.id })
      break
    case "tool-input":
      bus.emit("subagent-tool-input", { ...base, tool: event.t, callId: event.id, input: event.in })
      break
    case "tool-end":
      bus.emit("subagent-tool-end", { ...base, tool: event.t, callId: event.id, status: event.s, error: event.err })
      break
    case "step-finish":
      bus.emit("subagent-step-finish", { ...base, tokens: event.tokens, tokenLimit: event.tokenLimit, modelName: event.model })
      break
    case "text-delta":
      bus.emit("subagent-text-delta", { ...base, text: event.d })
      break
    case "loop-end":
      bus.emit("subagent-done", base)
      break
  }
}
