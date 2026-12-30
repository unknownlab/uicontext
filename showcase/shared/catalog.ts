export const demos = [
	{ id: "switch", category: "Controls", title: "Switch", label: "Weekly digest" },
	{ id: "checkbox", category: "Controls", title: "Checkbox", label: "Include archived" },
	{ id: "button", category: "Actions", title: "Button", label: "Add one" },
] as const
export type Demo = typeof demos[number]
export type Host = "native" | "desktop" | "tui"

// A renderer supplies an explicit inventory, not the set of all registry items.
export function catalog(host: Host, entries: readonly string[]): Demo[] {
	const available = new Set<string>()
	for (const name of entries) {
		const demo = demos.find(({ id }) => `${id}-${host}` === name)
		if (!demo || available.has(demo.id)) throw new Error(`Invalid ${host} fixture: ${name}`)
		available.add(demo.id)
	}
	return demos.filter(({ id }) => available.has(id))
}

export const filter = (items: readonly Demo[], query: string) => items.filter(({ title, category, label }) =>
	`${category} ${title} ${label}`.toLowerCase().includes(query.trim().toLowerCase()))

export const activate = (demo: Demo, value: number) => demo.id === "button" ? value + 1 : Number(!value)
export const status = (demo: Demo, value: number) => demo.id === "button" ? `Count: ${value}` : value ? "Enabled" : "Disabled"
