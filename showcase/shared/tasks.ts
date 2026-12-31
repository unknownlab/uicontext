import { Schema } from "effect"
import { initialWork } from "./work.ts"

export const tasks = initialWork().rows
export function related(id: string) {
	const index = tasks.findIndex((task) => task.id === id)
	return { current: tasks[index], next: tasks[(index + 1) % tasks.length] }
}
const tabs = ["All", "Open", "Done"].map((value) => ({ value, label: value }))
export const orders = ["Title", "Status", "ID"].map((value) => ({ _tag: "Item" as const, label: value, value }))
export const teams = ["Design", "Documentation", "Engineering"].map((value) => ({ label: value, value }))
export const queue = <M>(tab: string, page: number, choose: (value: string) => M, jump: (page: number) => M) => {
	const value = tab || "All"
	const rows = tasks.filter((row) => value === "All" || (row.status === "Done") === (value === "Done"))
	const row = rows[page - 1]
	return {
		tabs: { items: tabs, label: "Release queue", value, onChange: choose },
		trail: [{ id: "All", label: "Queue" }, ...(value === "All" ? [] : [{ id: value, label: value }]), { id: "task", label: row?.id ?? "" }],
		page: { page, pageSize: 1, total: rows.length, onPage: jump },
		text: row ? `${row.title} · ${row.status}` : "No tasks",
	}
}
export function sorted(order: string) {
	const key = order === "Title" ? "title" : order === "Status" ? "status" : "id"
	return [...tasks].sort((a, b) => a[key].localeCompare(b[key])).map((row) => `${row.id} ${row.title} · ${row.status}`)
}
export const today = "2026-06-15"
export const Plan = Schema.Struct({
	date: Schema.NullOr(Schema.String), time: Schema.NullOr(Schema.String), range: Schema.Struct({ start: Schema.String, end: Schema.String }),
	minutes: Schema.Int, priority: Schema.String, next: Schema.Int, rows: Schema.Array(Schema.Struct({ id: Schema.String, name: Schema.String })),
})
export type Plan = typeof Plan.Type
export const plan = (): Plan => ({ date: today, time: "09:00", range: { start: today, end: "2026-06-19" }, minutes: 30, priority: "Normal", next: 2, rows: [{ id: "1", name: "" }] })
export function reviewers(p: Plan, id: string, name?: string, to?: number): Plan {
	if (!id) return { ...p, next: p.next + 1, rows: [...p.rows, { id: String(p.next), name: "" }] }
	if (name !== undefined) return { ...p, rows: p.rows.map((row) => row.id === id ? { id, name } : row) }
	const rows = p.rows.filter((row) => row.id !== id)
	const row = p.rows.find((row) => row.id === id)
	if (row && to !== undefined) rows.splice(to, 0, row)
	return { ...p, rows }
}
export function review(p: Plan) {
	const names = p.rows.map((row) => row.name.trim())
	if (names.includes("")) return "Enter every reviewer name"
	if (new Set(names.map((name) => name.toLowerCase())).size !== names.length) return "Use distinct names"
	if (p.minutes < 10 * names.length) return "Allow at least 10 minutes per reviewer"
	return `${p.priority} priority · ${names.join(" → ")} · ${p.minutes} min`
}
export const schedule = ({ date, range, time }: Plan) => !date || date < range.start || date > range.end ? "Choose a day inside the release window" : !time ? "Choose a time" : `Review: ${date} at ${time}`
export const priorities = ["Low", "Normal", "High"].map((value, i) => ({ value, label: value, glyph: { _tag: "Bars" as const, level: i + 1, label: value } }))
