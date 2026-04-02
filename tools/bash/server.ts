// Bash ToolServer — execute shell commands
import { createToolServer } from "./runtime"
import { z } from "zod"
import { exec } from "child_process"
import { promisify } from "util"

const execAsync = promisify(exec)

createToolServer({
  id: "bash",
  description: "Execute shell commands. Use for running CLI tools, git, npm, etc.",
  parameters: z.object({
    command: z.string().describe("The shell command to execute"),
    cwd: z.string().optional().describe("Working directory for the command"),
    timeout: z.number().optional().default(30000).describe("Timeout in milliseconds"),
  }),
  execute: async (args, ctx) => {
    const { command, cwd, timeout } = args

    try {
      const { stdout, stderr } = await execAsync(command, {
        cwd: cwd || process.cwd(),
        timeout,
        maxBuffer: 10 * 1024 * 1024,
      })

      const output = [stdout, stderr].filter(Boolean).join("\n")

      return {
        title: `bash: ${command.slice(0, 50)}${command.length > 50 ? "..." : ""}`,
        output: output || "(no output)",
        metadata: { command, cwd: cwd || process.cwd(), exitCode: 0 },
      }
    } catch (err: any) {
      const output = [err.stdout, err.stderr, err.message].filter(Boolean).join("\n")
      return {
        title: `bash (failed): ${command.slice(0, 40)}`,
        output,
        metadata: { command, cwd: cwd || process.cwd(), exitCode: err.code || 1, signal: err.signal },
      }
    }
  },
})
