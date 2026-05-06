// Tool: perplexity-search — AI-powered web search via local Perplexity proxy

import { z } from "zod"

const PROXY_BASE = process.env.PERPLEXITY_PROXY_URL || "http://127.0.0.1:4319"

export default {
  id: "perplexity-search",
  description:
    "Search the web using Perplexity AI via the local proxy. Unlike regular web search, Perplexity reads and synthesizes information from multiple sources into a direct answer. Use for questions that need summarized, up-to-date answers rather than a list of links.",
  parameters: z.object({
    query: z.string().min(1).describe("The search query or question to ask Perplexity"),
    model: z
      .string()
      .optional()
      .describe('Perplexity model to use (default: "perplexity"). Options: "perplexity", "perplexity-sonar"'),
  }),
  async execute(args: { query: string; model?: string }) {
    const { query, model = "perplexity" } = args

    if (!query || query.trim().length === 0) {
      throw new Error("query must not be empty")
    }

    const payload = {
      model,
      stream: false,
      messages: [{ role: "user", content: query }],
    }

    let response: Response
    try {
      response = await fetch(`${PROXY_BASE}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      throw new Error(`Perplexity proxy request failed: ${msg}. Is the proxy running on ${PROXY_BASE}?`)
    }

    if (!response.ok) {
      const body = await response.text()
      throw new Error(`Perplexity proxy returned HTTP ${response.status}: ${body}`)
    }

    let data: { choices?: { message?: { content?: string } }[] }
    try {
      data = (await response.json()) as typeof data
    } catch {
      throw new Error("Perplexity proxy returned invalid JSON")
    }

    const content = data.choices?.[0]?.message?.content || ""

    if (!content) {
      throw new Error("Perplexity returned an empty response")
    }

    return {
      title: `perplexity-search: ${query}`,
      output: content,
      metadata: { query, model },
    }
  },
}
