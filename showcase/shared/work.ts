import { Schema } from "effect"
import type { DetailProps } from "../../src/Detail.core.ts"
import type { PropertyPickersProps } from "../../src/PropertyPickers.core.ts"
import type { RecordListProps } from "../../src/RecordList.core.ts"

const Row = Schema.Struct({ id: Schema.String, title: Schema.String, status: Schema.String })
type Row = typeof Row.Type
export const Work = Schema.Struct({
	rows: Schema.Array(Row), query: Schema.String, draft: Schema.NullOr(Row),
	error: Schema.String, failed: Schema.Boolean, selected: Schema.String,
	previous: Schema.NullOr(Schema.Struct({ rows: Schema.Array(Row), selected: Schema.String })), next: Schema.Int,
})
export type Work = typeof Work.Type
export const initialWork = (): Work => ({
	rows: [
		{ id: "A1", title: "Check contrast", status: "Open" },
		{ id: "B2", title: "Test keyboard", status: "Active" },
		{ id: "C3", title: "Review labels", status: "Done" },
	], selected: "A1", query: "", draft: null, error: "", failed: false, previous: null, next: 1,
})
export function attachment(row: Row) {
	const body = `${row.id}: ${row.title}\nStatus: ${row.status}`
	const uri = `data:text/plain;charset=utf-8,${encodeURIComponent(body)}`
	const size = (uri.split(",")[1] ?? "").replace(/%[0-9A-F]{2}/gu, "x").length
	return { body, props: { id: row.id, can: [], files: [{ id: row.id, type: "text/plain", name: `${row.id}.txt`, size, uri }] } }
}
const fields = [{ key: "status", label: "Status", kind: "select", options: ["Open", "Active", "Done"].map((value) => ({ value, label: value })) }] as const
const matches = (row: Row, query: string) => `${row.id} ${row.title} ${row.status}`.toLowerCase().includes(query.trim().toLowerCase())
export const record = (row: Row) => ({ id: row.id, title: row.title, values: { status: row.status } })
export const listProps = (work: Work): RecordListProps => ({
	label: "Work records", selectable: false, fields: [], columns: [], records: work.rows.filter((row) => matches(row, work.query))
		.map((row) => ({ ...record(row), title: `${row.title} · ${row.status}` })),
})
export const detailProps = (row: Row): DetailProps => ({ record: record(row), fields: [], titleEditable: true, look: "compact" })
export const pickerProps = (row: Row): PropertyPickersProps => ({ label: "Status", fields, values: record(row).values, look: "rows" })
export const inspectProps = (row: Row) => ({ item: record(row), fields })
export function openWork(work: Work, id: string): Work {
	const draft = work.rows.find((row) => row.id === id)
	return draft ? { ...work, draft, selected: id, error: "", failed: false } : work
}
export function newWork(work: Work): Work {
	return { ...work, draft: { id: `N${work.next}`, title: "New task", status: "Open" }, failed: false, error: "" }
}
const snapshot = ({ rows, selected }: Work) => ({ rows, selected })
export function deleteWork(work: Work): Work {
	if (!work.draft) return work
	const rows = work.rows.filter((row) => row.id !== work.draft?.id)
	if (rows.length === work.rows.length) return work
	return { ...work, previous: snapshot(work), rows, selected: rows.find((row) => matches(row, work.query))?.id ?? "", draft: null, failed: false, error: "" }
}
export function undoWork(work: Work): Work {
	return !work.draft && work.previous ? { ...work, ...work.previous, previous: null, query: "", failed: false, error: "" } : work
}
export function changeWork(work: Work, key: string, value: unknown): Work {
	if (!work.draft || (key !== "title" && key !== "status")) return work
	return { ...work, draft: { ...work.draft, [key]: typeof value === "string" ? value : "" }, error: "" }
}
export function saveWork(work: Work): Work {
	if (!work.draft) return work
	const row = { ...work.draft, title: work.draft.title.trim() }
	if (row.title.length < 3) return { ...work, error: "Use at least 3 characters" }
	if (!row.status) return { ...work, error: "Choose a status" }
	if (!work.failed) return { ...work, failed: true, error: "Local save failed" }
	const creating = !work.rows.some((item) => item.id === row.id)
	return { ...work, previous: snapshot(work), selected: row.id, next: work.next + Number(creating),
		rows: creating ? [...work.rows, row] : work.rows.map((item) => item.id === row.id ? row : item), draft: null, error: "",
		query: matches(row, work.query) ? work.query : "" }
}
