import { Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Command, Component, UiSchema } from "effect/ui"
import { gridLayout, selectRow } from "../../../DataGrid.core.ts"
import { type Item, type Property, type SavedView, Sort, Value } from "../../../domain/Record.ts"
import { editorOf, fieldLocked, formatValue, inputText, invalidValue, parseInput, readValue, sameValue, TITLE } from "../../../domain/RecordQuery.ts"
import { themeSource } from "../../../theme/key.ts"
import { Reload } from "../../shared/Reload.ts"
import { linked, TableName } from "../domain/Base.ts"
import { ListFields } from "../queries/ListFields.ts"
import { ListRecords } from "../queries/ListRecords.ts"
import { ListViews } from "../queries/ListViews.ts"
import { BaseLive } from "../services/Base.ts"
import { CreateRecord, EditRecord, RemoveRecords } from "../writes.ts"

// A keyboard workspace over the same base as the browser and phone. Focus follows an id,
// never a row number: sorting and refetching must not retarget an edit or a deletion.
const Editor = Schema.Struct({ id: Schema.NullOr(Schema.String), key: Schema.String, before: Value, text: Schema.String })
const Model = Schema.Struct({
	table: TableName, search: Schema.String, sort: Sort, focus: Schema.NullOr(Schema.String),
	filter: Schema.NullOr(Schema.Struct({ key: Schema.String, value: Schema.String })),
	viewId: Schema.NullOr(Schema.String), selected: Schema.Array(Schema.String), anchor: Schema.NullOr(Schema.String),
	editor: Schema.NullOr(Editor), deleting: Schema.NullOr(Schema.Array(Schema.String)), busy: Schema.Boolean, error: Schema.NullOr(Schema.String),
})
export type WorkbenchModel = typeof Model.Type
export const WorkbenchMessage = UiSchema.TaggedEnum({
	PickedTable: { table: TableName }, Searched: { text: Schema.String }, Sorted: { sort: Sort },
	PickedView: { id: Schema.String }, Filtered: { key: Schema.String, value: Schema.String },
	ToggledRow: { id: Schema.String }, ToggledAll: {},
	NextView: {}, Selected: { extend: Schema.Boolean }, OpenedLink: { id: Schema.String },
	Focused: { id: Schema.String }, Moved: { by: Schema.Int }, PressedRetry: {},
	PressedNew: {}, Edited: { key: Schema.String }, Typed: { text: Schema.String }, Submitted: {}, Canceled: {},
	PressedDelete: {}, ConfirmedDelete: {}, Saved: { id: Schema.String }, Deleted: {}, Refused: { reason: Schema.String },
})
const Msg = WorkbenchMessage
export const editable = (field: Property, item?: Item) => item?.locked === undefined && item?.cells?.[field.key]?.locked === undefined && fieldLocked(field) === undefined && editorOf(field) !== "none" && field.kind !== "relation" && field.kind !== "multiSelect"
export const choiceText = (field: Property) => field.options?.map((o) => o.label).join(", ")
export const locked = (m: WorkbenchModel) => m.busy || m.editor !== null || m.deleting !== null

interface Results {
	readonly records: AsyncResult.AsyncResult<ReadonlyArray<Item>, unknown>
	readonly fields: AsyncResult.AsyncResult<ReadonlyArray<Property>, unknown>
	readonly views: AsyncResult.AsyncResult<ReadonlyArray<SavedView>, unknown>
}
export const workspace = (queries: Results, m: WorkbenchModel) => {
	const views = AsyncResult.getOrElse(queries.views, () => [])
	const saved = views.find((v) => v.id === m.viewId)
	const records = AsyncResult.getOrElse(queries.records, () => [])
	const filter = m.filter
	const grid = gridLayout({ records: filter ? records.filter((r) => readValue(r, filter.key) === filter.value) : records, fields: AsyncResult.getOrElse(queries.fields, () => []),
		view: { ...saved?.view, sort: [m.sort, ...(saved?.view.sort.slice(1).filter((s) => s.key !== m.sort.key) ?? [])] }, search: m.search })
	// View visibility applies to columns, not to the record inspector or its linked records.
	const fields = [...grid.columns.slice(0, 1).map((c) => c.property), ...AsyncResult.getOrElse(queries.fields, () => [])]
	const items = grid.visible
	const index = grid.row.get(m.focus ?? "") ?? 0
	// Never show a different record's name above an orphaned draft.
	const current = m.editor?.id != null ? grid.byId.get(m.editor.id) : items[index]
	const failed = AsyncResult.isFailure(queries.records) || AsyncResult.isFailure(queries.fields) || AsyncResult.isFailure(queries.views)
	const ready = AsyncResult.isSuccess(queries.records) && AsyncResult.isSuccess(queries.fields) && AsyncResult.isSuccess(queries.views)
	const field = fields.find((f) => f.key === m.editor?.key)
	const removing = m.deleting?.length === 1 ? grid.byId.get(m.deleting[0] ?? "")?.title : m.deleting ? `${m.deleting.length} records` : undefined
	const links = fields.flatMap((f) => f.kind === "relation" && current ? linked(readValue(current, f.key)).flatMap((id) => {
		const option = f.options?.find((o) => o.value === id)
		return option ? [{ id, label: option.label }] : []
	}) : [])
	return { grid, records, views, saved, links, fields, items, index, current, failed, ready, field, removing }
}

const initial = (table: TableName): WorkbenchModel => ({
	table, viewId: null, filter: null, selected: [], anchor: null, search: "", sort: { key: TITLE, direction: "asc" }, focus: null, editor: null, deleting: null, busy: false, error: null,
})
const definition = Component.define({
	name: "TablesWorkbench", model: Model, message: Msg, reads: { theme: themeSource },
	queries: {
		views: { query: ListViews, args: ({ model }) => ({ table: model.table }) },
		records: { query: ListRecords, args: ({ model }) => ({ table: model.table }) },
		fields: { query: ListFields, args: ({ model }) => ({ table: model.table }) },
	},
})
export const Workbench = definition.logic({
	init: () => initial("Companies"),
	update: {
		PressedRetry: ($) => $.run(Reload.make()),
		PickedTable: ($, { table }) => locked($.model) || table === $.model.table ? $.model : initial(table),
		PickedView: ($, { id }) => {
			const next = workspace($.queries, $.model).views.find((view) => view.id === id)
			if (locked($.model) || !next) return $.model
			return $.evolve({ viewId: id, sort: next.view.sort[0] ?? initial($.model.table).sort, focus: null, selected: [], anchor: null, filter: null, search: "" })
		},
		Filtered: ($, { key, value }) => {
			if (locked($.model)) return $.model
			const field = workspace($.queries, $.model).fields.find((f) => f.key === key)
			if (value && !field?.options?.some((o) => o.value === value)) return $.model
			return $.evolve({ filter: value ? { key, value } : null, selected: [], anchor: null, focus: null })
		},
		ToggledRow: ($, { id }) => {
			const { grid } = workspace($.queries, $.model)
			return locked($.model) || !grid.row.has(id) ? $.model : $.evolve({ ...selectRow(grid, $.model.selected, $.model.anchor, id, false), focus: id })
		},
		ToggledAll: ($) => {
			const { items } = workspace($.queries, $.model)
			return locked($.model) ? $.model : $.evolve({ selected: items.every((r) => $.model.selected.includes(r.id)) ? [] : items.map((r) => r.id), anchor: null })
		},
		NextView: ($) => {
			if (locked($.model)) return $.model
			const { views, current } = workspace($.queries, $.model)
			if (!views.length) return $.model
			const next = views[(views.findIndex((v) => v.id === $.model.viewId) + 1) % views.length]
			return !next ? $.model : $.evolve({ viewId: next.id, sort: next.view.sort[0] ?? initial($.model.table).sort, focus: current?.id ?? null, selected: [], anchor: null })
		},
		OpenedLink: ($, { id }) => {
			if (locked($.model) || !workspace($.queries, $.model).links.some((l) => l.id === id)) return $.model
			return { ...initial($.model.table === "Companies" ? "Contacts" : "Companies"), focus: id }
		},
		Selected: ($, { extend }) => {
			const { current, grid } = workspace($.queries, $.model)
			return locked($.model) || !current ? $.model : $.evolve(selectRow(grid, $.model.selected, $.model.anchor, current.id, extend))
		},
		Searched: ($, { text }) => locked($.model) ? $.model : $.evolve({ search: text, focus: null, selected: [], anchor: null }),
		Sorted: ($, { sort }) => locked($.model) ? $.model : $.evolve({ sort, focus: workspace($.queries, $.model).current?.id ?? null }),
		Focused: ($, { id }) => locked($.model) ? $.model : $.evolve({ focus: id }),
		Moved: ($, { by }) => {
			if (locked($.model)) return $.model
			const { items, index } = workspace($.queries, $.model)
			return $.evolve({ focus: items[Math.max(0, Math.min(items.length - 1, index + by))]?.id ?? null })
		},
		PressedNew: ($) => locked($.model) ? $.model : $.evolve({ editor: { key: TITLE, id: null, before: null, text: "" } }),
		Edited: ($, { key }) => {
			if (locked($.model)) return $.model
			const { current, fields } = workspace($.queries, $.model)
			const field = fields.find((f) => f.key === key)
			if (!current || !field || !editable(field, current)) return $.model
			const before = readValue(current, key)
			const text = typeof before === "boolean" ? String(before) : field.options && before !== null ? formatValue(field, before) : inputText(before)
			return $.evolve({ focus: current.id, editor: { key, id: current.id, before, text } })
		},
		Typed: ($, { text }) => !$.model.editor || $.model.busy ? $.model : $.evolve({ editor: { ...$.model.editor, text }, error: null }),
		Canceled: ($) => $.model.busy ? $.model : $.evolve({ editor: null, deleting: null, error: null }),
		Submitted: ($) => {
			const { table, busy, editor } = $.model
			if (!editor || busy) return $.model
			const { key, id, text, before } = editor
			const { field, current, ready } = workspace($.queries, $.model)
			if (!ready) return $.evolve({ error: "Reload records before saving." })
			if (id !== null && !current) return $.evolve({ error: "This record no longer exists." })
			if (id !== null && current && !sameValue(before, readValue(current, key))) return $.evolve({ error: "This value changed. Cancel and reopen to review it." })
			if (!field || !editable(field, id === null ? undefined : current)) return $.evolve({ error: "This field is no longer editable." })
			const clean = text.trim()
			if (key === TITLE && !clean) return $.evolve({ error: "Enter a name." })
			const value = key === TITLE ? clean : field.kind === "checkbox" && /^(true|false)$/iu.test(clean) ? clean.toLowerCase() === "true" : field.options?.find((o) => o.label.toLowerCase() === clean.toLowerCase())?.value ?? parseInput(field, text)
			const error = invalidValue(field, value)
			if (error) return $.evolve({ error })
			const sending = $.evolve({ busy: true, error: null })
			const saved = (record: Item) => Msg.Saved({ id: record.id })
			if (id === null) return sending.run(CreateRecord.make({ table, title: clean, values: {} }).pipe(Command.map(saved), Command.afterRefetch("3 seconds")))
			if (sameValue(value, before)) return $.evolve({ editor: null, error: null })
			return sending.run(EditRecord.make({ table, id, key, value, before }).pipe(Command.match({
				onSuccess: saved, onFailure: (e) => Msg.Refused({ reason: e._tag === "RecordRefused" ? e.reason : "This record no longer exists." }),
			}), Command.afterRefetch("3 seconds")))
		},
		Saved: ($, { id }) => $.model.editor?.id === null ? { ...initial($.model.table), focus: id } :
			$.evolve({ focus: id, editor: null, busy: false, filter: $.model.editor?.key === $.model.filter?.key ? null : $.model.filter, search: $.model.editor?.key === TITLE ? "" : $.model.search }),
		Refused: ($, { reason }) => $.evolve({ busy: false, error: reason }),
		PressedDelete: ($) => {
			const { current, grid, ready } = workspace($.queries, $.model)
			if (locked($.model) || !ready || !current) return $.model
			const ids = $.model.selected.length ? $.model.selected.filter((id) => grid.row.has(id)) : [current.id]
			return ids.length ? $.evolve({ deleting: ids }) : $.model
		},
		ConfirmedDelete: ($) => {
			const { deleting, busy, table } = $.model
			if (!deleting || busy) return $.model
			const { items, index, grid, ready } = workspace($.queries, $.model)
			if (!ready || !deleting.every((id) => grid.row.has(id) && grid.byId.get(id)?.locked === undefined)) return $.evolve({ deleting: null, selected: [], anchor: null })
			const removed = new Set(deleting)
			const next = items.slice(index).find((r) => !removed.has(r.id)) ?? items.slice(0, index).findLast((r) => !removed.has(r.id))
			return $.evolve({ busy: true, focus: next?.id ?? null }).run(RemoveRecords.make({ table, ids: deleting }).pipe(
				Command.map(() => Msg.Deleted()), Command.afterRefetch("3 seconds")))
		},
		Deleted: ($) => $.evolve({ deleting: null, busy: false, selected: [], anchor: null }),
	},
})

export const workbenchServices = Layer.mergeAll(ListRecords.layer, ListFields.layer, ListViews.layer, CreateRecord.layer, EditRecord.layer, RemoveRecords.layer)
	.pipe(Layer.provideMerge(BaseLive))
