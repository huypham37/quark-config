// Tool: pm — project management via specs/epics.json and specs/tech_stack.json

import { z } from "zod"
import { readFileSync, writeFileSync } from "fs"
import { resolve } from "path"

interface UserStory {
  id: string
  title: string
  story: string
  acceptance_criteria: string[]
}

interface Epic {
  id: string
  title: string
  description: string
  status: string
  priority: string
  owner: string
  business_goal: string
  acceptance_criteria: string[]
  user_stories?: UserStory[]
}

function epicsPath() { return resolve(process.cwd(), "specs/epics.json") }
function techStackPath() { return resolve(process.cwd(), "specs/tech_stack.json") }

function loadEpics(): Epic[] {
  return JSON.parse(readFileSync(epicsPath(), "utf-8")) as Epic[]
}

function saveEpics(epics: Epic[]) {
  writeFileSync(epicsPath(), JSON.stringify(epics, null, 2))
}

export default {
  id: "pm",
  description:
    "Project management tool. `list-epics`: all epics (id, title, status). `get-epic`: full detail + stories for one epic. `add-epic`: append a new epic. `add-story`: append a story to an epic. `get-tech-stack`: read tech stack.",
  parameters: z.object({
    action: z.enum(["list-epics", "get-epic", "add-epic", "add-story", "get-tech-stack"]),
    id: z.string().optional().describe("Epic ID (get-epic, add-epic) or Story ID (add-story)"),
    epic_id: z.string().optional().describe("Parent epic ID for add-story, e.g. EPIC-04"),
    title: z.string().optional(),
    description: z.string().optional(),
    status: z.enum(["Planned", "In Progress", "Done"]).optional(),
    priority: z.enum(["High", "Medium", "Low"]).optional(),
    owner: z.string().optional(),
    business_goal: z.string().optional(),
    acceptance_criteria: z.array(z.string()).optional(),
    story: z.string().optional().describe("User story text for add-story"),
  }),
  execute(args: {
    action: "list-epics" | "get-epic" | "add-epic" | "add-story" | "get-tech-stack"
    id?: string
    epic_id?: string
    title?: string
    description?: string
    status?: "Planned" | "In Progress" | "Done"
    priority?: "High" | "Medium" | "Low"
    owner?: string
    business_goal?: string
    acceptance_criteria?: string[]
    story?: string
  }) {
    if (args.action === "list-epics") {
      const list = loadEpics().map(({ id, title, status }) => ({ id, title, status }))
      return { title: "Epics", output: JSON.stringify(list, null, 2) }
    }

    if (args.action === "get-epic") {
      const epic = loadEpics().find(e => e.id === args.id)
      if (!epic) throw new Error(`Epic ${args.id} not found`)
      return { title: `Epic ${epic.id}`, output: JSON.stringify(epic, null, 2) }
    }

    if (args.action === "add-epic") {
      if (!args.id || !args.title || !args.description || !args.status || !args.priority || !args.owner || !args.business_goal || !args.acceptance_criteria)
        throw new Error("add-epic requires: id, title, description, status, priority, owner, business_goal, acceptance_criteria")
      const epics = loadEpics()
      if (epics.find(e => e.id === args.id)) throw new Error(`Epic ${args.id} already exists`)
      epics.push({ id: args.id, title: args.title, description: args.description, status: args.status, priority: args.priority, owner: args.owner, business_goal: args.business_goal, acceptance_criteria: args.acceptance_criteria })
      saveEpics(epics)
      return { title: `Added ${args.id}`, output: `Epic ${args.id} added.` }
    }

    if (args.action === "add-story") {
      if (!args.epic_id || !args.id || !args.title || !args.story || !args.acceptance_criteria)
        throw new Error("add-story requires: epic_id, id, title, story, acceptance_criteria")
      const epics = loadEpics()
      const epic = epics.find(e => e.id === args.epic_id)
      if (!epic) throw new Error(`Epic ${args.epic_id} not found`)
      epic.user_stories ??= []
      if (epic.user_stories.find(s => s.id === args.id)) throw new Error(`Story ${args.id} already exists`)
      epic.user_stories.push({ id: args.id, title: args.title, story: args.story, acceptance_criteria: args.acceptance_criteria })
      saveEpics(epics)
      return { title: `Added ${args.id}`, output: `Story ${args.id} added to ${args.epic_id}.` }
    }

    if (args.action === "get-tech-stack") {
      const stack = readFileSync(techStackPath(), "utf-8")
      return { title: "Tech Stack", output: stack }
    }

    throw new Error(`Unknown action: ${args.action}`)
  },
}
