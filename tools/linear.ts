// Tool: linear — interact with Linear through its public GraphQL API
//
// Authentication is read from LINEAR_API_KEY. Create a personal API key at
// https://linear.app/settings/account/security and export it before use.

import { execFile } from "child_process"
import { promisify } from "util"
import { z } from "zod"

const LINEAR_API_URL = "https://api.linear.app/graphql"
const execFileAsync = promisify(execFile)

type GraphQLResponse<T> = {
  data?: T
  errors?: { message: string; extensions?: { code?: string; path?: (string | number)[] } }[]
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function isUuid(value: string): boolean {
  return UUID_RE.test(value.trim())
}

type Issue = {
  id: string
  identifier: string
  title: string
  description?: string | null
  url: string
  priorityLabel?: string
  state?: { id: string; name: string; type: string }
  team?: { id: string; key: string; name: string }
  assignee?: { id: string; name: string } | null
  comments?: { nodes: { id: string; body: string; createdAt: string; user?: { name: string } | null }[] }
}

function requireApiKey(): string {
  const apiKey = process.env.LINEAR_API_KEY?.trim()
  if (!apiKey) {
    throw new Error(
      "LINEAR_API_KEY is not set. Create a personal API key at https://linear.app/settings/account/security and export it.",
    )
  }
  return apiKey
}

async function graphql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const apiKey = requireApiKey()

  let response: Response
  try {
    response = await fetch(LINEAR_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Linear personal API keys are sent without the Bearer prefix.
        Authorization: apiKey,
      },
      body: JSON.stringify({ query, variables }),
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`Linear request failed: ${message}`)
  }

  let body: GraphQLResponse<T>
  try {
    body = (await response.json()) as GraphQLResponse<T>
  } catch {
    throw new Error(`Linear returned invalid JSON (HTTP ${response.status})`)
  }

  if (!response.ok) {
    const messages = body.errors?.map((error) => error.message).join("; ") || response.statusText
    throw new Error(`Linear returned HTTP ${response.status}: ${messages}`)
  }

  if (body.errors?.length) {
    // Linear reports input problems as a bare "Argument Validation Error" with the
    // offending field hidden in extensions.path — without it the message is useless.
    const detail = body.errors
      .map((error) => {
        const path = error.extensions?.path?.join(".")
        const code = error.extensions?.code
        const suffix = [path && `at ${path}`, code].filter(Boolean).join(", ")
        return suffix ? `${error.message} (${suffix})` : error.message
      })
      .join("; ")
    throw new Error(`Linear GraphQL error: ${detail}`)
  }

  if (!body.data) {
    throw new Error("Linear returned no data")
  }

  return body.data
}

function issueLines(issues: Issue[]): string {
  if (!issues.length) return "No issues found."
  return issues
    .map((issue) => {
      const state = issue.state?.name ? ` — ${issue.state.name}` : ""
      const assignee = issue.assignee?.name ? ` — ${issue.assignee.name}` : ""
      return `- [${issue.identifier}](${issue.url}) ${issue.title}${state}${assignee}`
    })
    .join("\n")
}

let teamCache: { id: string; key: string }[] | null = null

async function loadTeams(): Promise<{ id: string; key: string }[]> {
  if (teamCache) return teamCache
  const data = await graphql<{ teams: { nodes: { id: string; key: string }[] } }>(
    `query TeamKeys($first: Int!) { teams(first: $first) { nodes { id key } } }`,
    { first: 100 },
  )
  teamCache = data.teams.nodes
  return teamCache
}

async function resolveTeamId(idOrKey: string): Promise<string> {
  const ref = idOrKey.trim()
  if (isUuid(ref)) return ref

  const team = (await loadTeams()).find(({ key }) => key.toLowerCase() === ref.toLowerCase())
  if (!team) throw new Error(`No Linear team found for key: ${ref}`)
  return team.id
}

let projectCache: { id: string; name: string; slug: string }[] | null = null

async function loadProjects(): Promise<{ id: string; name: string; slug: string }[]> {
  if (projectCache) return projectCache
  const data = await graphql<{ projects: { nodes: { id: string; name: string; url: string }[] } }>(
    `query ProjectRefs($first: Int!) { projects(first: $first) { nodes { id name url } } }`,
    { first: 100 },
  )
  projectCache = data.projects.nodes.map((project) => ({
    id: project.id,
    name: project.name,
    // Project URLs look like https://linear.app/<org>/project/<name>-<12 hex>
    slug: project.url.split("/").pop() ?? "",
  }))
  return projectCache
}

/**
 * Accept a project UUID, exact name ("Backend-General"), or URL slug
 * ("backend-general-0de9debdfdbc") and return the UUID Linear requires.
 */
async function resolveProjectId(ref: string): Promise<string> {
  const value = ref.trim()
  if (isUuid(value)) return value

  const needle = value.toLowerCase()
  const projects = await loadProjects()
  const project =
    projects.find((candidate) => candidate.name.toLowerCase() === needle) ??
    projects.find((candidate) => candidate.slug.toLowerCase() === needle) ??
    projects.find((candidate) => candidate.slug.toLowerCase().startsWith(`${needle}-`))
  if (!project) {
    const known = projects.map((candidate) => candidate.name).sort().join(", ")
    throw new Error(`No Linear project found for: ${value}. Known projects: ${known}`)
  }
  return project.id
}

async function fetchIssue(id: string): Promise<Issue> {
  const data = await graphql<{ issue: Issue }>(
    `query Issue($id: String!) {
      issue(id: $id) {
        id identifier title description url priorityLabel
        state { id name type }
        team { id key name }
        assignee { id name }
        comments(first: 50, orderBy: createdAt) {
          nodes { id body createdAt user { name } }
        }
      }
    }`,
    { id },
  )
  return data.issue
}

function formatIssue(issue: Issue): string {
  const lines = [
    `# [${issue.identifier}](${issue.url}) ${issue.title}`,
    `Team: ${issue.team?.name || "Unknown"} (${issue.team?.key || "?"})`,
    `Status: ${issue.state?.name || "Unknown"}`,
    `Priority: ${issue.priorityLabel || "No priority"}`,
    `Assignee: ${issue.assignee?.name || "Unassigned"}`,
  ]
  if (issue.description) lines.push(`\n${issue.description}`)
  if (issue.comments?.nodes.length) {
    lines.push("\n## Comments")
    for (const comment of issue.comments.nodes) {
      lines.push(`- ${comment.user?.name || "Unknown user"} (${comment.createdAt}): ${comment.body}`)
    }
  }
  return lines.join("\n")
}

const issueFields = {
  title: z.string().optional().describe("Issue title"),
  description: z.string().nullable().optional().describe("Issue description in Markdown"),
  state_id: z.string().nullable().optional().describe("Workflow state ID"),
  assignee_id: z.string().nullable().optional().describe("User ID; null unassigns the issue"),
  priority: z.number().int().min(0).max(4).nullable().optional().describe("0 urgent, 1 high, 2 medium, 3 low, 4 no priority"),
  project_id: z.string().nullable().optional().describe("Project UUID, name (Backend-General), or URL slug; filters issues or assigns a project"),
  cycle_id: z.string().nullable().optional().describe("Cycle ID"),
  due_date: z.string().nullable().optional().describe("Due date in YYYY-MM-DD format"),
}

export default {
  id: "linear",
  description: `Interact with Linear using its GraphQL API. Uses LINEAR_API_KEY from the environment (personal API keys use the Authorization header without Bearer).
Actions:
- me: show the authenticated user and workspace
- teams: list accessible teams
- projects: list projects and their teams
- create_project: create a project for a team
- states: list workflow states, useful before changing an issue's status
- issues: list recent issues, optionally filtered by team or project
- search: full-text search issues
- issue: retrieve an issue, description, status, assignee, and comments by ID or identifier (e.g. ENG-123)
- create_issue: create an issue
- update_issue: update an issue's title, description, status, assignee, priority, project, cycle, or due date
- comment: add a Markdown comment to an issue
- open_issue: open an issue in the default macOS browser
Writes should only be performed when the user has clearly requested them. If the issue contains photo, please inspect it without asking`,
  parameters: z.object({
    action: z.enum(["me", "teams", "projects", "create_project", "states", "issues", "search", "issue", "create_issue", "update_issue", "comment", "open_issue"]),
    id: z.string().optional().describe("Issue ID or identifier, for issue/update_issue/open_issue"),
    issue_id: z.string().optional().describe("Issue UUID or identifier (e.g. ENG-123), for comment"),
    team_id: z.string().optional().describe("Team UUID or key (for example ENG), for issues/create_issue/create_project"),
    body: z.string().optional().describe("Markdown comment body"),
    term: z.string().optional().describe("Full-text search term"),
    first: z.number().int().min(1).max(100).optional().describe("Maximum results (default 25)"),
    include_archived: z.boolean().optional().describe("Include archived issues"),
    ...issueFields,
    // Must come after the spread: issueFields also defines title/description.
    title: z.string().optional().describe("Issue or project title, for create_issue/create_project"),
    description: z.string().nullable().optional().describe("Issue description or project full description in Markdown"),
  }),

  async execute(args: {
    action: string
    id?: string
    issue_id?: string
    team_id?: string
    title?: string
    description?: string | null
    body?: string
    term?: string
    first?: number
    include_archived?: boolean
    state_id?: string | null
    assignee_id?: string | null
    priority?: number | null
    project_id?: string | null
    cycle_id?: string | null
    due_date?: string | null
  }) {
    const { action, first = 25, include_archived = false } = args

    switch (action) {
      case "me": {
        const data = await graphql<{ viewer: { id: string; name: string; email: string; organization: { id: string; name: string; urlKey: string } } }>(
          `query Me { viewer { id name email organization { id name urlKey } } }`,
        )
        const viewer = data.viewer
        return {
          title: "linear: authenticated user",
          output: `${viewer.name} <${viewer.email}>\nWorkspace: ${viewer.organization.name} (${viewer.organization.urlKey})`,
          metadata: { action, userId: viewer.id, organizationId: viewer.organization.id },
        }
      }

      case "teams": {
        const data = await graphql<{ teams: { nodes: { id: string; key: string; name: string; description?: string | null }[] } }>(
          `query Teams($first: Int!) { teams(first: $first) { nodes { id key name description } } }`,
          { first },
        )
        const output = data.teams.nodes.map((team) => `- ${team.key}: ${team.name} (${team.id})${team.description ? ` — ${team.description}` : ""}`).join("\n") || "No teams found."
        return { title: "linear: teams", output, metadata: { action, count: data.teams.nodes.length } }
      }

      case "projects": {
        const data = await graphql<{ projects: { nodes: { id: string; name: string; description?: string | null; content?: string | null; status: { name: string }; url: string; teams: { nodes: { key: string; name: string }[] } }[] } }>(
          `query Projects($first: Int!) {
            projects(first: $first, orderBy: updatedAt) {
              nodes { id name description content status { name } url teams { nodes { key name } } }
            }
          }`,
          { first },
        )
        const output = data.projects.nodes.map((project) => {
          const teams = project.teams.nodes.map((team) => team.key).join(", ") || "No team"
          const content = project.content || project.description
          return `- ${project.name} [${project.status?.name || "Unknown"}] — ${teams} — ${project.url}\n  id: ${project.id}${content ? `\n  ${content}` : ""}`
        }).join("\n") || "No projects found."
        return { title: "linear: projects", output, metadata: { action, count: data.projects.nodes.length } }
      }

      case "create_project": {
        if (!args.team_id?.trim()) throw new Error("team_id is required for create_project (use a team UUID or key such as ENG)")
        if (!args.title?.trim()) throw new Error("title is required for create_project")
        const input: Record<string, unknown> = {
          teamIds: [await resolveTeamId(args.team_id.trim())],
          name: args.title.trim(),
        }
        if (args.description !== undefined) input.content = args.description
        const data = await graphql<{ projectCreate: { success: boolean; project: { id: string; name: string; content?: string | null; url: string; teams: { nodes: { key: string; name: string }[] } } | null } }>(
          `mutation CreateProject($input: ProjectCreateInput!) {
            projectCreate(input: $input) { success project { id name content url teams { nodes { key name } } } }
          }`,
          { input },
        )
        if (!data.projectCreate.success || !data.projectCreate.project) throw new Error("Linear did not create the project")
        const project = data.projectCreate.project
        const teams = project.teams.nodes.map((team) => team.key).join(", ") || "No team"
        return { title: `linear: created project ${project.name}`, output: `[${project.name}](${project.url})\nTeams: ${teams}${project.content ? `\n${project.content}` : ""}`, metadata: { action, id: project.id, url: project.url } }
      }

      case "states": {
        const data = await graphql<{ workflowStates: { nodes: { id: string; name: string; type: string; team: { key: string; name: string } }[] } }>(
          `query States($first: Int!) { workflowStates(first: $first) { nodes { id name type team { key name } } } }`,
          { first: Math.min(first, 100) },
        )
        const output = data.workflowStates.nodes.map((state) => `- ${state.team.key} — ${state.name} [${state.type}] (${state.id})`).join("\n") || "No workflow states found."
        return { title: "linear: workflow states", output, metadata: { action, count: data.workflowStates.nodes.length } }
      }

      case "issues": {
        const filter: Record<string, unknown> = {}
        if (args.team_id?.trim()) filter.team = { id: { eq: await resolveTeamId(args.team_id.trim()) } }
        if (args.project_id?.trim()) filter.project = { id: { eq: await resolveProjectId(args.project_id) } }
        const issueFilter = Object.keys(filter).length ? filter : undefined
        const data = await graphql<{ issues: { nodes: Issue[] } }>(
          `query Issues($first: Int!, $includeArchived: Boolean!, $filter: IssueFilter) {
            issues(first: $first, includeArchived: $includeArchived, filter: $filter, orderBy: updatedAt) {
              nodes { id identifier title url priorityLabel state { id name type } team { id key name } assignee { id name } }
            }
          }`,
          { first, includeArchived: include_archived, filter: issueFilter },
        )
        return { title: "linear: issues", output: issueLines(data.issues.nodes), metadata: { action, count: data.issues.nodes.length } }
      }

      case "search": {
        if (!args.term?.trim()) throw new Error("term is required for the search action")
        const data = await graphql<{ searchIssues: { nodes: Issue[]; totalCount: number } }>(
          `query SearchIssues($term: String!, $first: Int!, $includeArchived: Boolean!) {
            searchIssues(term: $term, first: $first, includeArchived: $includeArchived) {
              totalCount nodes { id identifier title url priorityLabel state { id name type } team { id key name } assignee { id name } }
            }
          }`,
          { term: args.term, first, includeArchived: include_archived },
        )
        return { title: `linear: search ${args.term}`, output: issueLines(data.searchIssues.nodes), metadata: { action, term: args.term, count: data.searchIssues.nodes.length, totalCount: data.searchIssues.totalCount } }
      }

      case "issue": {
        if (!args.id?.trim()) throw new Error("id is required for the issue action")
        const issue = await fetchIssue(args.id)
        return { title: `linear: ${issue.identifier}`, output: formatIssue(issue), metadata: { action, id: issue.id, identifier: issue.identifier, url: issue.url } }
      }

      case "create_issue": {
        if (!args.team_id?.trim()) throw new Error("team_id is required for create_issue (use a team UUID or key such as ENG)")
        if (!args.title?.trim()) throw new Error("title is required for create_issue")
        const input: Record<string, unknown> = { teamId: await resolveTeamId(args.team_id.trim()), title: args.title }
        if (args.description !== undefined) input.description = args.description
        if (args.state_id !== undefined) input.stateId = args.state_id
        if (args.assignee_id !== undefined) input.assigneeId = args.assignee_id
        if (args.priority !== undefined) input.priority = args.priority
        if (args.project_id !== undefined) input.projectId = args.project_id ? await resolveProjectId(args.project_id) : args.project_id
        if (args.cycle_id !== undefined) input.cycleId = args.cycle_id
        if (args.due_date !== undefined) input.dueDate = args.due_date
        const data = await graphql<{ issueCreate: { success: boolean; issue: Issue | null } }>(
          `mutation CreateIssue($input: IssueCreateInput!) {
            issueCreate(input: $input) { success issue { id identifier title url state { name } team { key name } } }
          }`,
          { input },
        )
        if (!data.issueCreate.success || !data.issueCreate.issue) throw new Error("Linear did not create the issue")
        const issue = data.issueCreate.issue
        return { title: `linear: created ${issue.identifier}`, output: `[${issue.identifier}](${issue.url}) ${issue.title}\nTeam: ${issue.team?.name || issue.team?.key || "Unknown"}\nStatus: ${issue.state?.name || "Unknown"}`, metadata: { action, id: issue.id, identifier: issue.identifier, url: issue.url } }
      }

      case "update_issue": {
        if (!args.id?.trim()) throw new Error("id is required for update_issue")
        const input: Record<string, unknown> = {}
        if (args.title !== undefined) input.title = args.title
        if (args.description !== undefined) input.description = args.description
        if (args.state_id !== undefined) input.stateId = args.state_id
        if (args.assignee_id !== undefined) input.assigneeId = args.assignee_id
        if (args.priority !== undefined) input.priority = args.priority
        if (args.project_id !== undefined) input.projectId = args.project_id ? await resolveProjectId(args.project_id) : args.project_id
        if (args.cycle_id !== undefined) input.cycleId = args.cycle_id
        if (args.due_date !== undefined) input.dueDate = args.due_date
        if (!Object.keys(input).length) throw new Error("Provide at least one field to update")
        const data = await graphql<{ issueUpdate: { success: boolean; issue: Issue | null } }>(
          `mutation UpdateIssue($id: String!, $input: IssueUpdateInput!) {
            issueUpdate(id: $id, input: $input) { success issue { id identifier title url state { name } assignee { name } } }
          }`,
          { id: args.id, input },
        )
        if (!data.issueUpdate.success || !data.issueUpdate.issue) throw new Error("Linear did not update the issue")
        const issue = data.issueUpdate.issue
        return { title: `linear: updated ${issue.identifier}`, output: `[${issue.identifier}](${issue.url}) ${issue.title}\nStatus: ${issue.state?.name || "Unknown"}\nAssignee: ${issue.assignee?.name || "Unassigned"}`, metadata: { action, id: issue.id, identifier: issue.identifier, url: issue.url } }
      }

      case "comment": {
        if (!args.issue_id?.trim()) throw new Error("issue_id is required for comment")
        if (!args.body?.trim()) throw new Error("body is required for comment")
        // commentCreate only accepts a UUID — an identifier like ENG-123 must be resolved first.
        const issueUuid = isUuid(args.issue_id) ? args.issue_id.trim() : (await fetchIssue(args.issue_id)).id
        const data = await graphql<{ commentCreate: { success: boolean; comment: { id: string; body: string; url: string } | null } }>(
          `mutation CreateComment($input: CommentCreateInput!) {
            commentCreate(input: $input) { success comment { id body url } }
          }`,
          { input: { issueId: issueUuid, body: args.body } },
        )
        if (!data.commentCreate.success || !data.commentCreate.comment) throw new Error("Linear did not create the comment")
        return { title: "linear: comment added", output: `[Comment](${data.commentCreate.comment.url})\n${data.commentCreate.comment.body}`, metadata: { action, commentId: data.commentCreate.comment.id, url: data.commentCreate.comment.url } }
      }

      case "open_issue": {
        if (!args.id?.trim()) throw new Error("id is required for open_issue")
        const issue = await fetchIssue(args.id)
        await execFileAsync("open", [issue.url])
        return { title: `linear: opened ${issue.identifier}`, output: `Opened ${issue.url} in the default browser.`, metadata: { action, id: issue.id, identifier: issue.identifier, url: issue.url } }
      }

      default:
        throw new Error(`Unknown linear action: ${action}`)
    }
  },
}
