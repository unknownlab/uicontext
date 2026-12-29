import { expect, it } from "vitest"
import { recordControls, recordState, recordStep, type RecordSource } from "../../src/RecordControls.ts"
import { gridItems } from "../../src/tui/DataGrid.ts"
import { listItems } from "../../src/tui/RecordList.ts"

const records = ["a", "b", "c"].map((id, i) => ({ id, title: id, values: { n: i, done: false } }))
const props = { label: "Jobs", records, fields: [{ key: "n", label: "Count", kind: "number" as const }, { key: "done", label: "Complete", kind: "checkbox" as const }] }
const source = { kind: "grid", props } as const
const cell = { item: "a", key: "n" }
const initial = recordState()
it("validates drafts and never overwrites a concurrent update or a newly locked cell", () => {
	const editing = recordStep(source, initial, { type: "edit", ...cell }, "g").state
	const bad = recordStep(source, editing, { type: "type", ...cell, text: "abc" }, "g").state
	expect(recordControls(source, bad).find((c) => c.input)?.input?.error).toBeTruthy()
	expect(recordStep(source, bad, { type: "commit", ...cell }, "g").event).toBeUndefined()
	const ready = recordStep(source, editing, { type: "type", ...cell, text: "42" }, "g").state
	const commit = (s: RecordSource) => recordStep(s, ready, { type: "commit", ...cell }, "g")
	expect(commit({ kind: "grid", props: { ...props, readOnly: "Closed" } }).event).toBeUndefined()
	expect(commit({ kind: "grid", props: { ...props, records: records.map((r) => ({ ...r, values: { n: 9 } })) } }).event).toBeUndefined()
	expect(commit(source).event).toMatchObject({ _tag: "RequestedEdit", request: "g:1", ...cell, value: 42, before: 0 })
})
it("rolls back a refused toggle, exposes its reason, and drops dismissed requests", () => {
	const toggle = { type: "edit", item: "b", key: "done" } as const
	const result = recordStep(source, initial, toggle, "grid")
	expect(result.event).toMatchObject({ value: true, before: false })
	expect(recordStep(source, result.state, toggle, "grid").event).toBeUndefined()
	const failed: RecordSource = { kind: "grid", props: { ...props, outcomes: [{ _tag: "Refused", request: "grid:1", reason: "Permission changed" }] } }
	expect(recordControls(failed, result.state).some((c) => c.label.includes("Permission changed"))).toBe(true)
	expect(recordStep(failed, result.state, { type: "dismiss", id: "grid:1" }, "grid").state.pending).toEqual([])
})
it("never includes folded or removed records in a selection action", () => {
	const grouped: RecordSource = { kind: "grid", props: { ...props, view: { groupBy: "done" }, actions: [{ id: "archive", label: "Archive" }] } }
	const all = recordStep(grouped, initial, { type: "all" }, "g").state
	const folded = recordStep(grouped, all, { type: "fold", id: "false" }, "g").state
	expect(recordStep(grouped, folded, { type: "action", id: "archive" }, "g").event).toBeUndefined()
	expect(recordStep(source, all, { type: "open", id: "gone" }, "g").event).toBeUndefined()
})
it("does not split a data row with a refused edit or a move command", () => {
	const editing = recordStep(source, initial, { type: "edit", ...cell }, "g").state
	const typed = recordStep(source, editing, { type: "type", ...cell, text: "42" }, "g").state
	const result = recordStep(source, typed, { type: "commit", ...cell }, "g")
	const refused = [{ _tag: "Refused" as const, request: "g:1", reason: "Offline" }]
	const grid = gridItems({ ...props, outcomes: refused }, result.state, (a) => a)
	const list = listItems({ ...props, reorderable: true }, initial, (a) => a)
	for (const items of [grid.items, list.items]) {
		const row = items.find((item) => item.id === "select:a")
		const field = items.find((item) => item.id === 'cell:["a","done"]')
		expect(field).toBeDefined()
		expect(row).toBeDefined()
		expect(field?.y).toBe(row?.y)
	}
	expect(grid.items.find((item) => item.id === "refused:g:1")?.activate?.()).toEqual({ type: "dismiss", id: "g:1" })
	expect(list.items.find((item) => item.id === "down:a")?.activate?.()).toEqual({ type: "reorder", id: "a", before: "c" })
})

it("keeps cells on one keyboard row and asks for each next page once", () => {
	const cells = gridItems(props, initial, (a) => a).items.filter((i) => i.id.startsWith('cell:["b"'))
	expect(cells.map((c) => c.x)).toEqual([1, 2, 3])
	expect(new Set(cells.map((c) => c.y)).size).toBe(1)
	const list = { kind: "list", props: { ...props, more: true } } as const
	const ask = listItems(list.props, initial, (a) => a).items.find((i) => i.id === "more")
	expect(ask?.activate?.()).toEqual({ type: "more" })
	const next = recordStep(list, initial, { type: "more" }, "l")
	expect(next.event?._tag).toBe("RequestedMore")
	expect(recordStep(list, next.state, { type: "more" }, "l").event).toBeUndefined()
})
