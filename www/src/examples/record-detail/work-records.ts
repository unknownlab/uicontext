import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../../../src/Button.ts"
import { Detail } from "../../../../src/Detail.ts"
import { Dialog } from "../../../../src/Dialog.ts"
import { only } from "../../../../src/Emit.ts"
import { Input } from "../../../../src/FormControls.ts"
import { Item, Value } from "../../../../src/Property.ts"
import { PropertyPickers } from "../../../../src/PropertyPickers.ts"
import { DataGrid } from "../../../../src/DataGrid.ts"
import { View, viewOf } from "../../../../src/domain/Record.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	frame: { display: "grid", gap: space.md, inlineSize: "100%", minInlineSize: 0 },
	tools: { display: "flex", gap: space.sm, alignItems: "center", padding: space.md },
	list: { blockSize: 240, minInlineSize: 0 },
	error: { color: color.danger },
})
const fields = [{ key: "status", label: "Status", kind: "select", options: ["Open", "Active", "Done"].map((value) => ({ value, label: value })) }] as const
const matches = (row: Item, query: string) => `${row.id} ${row.title} ${row.values.status}`.toLowerCase().includes(query.trim().toLowerCase())
const initial = () => ({
	rows: [
		{ id: "A1", title: "Check contrast", values: { status: "Open" } },
		{ id: "B2", title: "Test keyboard", values: { status: "Active" } },
		{ id: "C3", title: "Review labels", values: { status: "Done" } },
	], query: "", draft: null, failed: false, error: "", view: viewOf({}, "table"),
})
const Message = UiSchema.TaggedEnum({
	Find: { query: Schema.String }, Open: { id: Schema.String }, Change: { key: Schema.String, value: Value },
	Back: {}, Save: {}, Reset: {}, Sort: { view: View },
})

export const WorkRecords = Html.component({
	name: "WorkRecords",
	model: Schema.Struct({ view: View, rows: Schema.Array(Item), query: Schema.String, draft: Schema.NullOr(Item), failed: Schema.Boolean, error: Schema.String }),
	message: Message,
}).make({
	init: initial,
	update: {
		Sort: ($, { view }) => $.evolve({ view }),
		Find: ($, { query }) => $.evolve({ query }),
		Open: ($, { id }) => $.evolve({ draft: $.model.rows.find((row) => row.id === id) ?? null, failed: false, error: "" }),
		Change: ($, { key, value }) => {
			const { draft } = $.model
			if (!draft) return $.model
			return $.evolve({ error: "", draft: key === "title" ? { ...draft, title: String(value ?? "") } : { ...draft, values: { ...draft.values, [key]: value } } })
		},
		Back: ($) => $.evolve({ draft: null }),
		Save: ($) => {
			const { draft, failed, query } = $.model
			if (!draft) return $.model
			const saved = { ...draft, title: draft.title.trim() }
			if (saved.title.length < 3) return $.evolve({ error: "Use at least 3 characters for the title." })
			if (!saved.values.status) return $.evolve({ error: "Choose a status." })
			// Simulate one refused write without changing the saved rows.
			if (!failed) return $.evolve({ failed: true, error: "Local save failed. Your draft is still here." })
			return $.evolve({ draft: null, query: matches(saved, query) ? query : "", rows: (rows) => rows.map((row) => row.id === saved.id ? saved : row) })
		},
		Reset: initial,
	},
	view: (h, { rows, query, draft, failed, error, view }) => h.div.attrs(sx(styles.frame)).children(
		h.div.attrs(sx(styles.tools)).children(
			Input(h, {}).attrs({ type: "search", "aria-label": "Find work records", placeholder: "Find a title or status" }).value(query).on("input", ({ value }) => Message.Find({ query: value })),
			Button(h, { emphasis: "outline" }).on("click", Message.Reset()).children("Reset"),
		),
		h.div.attrs(sx(styles.list)).children(DataGrid(h, {
			props: { label: "Work records", records: rows.filter((row) => matches(row, query)), fields: fields.map((field) => ({ ...field, readOnly: "Edit in the record" })), title: { label: "Title", width: 180 }, view, selectable: false, openable: true,
				empty: { title: "No matching records", hint: "Try a different title or reset the list." } },
			onEmit: only({ RequestedView: ({ view }) => Message.Sort({ view }), RequestedOpen: ({ item }) => Message.Open({ id: item }) }),
		})),
		Dialog(h, {
			open: draft !== null, title: "Edit work record", onOpenChange: () => Message.Back(),
			children: draft && h.div.attrs(sx(styles.frame)).children(
				Detail(h, { props: { record: draft, fields: [], look: "compact", titleEditable: true },
					onEmit: only({ RequestedEdit: ({ key, value }) => Message.Change({ key, value }) }) }),
				PropertyPickers(h, { props: { label: "Properties", fields, values: draft.values, look: "rows" },
					onEmit: { RequestedChange: ({ key, value }) => Message.Change({ key, value }) } }),
				!!error && h.p.attrs({ role: "alert", ...sx(styles.error) }).children(error),
			),
			footer: [Button(h, { emphasis: "outline" }).on("click", Message.Back()).children("Discard"),
				Button(h, {}).on("click", Message.Save()).children(failed ? "Retry" : "Save record")],
		}),
	),
})

export const example = {
	title: "Work records",
	description: "Find keyboard. Use the row’s open button or press Enter on its title, then edit it. Cancel a status change with Escape. Try a short title, then save a valid draft. The first save fails locally so you can retry.",
	order: 0,
	stage: "fill",
	uses: "data-grid property-pickers dialog input button fields domain",
}
