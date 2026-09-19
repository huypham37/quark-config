// Tool: reminders — list macOS Reminders via AppleScript
//
// Wraps the Apple `Reminders.app` AppleScript dictionary so the agent
// can enumerate lists or fetch reminders (incomplete by default) from
// one specific list or all lists at once.

import { spawn } from "child_process"
import { z } from "zod"

const FIELD_SEP = "\u0001" // record field separator
const RECORD_SEP = "\u0002" // record separator

interface Reminder {
  list: string
  name: string
  completed: boolean
  priority: number
  due: string
  body: string
}

/** Run an AppleScript fed via stdin; returns stdout or throws. */
function runOsascript(script: string, timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn("/usr/bin/osascript", ["-"], { stdio: ["pipe", "pipe", "pipe"] })
    let stdout = ""
    let stderr = ""
    const timer = setTimeout(() => {
      proc.kill("SIGKILL")
      reject(new Error(`osascript timed out after ${timeoutMs}ms`))
    }, timeoutMs)

    proc.stdout.on("data", (b: Buffer) => (stdout += b.toString()))
    proc.stderr.on("data", (b: Buffer) => (stderr += b.toString()))
    proc.on("error", (err) => {
      clearTimeout(timer)
      reject(err)
    })
    proc.on("close", (code) => {
      clearTimeout(timer)
      if (code === 0) {
        resolve(stdout)
      } else {
        reject(new Error(`osascript exited ${code}: ${stderr.trim() || stdout.trim()}`))
      }
    })

    proc.stdin.end(script)
  })
}

function escapeAppleStr(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')
}

function buildListsScript(): string {
  return `
tell application "Reminders"
  set out to ""
  repeat with l in lists
    set out to out & (name of l) & linefeed
  end repeat
  return out
end tell
`
}

function buildRemindersScript(opts: {
  list?: string
  includeCompleted: boolean
  limit: number
}): string {
  const fs = FIELD_SEP
  const rs = RECORD_SEP
  const target = opts.list
    ? `{list "${escapeAppleStr(opts.list)}"}`
    : `lists`
  // Use `a reference to` so bulk property reads work in one Apple Event each.
  // Iterating reminder-by-reminder is ~10× slower for non-trivial lists.
  const refExpr = opts.includeCompleted
    ? `a reference to (reminders of l)`
    : `a reference to (reminders of l whose completed is false)`

  return `
on toStr(v)
  if v is missing value then return ""
  try
    return v as string
  on error
    return ""
  end try
end toStr

tell application "Reminders"
  set out to ""
  set total to 0
  set maxItems to ${opts.limit}
  set targetLists to ${target}
  repeat with l in targetLists
    if total ≥ maxItems then exit repeat
    set listName to name of l
    set rsRef to ${refExpr}
    set cnt to count of rsRef
    if cnt > 0 then
      set theNames to name of rsRef
      set theCompleted to completed of rsRef
      set thePriorities to priority of rsRef
      set theDues to due date of rsRef
      set theBodies to body of rsRef
      repeat with i from 1 to cnt
        if total ≥ maxItems then exit repeat
        set out to out & listName & "${fs}" & my toStr(item i of theNames) & "${fs}" & ((item i of theCompleted) as string) & "${fs}" & ((item i of thePriorities) as string) & "${fs}" & my toStr(item i of theDues) & "${fs}" & my toStr(item i of theBodies) & "${rs}"
        set total to total + 1
      end repeat
    end if
  end repeat
  return out
end tell
`
}

function parseReminders(raw: string): Reminder[] {
  if (!raw) return []
  // Records are separated by RECORD_SEP and each contains FIELD_SEP fields.
  // osascript appends a trailing newline → ignore anything without a field sep.
  const records = raw.split(RECORD_SEP).filter((s) => s.includes(FIELD_SEP))
  return records.map((rec) => {
    const [list, name, completed, priority, due, body] = rec.split(FIELD_SEP)
    return {
      list: list ?? "",
      name: name ?? "",
      completed: completed === "true",
      priority: Number(priority) || 0,
      due: due ?? "",
      body: body ?? "",
    }
  })
}

function priorityLabel(p: number): string {
  // Reminders priority: 0 none, 1 high, 5 medium, 9 low
  if (p === 1) return "high"
  if (p === 5) return "medium"
  if (p === 9) return "low"
  return ""
}

function formatReminders(rs: Reminder[]): string {
  if (rs.length === 0) return "(no reminders)"
  const byList = new Map<string, Reminder[]>()
  for (const r of rs) {
    if (!byList.has(r.list)) byList.set(r.list, [])
    byList.get(r.list)!.push(r)
  }
  const lines: string[] = []
  for (const [list, items] of byList) {
    lines.push(`## ${list} (${items.length})`)
    for (const r of items) {
      const box = r.completed ? "[x]" : "[ ]"
      const bits: string[] = []
      const pr = priorityLabel(r.priority)
      if (pr) bits.push(`!${pr}`)
      if (r.due) bits.push(`due ${r.due}`)
      const suffix = bits.length ? `  (${bits.join(", ")})` : ""
      lines.push(`- ${box} ${r.name}${suffix}`)
      if (r.body && r.body.trim()) {
        for (const bl of r.body.split(/\r?\n/)) {
          if (bl.trim()) lines.push(`    ${bl}`)
        }
      }
    }
    lines.push("")
  }
  return lines.join("\n").trimEnd()
}

export default {
  id: "reminders",
  description:
    "Use this tool when users asking for their reminders. List macOS Reminders via AppleScript. Use mode=\"lists\" to enumerate reminder lists, or mode=\"reminders\" (default) to fetch reminders, optionally filtered by list. Defaults to incomplete reminders only. Requires Automation permission for the host process to control Reminders.app.",
  parameters: z.object({
    mode: z
      .enum(["lists", "reminders"])
      .optional()
      .describe('"lists" returns list names only; "reminders" returns reminder items. Default: "reminders".'),
    list: z
      .string()
      .optional()
      .describe('Name of a specific Reminders list to query. If omitted, queries every list.'),
    include_completed: z
      .boolean()
      .optional()
      .describe("Include completed reminders. Default: false."),
    limit: z
      .number()
      .int()
      .min(1)
      .max(500)
      .optional()
      .describe("Maximum number of reminders to return (1–500). Default: 100."),
    timeout_ms: z
      .number()
      .int()
      .min(1000)
      .max(120000)
      .optional()
      .describe("AppleScript timeout in milliseconds. Default: 60000."),
  }),
  async execute(args: {
    mode?: "lists" | "reminders"
    list?: string
    include_completed?: boolean
    limit?: number
    timeout_ms?: number
  }) {
    const mode = args.mode ?? "reminders"
    const timeout = args.timeout_ms ?? 60_000

    if (mode === "lists") {
      const raw = await runOsascript(buildListsScript(), timeout)
      const names = raw.split("\n").map((s) => s.trim()).filter(Boolean)
      return {
        title: "reminders: lists",
        output: names.length ? names.map((n) => `- ${n}`).join("\n") : "(no lists)",
        metadata: { mode, count: names.length },
      }
    }

    const limit = args.limit ?? 100
    const includeCompleted = args.include_completed ?? false
    const script = buildRemindersScript({
      list: args.list,
      includeCompleted,
      limit,
    })

    let raw: string
    try {
      raw = await runOsascript(script, timeout)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      // Common cases: missing automation permission, unknown list name
      if (/Application isn't running|-600/.test(msg)) {
        throw new Error("Reminders.app is not available. Open Reminders once, then retry.")
      }
      if (/Can.t get list|-1728/.test(msg)) {
        throw new Error(`Unknown Reminders list: ${args.list}`)
      }
      if (/not allowed|-1743/.test(msg)) {
        throw new Error(
          "Automation permission denied. Grant the host app access in System Settings → Privacy & Security → Automation → (your terminal/app) → Reminders.",
        )
      }
      throw new Error(`AppleScript failed: ${msg}`)
    }

    const reminders = parseReminders(raw)
    return {
      title: args.list
        ? `reminders: ${args.list}${includeCompleted ? " (all)" : ""}`
        : `reminders: all lists${includeCompleted ? " (all)" : ""}`,
      output: formatReminders(reminders),
      metadata: {
        mode,
        list: args.list ?? null,
        include_completed: includeCompleted,
        limit,
        count: reminders.length,
      },
    }
  },
}
