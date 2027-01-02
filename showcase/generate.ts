import { parse } from "@babel/parser"
import { readFileSync, writeFileSync } from "node:fs"
import { posix } from "node:path"
import { catalog } from "../scripts/catalog.ts"
import { multiHost, nativeOnly } from "../scripts/hosts.ts"

const roots = { native: "showcase/android/main.ts", desktop: "showcase/desktop/main.ts", tui: "showcase/tui.ts" }
type Host = keyof typeof roots
const hosts = Object.keys(roots) as Host[]
const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8")

// Follow the adapters, not the library's transitive imports: a component used internally
// by a template isn't a standalone demo. Type-only imports don't count either.
function adapters(root: string) {
	const files = new Set<string>()
	function visit(file: string) {
		if (files.has(file) || file === "showcase/shared/index.ts") return
		files.add(file)
		if (!file.startsWith("showcase/") && file !== "examples/terminal/App.ts") return
		const ast = parse(read(file), { sourceType: "module", plugins: ["typescript"] })
		for (const node of ast.program.body) {
			if (node.type !== "ImportDeclaration" || node.importKind === "type" || !node.source.value.startsWith(".")) continue
			if (node.specifiers.every((s) => s.type === "ImportSpecifier" && s.importKind === "type")) continue
			const path = posix.join(posix.dirname(file), node.source.value)
			// Launcher card decorations aren't demos. Follow the actual app adapters instead.
			if (file === "showcase/shared/desktop-launcher.ts" && path.startsWith("src/")) continue
			visit(path)
		}
	}
	visit(root)
	return files
}

// Only fixture-specific copy and composition belong here. Names, categories, host
// availability and the list of templates come from the catalog and renderers.
interface Fixture { label: string; uses?: string[]; title?: string; description?: string }
const fixtures: Record<string, Fixture> = {
	switch: { label: "Weekly digest" }, checkbox: { label: "Include archived" }, button: { label: "Add one" },
	"record-list": { title: "Work records", label: "Record List, Record Detail, Fields, Property Pickers", uses: ["record-detail", "property-pickers"], description: "Search, create, validate, retry, preview draft files, delete and undo." },
	rating: { label: "Review score" }, "radio-group": { label: "Delivery" }, "segmented-control": { label: "Period" },
	"command-menu": { label: "Find a demo", description: "Search the gallery and run a command to open a demo." },
	tabs: { label: "Release queue · Breadcrumbs, Pagination", uses: ["breadcrumbs", "pagination"], description: "Browse tasks by status and page. Return to the full queue using the trail." },
	menu: { label: "Sort tasks", description: "Change the order of the release queue." },
	autocomplete: { label: "Team · Text Field", uses: ["input"], description: "Type a team name or pick a suggestion." },
	slider: { label: "Review budget", description: "Set the time available for a review in minutes." },
	"repeating-fields": { label: "Review plan · Text Field, Select with Combobox, Slider, validation", uses: ["input", "combobox", "slider"], description: "Assign reviewers, reorder their names and validate a time budget." },
	"date-picker": { label: "Schedule · Date Range Picker, Time Picker", uses: ["date-range-picker", "time-picker"], description: "Choose a review date and time inside a release window." },
	dialog: { label: "Delete and undo", description: "Cancel or confirm deletion, then restore the task." },
	"context-menu": { label: "Task actions · Popover", uses: ["popover"], description: "Long press or secondary click a task to change its priority. Open the popover for details." },
	"data-grid": { label: "Select and sort tasks", uses: ["input"], description: "Filter by title, sort columns and select tasks for review." },
	tables: { label: "Linked records, sort, filter, select, create, delete", description: "Browse linked tables, edit fields and confirm deletion of selected records." },
	composer: { label: "Quick Reply", uses: ["tabs"], description: "Choose an issue, send a text question and read Scout’s local status report." },
	inbox: { label: "Issues · Conversation, Composer, Command Menu", uses: ["composer", "command-menu"], description: "Open an issue, ask Scout for an update and change its status with Ctrl+K." },
	"saas-dashboard": { label: "Accounts and billing", description: "Inspect accounts and failed payments, write notes and change notification settings." },
	"split-view": { label: "Related tasks", description: "Open a task, follow its related record and resize to switch between one and two panes." },
}
const parts = (id: string, host: Host) => id === "record-list" ? [...(host === "desktop" ? [] : ["fields"]), host === "native" ? "file-picker" : "record-files"] : []
const tags: Record<string, string> = { "issue-tracker": "Inbox, issues and projects", "team-chat": "Conversation, Composer and threads", "ai-chat": "Assistant and conversation history", shop: "Catalog, basket and checkout" }
export function generate() {
	const registry: { items: { name: string; title: string; description: string; files: { path: string }[] }[] } = JSON.parse(read("registry.json"))
	const items = new Map(registry.items.map((item) => [item.name, item]))
	if (items.size !== registry.items.length) throw Error("Duplicate registry name")
	const found = new Map<string, Host[]>()
	for (const host of hosts) {
		const imports = adapters(roots[host])
		const templates = new Set([...imports].flatMap((file) => {
			const [, slug, target] = /^src\/templates\/([^/]+)\/([^/]+)\/App\.ts$/u.exec(file) ?? []
			return slug && target === host ? [slug] : []
		}))
		const views = (id: string) => templates.has(id) ? [`src/templates/${id}/${host}/App.ts`] : multiHost[id]?.views[host] ?? (host === "native" ? nativeOnly[id]?.views : undefined)
		const pieces = Object.keys(multiHost).filter((id) => imports.has(views(id)?.[0] ?? ""))
		const children = new Set(pieces.flatMap((id) => [...(fixtures[id]?.uses ?? []), ...parts(id, host)]))
		for (const id of [...pieces, ...templates]) {
			if (id === "themes") continue
			if (children.has(id) && (!fixtures[id] || (host === "tui" && (id === "composer" || id === "command-menu")))) continue
			if (!templates.has(id) && !fixtures[id]) throw Error(`Unbound renderer: ${id}-${host}`)
			for (const slug of [id, ...fixtures[id]?.uses ?? [], ...parts(id, host)]) {
				const name = `${slug}-${host}`
				const files = items.get(name)?.files
				const paths = views(slug)
				if (!paths?.length || !paths.every((path) => files?.some((file) => file.path === path))) throw Error(`Missing view: ${name}`)
			}
			found.set(id, [...found.get(id) ?? [], host])
		}
	}
	const order = Object.keys(fixtures)
	for (const id of order) if (!found.has(id)) throw Error(`Lost fixture: ${id}`)
	const rank = (id: string) => fixtures[id] ? order.indexOf(id) : order.length
	const entries = [...found].sort(([a], [b]) => rank(a) - rank(b)).map(([id, hosts]) => {
		const category = Object.keys(catalog).find((key) => catalog[key]?.[id]) ?? "Templates"
		const base = items.get(id)
		if (!base) throw Error(id)
		const [title, description] = catalog[category]?.[id] ?? [base.title, items.get(`${id}-${hosts[0]}`)?.description ?? base.description]
		const fixture = fixtures[id]
		return { id, category, title: fixture?.title ?? title, description: fixture?.description ?? description, label: fixture?.label ?? tags[id] ?? title,
			hosts, uses: fixture?.uses ?? [], extra: hosts.map((host) => parts(id, host)) }
	})
	return `// Generated by bun showcase/generate.ts.\nexport const demos = [\n${entries.map((entry) => `\t${JSON.stringify(entry)},`).join("\n")}\n] as const\n`
}
if (import.meta.main) writeFileSync(new URL("shared/index.ts", import.meta.url), generate())
