import { Schema } from "effect"
import { Sort } from "../../src/domain/Record.ts"
import { recordState, recordStep, type RecordIntent } from "../../src/RecordControls.ts"
import type { DataGridProps } from "../../src/DataGrid.core.ts"
import { initialWork, record } from "./work.ts"

export const Grid = Schema.Struct({ selected: Schema.Array(Schema.String), anchor: Schema.NullOr(Schema.String), sort: Schema.Array(Sort), query: Schema.String })
type Grid = typeof Grid.Type
export const grid = (): Grid => ({ selected: [], anchor: null, sort: [], query: "" })
const records = initialWork().rows.map(record)
export function dataGrid<M>(g: Grid, change: (grid: Grid) => M) {
	const props: DataGridProps = { label: "Release tasks", fields: [{ key: "status", label: "Status", kind: "text" }], readOnly: "Edit in Work records",
		records: records.filter((row) => row.title.toLowerCase().includes(g.query.trim().toLowerCase())), view: { sort: g.sort } }
	const state = { ...recordState(), selected: g.selected, anchor: g.anchor }
	const send = (intent: RecordIntent) => {
		const next = recordStep({ kind: "grid", props }, state, intent, "release")
		return change({ ...g, selected: next.state.selected, anchor: next.state.anchor, sort: next.event?._tag === "RequestedView" ? next.event.view.sort : g.sort })
	}
	return { props, state, send, summary: `Selected: ${g.selected.join(", ") || "None"}` }
}
