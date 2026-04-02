// Claude Web Proxy plugin for Atom
//
// What this does:
//   1. Loads the API key from ~/.config/atom/claude-web-proxy-token.json
//      or CLAUDE_WEB_PROXY_API_KEY env var.
//   2. Registers "claude-web-proxy" as a runtime provider (baseURL 127.0.0.1:4318/v1)
//      so you can use  main_model: claude-web-proxy/claude-sonnet-4-6  in config.yaml
//      without manually adding it under providers:.
//   3. On session.created: health-checks the proxy. If it is not responding,
//      attempts to start it via scripts/start-claude-proxy.sh (auto-restart loop
//      already built into that script).
//   4. On provider.request.error: if the proxy returns a connection error or 5xx,
//      signals a retry (up to 1 extra attempt). Useful when the proxy briefly
//      restarts under load.
//
// To activate:
//   Set main_model: claude-web-proxy/claude-sonnet-4-6  in ~/.config/atom/config.yaml
//   (or any other model ID from the free-tier list in specs/claude-web-proxy.md)

import * as fs from "fs"
import * as path from "path"
import * as os from "os"
import type { PluginFn } from "/Users/mac/01-CodeSpace/Personal-Lab/02-Experiment/Atom/src/plugin/plugin"

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PROXY_PORT      = parseInt(process.env.CLAUDE_PROXY_PORT ?? "4318", 10)
const PROXY_BASE_URL  = `http://127.0.0.1:${PROXY_PORT}/v1`
const PROXY_HEALTH    = `http://127.0.0.1:${PROXY_PORT}/health`
const TOKEN_FILE      = path.join(os.homedir(), ".config", "atom", "claude-web-proxy-token.json")

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function loadApiKey(): string | null {
  if (process.env.CLAUDE_WEB_PROXY_API_KEY) {
    return process.env.CLAUDE_WEB_PROXY_API_KEY
  }
  try {
    const raw = fs.readFileSync(TOKEN_FILE, "utf-8")
    const data = JSON.parse(raw) as { apiKey?: string }
    return data.apiKey ?? null
  } catch {
    return null
  }
}

async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(PROXY_HEALTH, {
      signal: AbortSignal.timeout(2_000),
    })
    return res.ok
  } catch {
    return false
  }
}

async function startProxy(atomRoot: string): Promise<void> {
  const script = path.join(atomRoot, "scripts", "start-claude-proxy.sh")
  if (!fs.existsSync(script)) {
    console.warn(`[claude-web-proxy] start script not found at ${script} — skipping auto-start`)
    return
  }

  console.log("[claude-web-proxy] Proxy not running — attempting auto-start via tmux...")
  const proc = Bun.spawn(["bash", script], {
    stdout: "ignore",
    stderr: "ignore",
    // detach so it outlives the current process
  })
  // Give the proxy a moment to boot before the first request
  await new Promise((r) => setTimeout(r, 1_500))
}

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------

const plugin: PluginFn = async (ctx) => {
  const apiKey = loadApiKey()

  if (!apiKey) {
    console.warn(
      "[claude-web-proxy] No API key found. " +
      "Set CLAUDE_WEB_PROXY_API_KEY or create ~/.config/atom/claude-web-proxy-token.json. " +
      "Plugin is inactive.",
    )
    return {}
  }

  // Register the provider so "claude-web-proxy/model" works in config.yaml
  ctx.registerProvider("claude-web-proxy", {
    baseURL: PROXY_BASE_URL,
    apiKey,
  })

  return {
    // -----------------------------------------------------------------------
    // session.created — health-check + optional auto-start
    // -----------------------------------------------------------------------
    "session.created": async (_input, _output) => {
      const alive = await checkHealth()
      if (!alive) {
        await startProxy(ctx.atomRoot)
        // One final check after attempted start
        const retried = await checkHealth()
        if (!retried) {
          console.warn(
            `[claude-web-proxy] Proxy still not responding at ${PROXY_HEALTH}. ` +
            "Requests to claude-web-proxy will fail until it starts.",
          )
        } else {
          console.log(`[claude-web-proxy] Proxy is up at ${PROXY_BASE_URL}`)
        }
      }
    },

    // -----------------------------------------------------------------------
    // provider.request.error — retry once on connection/5xx errors
    // -----------------------------------------------------------------------
    "provider.request.error": async (input, output) => {
      if (input.provider !== "claude-web-proxy") return

      const code = input.statusCode
      const err  = input.error as any

      // Connection refused / network error → proxy likely restarted
      const isConnectionError =
        !code && err?.cause?.code === "ECONNREFUSED"

      // 5xx server errors are also retryable
      const isServerError = typeof code === "number" && code >= 500 && code < 600

      if (isConnectionError || isServerError) {
        console.warn(
          `[claude-web-proxy] Request failed (${isConnectionError ? "ECONNREFUSED" : code}) — ` +
          "retrying once...",
        )
        output.retry = true
        // Keep the same provider/model — processStream will retry
      }
    },
  }
}

export default plugin
