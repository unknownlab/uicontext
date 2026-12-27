import { Layer, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Command, Component, UiSchema } from "effect/ui"
import { type Item, type Property, Sort, Value } from "../../../domain/Record.ts"
import { editorOf, fieldLocked, formatValue, inputText, invalidValue, parseInput, readValue, sameValue, sortItems, TITLE } from "../../../domain/RecordQuery.ts"
import { themeSource } from "../../../theme/key.ts"
import { Reload } from "../../shared/Reload.ts"
import { TableName } from "../domain/Base.ts"
import { ListFields } from "../queries/ListFields.ts"
import { ListRecords } from "../queries/ListRecords.ts"
import { BaseLive } from "../services/Base.ts"
import { CreateRecord, EditRecord, RemoveRecords } from "../writes.ts"

// A keyboard workspace over the same base as the browser and phone. Focus follows an id,
// never a row number: sorting and refetching must not retarget an edit or a deletion.
const Editor = Schema.Struct({ id: Schema.NullOr(Schema.String), key: Schema.String, before: Value, text: Schema.String })
const Model = Schema.Struct({
	table: TableName, search: Schema.String, sort: Sort, focus: Schema.NullOr(Schema.String),
	editor: Schema.NullOr(Editor), deleting: Schema.NullOr(Schema.String), busy: Schema.Boolean, error: Schema.NullOr(Schema.String),
})
export type WorkbenchModel = typeof Model.Type
export const WorkbenchMessage = UiSchema.TaggedEnum({
	PickedTable: { table: TableName }, Searched: { text: Schema.String }, Sorted: { sort: Sort },
	Focused: { id: Schema.String }, Moved: { by: Schema.Int }, PressedRetry: {},
	PressedNew: {}, Edited: { key: Schema.String }, Typed: { text: Schema.String }, Submitted: {}, Canceled: {},
	PressedDelete: {}, ConfirmedDelete: {}, Saved: { id: Schema.String }, Deleted: {}, Refused: { reason: Schema.String },
})
const Msg = WorkbenchMessage
const title: Property = { key: TITLE, label: "Name", kind: "text" }
export const editable = (field: Property) => fieldLocked(field) === undefined && (editorOf(field) === "input" || field.kind === "select" || field.kind === "person")
export const choiceText = (field: Property) => field.options?.map((o) => o.label).join(", ")
export const locked = (m: WorkbenchModel) => m.busy || m.editor !== null || m.deleting !== null

interface Results {
	readonly records: AsyncResult.AsyncResult<ReadonlyArray<Item>, unknown>
	readonly fields: AsyncResult.AsyncResult<ReadonlyArray<Property>, unknown>
}
export const workspace = (queries: Results, m: WorkbenchModel) => {
	const fields = [title, ...AsyncResult.getOrElse(queries.fields, () => [])]
	const all = AsyncResult.getOrElse(queries.records, () => [])
	const needle = m.search.trim().toLowerCase()
	const items = sortItems(needle ? all.filter((r) => r.title.toLowerCase().includes(needle)) : all, fields, m.sort, undefined)
	const index = Math.max(0, items.findIndex((r) => r.id === m.focus))
	const current = items[index]
	const failed = AsyncResult.isFailure(queries.records) || AsyncResult.isFailure(queries.fields)
	const ready = AsyncResult.isSuccess(queries.records) && AsyncResult.isSuccess(queries.fields)
	const field = fields.find((f) => f.key === m.editor?.key)
	const removing = all.find((r) => r.id === m.deleting)
	return { fields, items, index, current, failed, ready, field, removing }
}

const initial = (table: TableName): WorkbenchModel => ({
	table, search: "", sort: { key: TITLE, direction: "asc" }, focus: null, editor: null, deleting: null, busy: false, error: null,
})
const definition = Component.define({
	name: "TablesWorkbench", model: Model, message: Msg, reads: { theme: themeSource },
	queries: {
		records: { query: ListRecords, args: ({ model }) => ({ table: model.table }) },
		fields: { query: ListFields, args: ({ model }) => ({ table: model.table }) },
	},
})
export const Workbench = definition.logic({
	init: () => initial("Companies"),
	update: {
		PressedRetry: ($) => $.run(Reload.make()),
		PickedTable: ($, { table }) => locked($.model) || table === $.model.table ? $.model : initial(table),
		Searched: ($, { text }) => locked($.model) ? $.model : $.evolve({ search: text, focus: null }),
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
			if (!current || !field || !editable(field)) return $.model
			const before = readValue(current, key)
			const text = field.options && before !== null ? formatValue(field, before) : inputText(before)
			return $.evolve({ focus: current.id, editor: { key, id: current.id, before, text } })
		},
		Typed: ($, { text }) => !$.model.editor || $.model.busy ? $.model : $.evolve({ editor: { ...$.model.editor, text }, error: null }),
		Canceled: ($) => $.model.busy ? $.model : $.evolve({ editor: null, deleting: null, error: null }),
		Submitted: ($) => {
			const { table, busy, editor } = $.model
			if (!editor || busy) return $.model
			const { key, id, text, before } = editor
			const { field } = workspace($.queries, $.model)
			if (!field || !editable(field)) return $.evolve({ error: "This field is no longer editable." })
			const clean = text.trim()
			if (key === TITLE && !clean) return $.evolve({ error: "Enter a name." })
			const value = key === TITLE ? clean : field.options?.find((o) => o.label.toLowerCase() === clean.toLowerCase())?.value ?? parseInput(field, text)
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
		Saved: ($, { id }) => $.evolve({ focus: id, editor: null, busy: false, search: $.model.editor?.key === TITLE ? "" : $.model.search }),
		Refused: ($, { reason }) => $.evolve({ busy: false, error: reason }),
		PressedDelete: ($) => locked($.model) ? $.model : $.evolve({ deleting: workspace($.queries, $.model).current?.id ?? null }),
		ConfirmedDelete: ($) => {
			const { deleting, busy, table } = $.model
			if (!deleting || busy) return $.model
			const { items, index, removing } = workspace($.queries, $.model)
			if (!removing) return $.evolve({ deleting: null })
			const next = items[index + 1] ?? items[index - 1]
			return $.evolve({ busy: true, focus: next?.id ?? null }).run(RemoveRecords.make({ table, ids: [deleting] }).pipe(
				Command.map(() => Msg.Deleted()), Command.afterRefetch("3 seconds")))
		},
		Deleted: ($) => $.evolve({ deleting: null, busy: false }),
	},
})

export const workbenchServices = Layer.mergeAll(ListRecords.layer, ListFields.layer, CreateRecord.layer, EditRecord.layer, RemoveRecords.layer)
	.pipe(Layer.provideMerge(BaseLive))
