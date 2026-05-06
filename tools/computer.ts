// Tool: computer — general macOS screen control (screenshot, click, type, scroll, etc.)
//
// Uses `screencapture` (built-in) for screenshots and `cliclick` (brew) for input.
// Window listing uses Swift/CoreGraphics for reliable window IDs.
// Screenshots are returned as base64 PNG in metadata.image so the core can
// forward them to the LLM as vision content.

import { execSync } from "child_process"
import { readFileSync, unlinkSync, existsSync } from "fs"
import { tmpdir } from "os"
import { join } from "path"
import { z } from "zod"

const TMP_SCREENSHOT = join(tmpdir(), "quark-screenshot.png")

function run(cmd: string): string {
  return execSync(cmd, { timeout: 10_000, encoding: "utf-8" }).trim()
}

function screenSize(): { width: number; height: number } {
  const out = run(`osascript -e 'tell application "Finder" to get bounds of window of desktop'`)
  const parts = out.split(",").map((s) => parseInt(s.trim(), 10))
  return { width: parts[2], height: parts[3] }
}

function captureScreen(windowId?: number): { base64: string; size: { width: number; height: number } } {
  const cmd = windowId
    ? `screencapture -x -l ${windowId} ${TMP_SCREENSHOT}`
    : `screencapture -x -C ${TMP_SCREENSHOT}`
  run(cmd)
  const buf = readFileSync(TMP_SCREENSHOT)
  if (existsSync(TMP_SCREENSHOT)) unlinkSync(TMP_SCREENSHOT)
  const size = screenSize()
  return { base64: buf.toString("base64"), size }
}

interface WindowInfo {
  id: number
  app: string
  title: string
  x: number
  y: number
  width: number
  height: number
}

function listWindows(app?: string): WindowInfo[] {
  const script = `
import Cocoa
let windows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as! [[String: Any]]
for w in windows {
    let layer = w[kCGWindowLayer as String] as? Int ?? -1
    if layer != 0 { continue }
    let owner = w[kCGWindowOwnerName as String] as? String ?? "?"
    let name = w[kCGWindowName as String] as? String ?? ""
    let id = w[kCGWindowNumber as String] as? Int ?? 0
    let bounds = w[kCGWindowBounds as String] as? [String: Any] ?? [:]
    let x = Int(bounds["X"] as? CGFloat ?? 0)
    let y = Int(bounds["Y"] as? CGFloat ?? 0)
    let width = Int(bounds["Width"] as? CGFloat ?? 0)
    let height = Int(bounds["Height"] as? CGFloat ?? 0)
    if width < 50 || height < 50 { continue }
    print("\\(id)\\t\\(owner)\\t\\(name)\\t\\(x)\\t\\(y)\\t\\(width)\\t\\(height)")
}
`
  const out = run(`swift -e '${script.replace(/'/g, "'\\''")}'`)
  const windows: WindowInfo[] = out.split("\n").filter(Boolean).map((line) => {
    const [id, appName, title, x, y, width, height] = line.split("\t")
    return { id: parseInt(id), app: appName, title, x: parseInt(x), y: parseInt(y), width: parseInt(width), height: parseInt(height) }
  })
  if (app) {
    const lower = app.toLowerCase()
    return windows.filter((w) => w.app.toLowerCase().includes(lower))
  }
  return windows
}

function focusWindow(app: string) {
  run(`osascript -e 'tell application "${app}" to activate'`)
}

function click(x: number, y: number) { run(`cliclick c:${x},${y}`) }
function doubleClick(x: number, y: number) { run(`cliclick dc:${x},${y}`) }
function rightClick(x: number, y: number) { run(`cliclick rc:${x},${y}`) }
function moveMouse(x: number, y: number) { run(`cliclick m:${x},${y}`) }

function typeText(text: string) {
  run(`cliclick t:'${text.replace(/'/g, "'\\''")}'`)
}

function pressKey(key: string) { run(`cliclick kp:${key}`) }

function hotkey(modifiers: string[], key: string) {
  // e.g. hotkey(["cmd","shift"], "\\") → kd:cmd,shift kp:return ku:cmd,shift
  // For printable chars, use type instead of kp
  const mods = modifiers.join(",")
  const isSpecial = /^[a-z]+-?[a-z]*\d*$/.test(key) && key.length > 1
  const keyCmd = isSpecial ? `kp:${key}` : `t:${key}`
  run(`cliclick kd:${mods} ${keyCmd} ku:${mods}`)
}

function scroll(x: number, y: number, direction: "up" | "down", clicks: number) {
  run(`cliclick m:${x},${y}`)
  const amount = (direction === "up" ? 1 : -1) * clicks * 3
  run(`swift -e 'import Cocoa; let e = CGEvent(scrollWheelEvent2Source: nil, units: .line, wheelCount: 1, wheel1: Int32(${amount}), wheel2: 0, wheel3: 0)!; e.post(tap: .cghidEventTap)'`)
}

function drag(startX: number, startY: number, endX: number, endY: number) {
  run(`cliclick dd:${startX},${startY} du:${endX},${endY}`)
}

function cursorPosition(): { x: number; y: number } {
  const out = run("cliclick p:.")
  const m = out.match(/(\d+),(\d+)/)
  return m ? { x: parseInt(m[1]), y: parseInt(m[2]) } : { x: 0, y: 0 }
}

export default {
  id: "computer",
  description: `Control the macOS screen — take screenshots, click, type, scroll, drag, press keys, list/focus windows.
Actions:
  - screenshot: capture full screen or a specific window (by windowId)
  - list_windows: list visible windows with IDs, positions, sizes (filter by app name)
  - focus: bring an app to front
  - click / double_click / right_click: click at x,y
  - type: type text into frontmost app
  - key: press a single key (enter, tab, esc, arrow-up, etc.)
  - hotkey: press a key combo with modifiers (e.g. cmd+shift+\, ctrl+c)
  - scroll: scroll up/down at x,y
  - move: move cursor to x,y
  - drag: drag from (x,y) to (endX,endY)
  - cursor_position: get current cursor coordinates`,

  parameters: z.object({
    action: z.enum([
      "screenshot", "list_windows", "focus",
      "click", "double_click", "right_click",
      "type", "key", "hotkey", "scroll", "move", "drag", "cursor_position",
    ]).describe("The action to perform"),
    x: z.number().optional().describe("X coordinate"),
    y: z.number().optional().describe("Y coordinate"),
    text: z.string().optional().describe("Text to type (for 'type' action)"),
    key: z.string().optional().describe("Key to press (for 'key'/'hotkey' action): enter, tab, esc, arrow-up, or a character like \\"),
    modifiers: z.array(z.enum(["cmd", "ctrl", "alt", "shift", "fn"])).optional().describe("Modifier keys for 'hotkey' action"),
    direction: z.enum(["up", "down"]).optional().describe("Scroll direction"),
    clicks: z.number().optional().describe("Number of scroll clicks (default 3)"),
    endX: z.number().optional().describe("End X for drag"),
    endY: z.number().optional().describe("End Y for drag"),
    windowId: z.number().optional().describe("Window ID for targeted screenshot (from list_windows)"),
    app: z.string().optional().describe("App name filter (for list_windows) or app to focus (for focus)"),
  }),

  async execute(args: {
    action: string
    x?: number; y?: number
    text?: string; key?: string; modifiers?: string[]
    direction?: "up" | "down"; clicks?: number
    endX?: number; endY?: number
    windowId?: number; app?: string
  }) {
    const { action, x, y, text, key, modifiers, direction, clicks = 3, endX, endY, windowId, app } = args

    switch (action) {
      case "screenshot": {
        const { base64, size } = captureScreen(windowId)
        const label = windowId ? `window ${windowId}` : "full screen"
        return {
          title: `computer: screenshot (${label})`,
          output: `Screenshot captured: ${label} (${size.width}x${size.height})`,
          metadata: { action, image: base64, screenSize: size, windowId },
        }
      }

      case "list_windows": {
        const windows = listWindows(app)
        const lines = windows.map((w) =>
          `[${w.id}] ${w.app} — ${w.title || "(untitled)"} | pos:${w.x},${w.y} size:${w.width}x${w.height}`
        )
        return {
          title: "computer: list_windows",
          output: lines.length ? lines.join("\n") : "No visible windows found",
          metadata: { action, windows, app },
        }
      }

      case "focus": {
        if (!app) throw new Error("focus requires app name")
        focusWindow(app)
        return { title: `computer: focus ${app}`, output: `Focused: ${app}`, metadata: { action, app } }
      }

      case "click": {
        if (x == null || y == null) throw new Error("click requires x and y")
        click(x, y)
        return { title: `computer: click ${x},${y}`, output: `Clicked at (${x}, ${y})`, metadata: { action, x, y } }
      }

      case "double_click": {
        if (x == null || y == null) throw new Error("double_click requires x and y")
        doubleClick(x, y)
        return { title: `computer: double_click ${x},${y}`, output: `Double-clicked at (${x}, ${y})`, metadata: { action, x, y } }
      }

      case "right_click": {
        if (x == null || y == null) throw new Error("right_click requires x and y")
        rightClick(x, y)
        return { title: `computer: right_click ${x},${y}`, output: `Right-clicked at (${x}, ${y})`, metadata: { action, x, y } }
      }

      case "type": {
        if (!text) throw new Error("type requires text")
        typeText(text)
        return { title: "computer: type", output: `Typed: "${text}"`, metadata: { action, text } }
      }

      case "key": {
        if (!key) throw new Error("key requires key name")
        pressKey(key)
        return { title: `computer: key ${key}`, output: `Pressed key: ${key}`, metadata: { action, key } }
      }

      case "hotkey": {
        if (!key) throw new Error("hotkey requires key")
        if (!modifiers?.length) throw new Error("hotkey requires modifiers")
        hotkey(modifiers, key)
        const combo = [...modifiers, key].join("+")
        return { title: `computer: hotkey ${combo}`, output: `Pressed: ${combo}`, metadata: { action, modifiers, key } }
      }

      case "scroll": {
        if (x == null || y == null) throw new Error("scroll requires x and y")
        const dir = direction ?? "down"
        scroll(x, y, dir, clicks)
        return { title: `computer: scroll ${dir}`, output: `Scrolled ${dir} ${clicks}x at (${x}, ${y})`, metadata: { action, x, y, direction: dir, clicks } }
      }

      case "move": {
        if (x == null || y == null) throw new Error("move requires x and y")
        moveMouse(x, y)
        return { title: `computer: move ${x},${y}`, output: `Moved cursor to (${x}, ${y})`, metadata: { action, x, y } }
      }

      case "drag": {
        if (x == null || y == null || endX == null || endY == null)
          throw new Error("drag requires x, y, endX, endY")
        drag(x, y, endX, endY)
        return { title: "computer: drag", output: `Dragged from (${x},${y}) to (${endX},${endY})`, metadata: { action, x, y, endX, endY } }
      }

      case "cursor_position": {
        const pos = cursorPosition()
        return { title: "computer: cursor_position", output: `Cursor at (${pos.x}, ${pos.y})`, metadata: { action, ...pos } }
      }

      default:
        throw new Error(`Unknown action: ${action}`)
    }
  },
}
