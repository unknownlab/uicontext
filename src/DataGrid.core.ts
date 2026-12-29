import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Outcome } from "./domain/Outcome.ts"
import { FieldShortcut, Item, Property, RecordViewEvents, ViewInput, viewOf, visibleFields } from "./domain/Record.ts"
import { fieldLocked, ItemAction, filterItems, type Group, groupItems, kindWidth, sortItems, TITLE } from "./domain/RecordQuery.ts"
import { nestRecords } from "./domain/RecordTree.ts"

export type Entry =
	| { readonly _tag: "Group"; readonly group: Group; readonly collapsed: boolean }
	| { readonly _tag: "Row"; readonly item: Item }

export interface Nesting {
	readonly depth: number
	readonly children: number
	readonly folded: boolean
}

export const rowKey = (id: string) => `r:${id}`
export const groupKey = (value: string) => `g:${value}`
export const isGroupKey = (key: string) => key.startsWith("g:")

export interface GridSource {
	readonly records: ReadonlyArray<Item>
	readonly fields: ReadonlyArray<Property>
	readonly view?: ViewInput | undefined
	readonly locale?: string | undefined
	readonly search?: string | undefined
	readonly title?: { readonly label?: string | undefined; readonly width?: number | undefined } | undefined
}

export const titlePropertyOf = (props: GridSource): Property => ({ key: TITLE, label: props.title?.label ?? "Name", kind: "text", empty: "Untitled" })

const project = (props: GridSource, collapsed: ReadonlyArray<string>) => {
	const view = viewOf(props.view, "table")
	const widths = view.widths ?? {}
	const shown = visibleFields(props.fields, view)
	const columns = [
		{ key: TITLE, property: titlePropertyOf(props), width: widths[TITLE] ?? props.title?.width ?? 280 },
		...shown.map((property) => ({ key: property.key, property, width: widths[property.key] ?? kindWidth[property.kind] })),
	]
	const needle = props.search?.trim().toLowerCase()
	const matches = filterItems(props.records, view.filter, props.fields)
	const sorted = sortItems(needle ? matches.filter((r) => r.title.toLowerCase().includes(needle)) : matches, props.fields, view.sort, props.locale)
	const grouped = props.fields.find((p) => p.key === view.groupBy)
	const entries: Array<Entry> = []
	const order: Array<Item> = []
	const numbers = new Map<string, number>()
	const parent = props.fields.find((p) => p.key === view.subItems)
	const folded = collapsed.flatMap((key) => key.startsWith("r:") ? [key.slice(2)] : [])
	const nested = parent === undefined ? undefined : new Map<string, Nesting>()
	const rowsOf = (items: ReadonlyArray<Item>, closed: boolean) => {
		const open = parent === undefined ? undefined : new Set(nestRecords(items, parent.key, folded).map((row) => row.item.id))
		const rows = parent === undefined ? items.map((item) => ({ item, depth: 0, children: 0 })) : nestRecords(items, parent.key)
		rows.forEach((row, n) => {
			order.push(row.item)
			numbers.set(row.item.id, n + 1)
			nested?.set(row.item.id, { depth: row.depth, children: row.children, folded: folded.includes(row.item.id) })
			if (!closed && (open === undefined || open.has(row.item.id))) entries.push({ _tag: "Row", item: row.item })
		})
	}
	if (grouped === undefined) rowsOf(sorted, false)
	else for (const group of groupItems(sorted, grouped, { locale: props.locale })) {
		const closed = collapsed.includes(group.value)
		entries.push({ _tag: "Group", group, collapsed: closed })
		rowsOf(group.items, closed)
	}
	const visible = entries.flatMap((e) => e._tag === "Row" ? [e.item] : [])
	return {
		view, entries, visible, grouped, order, numbers, columns, nested,
		at: new Map(entries.map((e, n) => [e._tag === "Group" ? groupKey(e.group.value) : e.item.id, n])),
		keys: entries.map((e) => e._tag === "Group" ? groupKey(e.group.value) : rowKey(e.item.id)),
		byId: new Map(props.records.map((i) => [i.id, i])),
		index: new Map(order.map((i, n) => [i.id, n])),
		cells: columns.map((c) => c.key),
		row: new Map(visible.map((item, n) => [item.id, n])),
		frozen: Math.max(0, Math.min(shown.length, Math.floor(view.frozen ?? 0))),
	} as const
}

type Projection = ReturnType<typeof project>
export type GridLayout = {
	readonly [K in keyof Projection]: Projection[K] extends Map<infer Key, infer V> ? ReadonlyMap<Key, V> : Readonly<Projection[K]>
}
const layouts = new WeakMap<ReadonlyArray<Item>, { readonly key: string; readonly fields: ReadonlyArray<Property>; readonly layout: GridLayout }>()

/** Immutable query snapshots share their projection across focus, draft and viewport changes. */
export const gridLayout = (props: GridSource, collapsed: ReadonlyArray<string> = []): GridLayout => {
	const key = JSON.stringify([props.view, props.title, props.locale, props.search, collapsed])
	const cached = layouts.get(props.records)
	if (cached?.key === key && cached.fields === props.fields) return cached.layout
	const layout = project(props, collapsed)
	layouts.set(props.records, { key, fields: props.fields, layout })
	return layout
}

export interface Cell { readonly item: string; readonly key: string }
export interface Range { readonly rows: ReadonlyArray<Item>; readonly keys: ReadonlyArray<string>; readonly single: boolean }

/** Cell ranges never include a folded row, a group heading or a hidden field. */
export const rangeOf = (model: { readonly focus: Cell | null; readonly range: Cell | null }, layout: Pick<GridLayout, "row" | "cells" | "visible">): Range | null => {
	const focus = model.focus
	if (focus === null) return null
	const at = layout.row.get(focus.item)
	const col = layout.cells.indexOf(focus.key)
	if (at === undefined || col < 0) return null
	const anchor = model.range
	const from = anchor === null ? undefined : layout.row.get(anchor.item)
	const fromCol = anchor === null ? -1 : layout.cells.indexOf(anchor.key)
	if (from === undefined || fromCol < 0) return { rows: layout.visible.slice(at, at + 1), keys: [focus.key], single: true }
	const rows = layout.visible.slice(Math.min(at, from), Math.max(at, from) + 1)
	const keys = layout.cells.slice(Math.min(col, fromCol), Math.max(col, fromCol) + 1)
	return { rows, keys, single: rows.length === 1 && keys.length === 1 }
}

/** A missing anchor after a refetch must not select everything from the first row. */
export const selectRow = (layout: GridLayout, selected: ReadonlyArray<string>, anchor: string | null, id: string, extend: boolean) => {
	const a = anchor === null ? undefined : layout.index.get(anchor)
	const b = layout.index.get(id)
	if (b === undefined) return { selected, anchor }
	if (extend && a !== undefined) {
		const span = layout.order.slice(Math.min(a, b), Math.max(a, b) + 1).map((item) => item.id)
		return { selected: [...new Set([...selected, ...span])], anchor }
	}
	return { selected: selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id], anchor: id }
}
export const DataGridProps = /* @__PURE__ */ Schema.Struct({
	/** the table's accessible name: "Tasks" */
	label: Schema.String,
	/** this table's id for agents, unique on the page; `table:<label>` by default */
	agentId: Schema.optional(Schema.String),
	/** the records to show, in the order the app gives them */
	records: Schema.Array(Item),
	/** every field, in its own order; the view hides and orders them */
	fields: Schema.Array(Property),
	/** how the records show: sort, groupBy, hidden, order, widths and filter */
	view: Schema.optional(ViewInput),
	/** the first, frozen column: the record's title. `editable` makes it a text cell */
	title: Schema.optional(
		Schema.Struct({
			label: Schema.String,
			width: Schema.optional(Schema.Number),
			editable: Schema.optional(Schema.Boolean),
		}),
	),
	/** single keys that open a field's picker on the focused or selected rows: `{ key: "s", field: "stage" }` */
	shortcuts: Schema.optional(Schema.Array(FieldShortcut)),
	/** a checkbox per row and the action bar; true by default */
	selectable: Schema.optional(Schema.Boolean),
	/** actions offered on each record, such as archive or delete */
	actions: Schema.optional(Schema.Array(ItemAction)),
	/**
	 * an "add row" button with this label, emitting `RequestedCreate`; absent hides it (a synced table).
	 * Keys typed on it before the row arrives are held for the row
	 */
	create: Schema.optional(Schema.String),
	/**
	 * a record the app just added: its first cell takes focus as its row appears, ready to edit, its
	 * editor open with the keys typed on New row meanwhile
	 */
	focusRecord: Schema.optional(Schema.String),
	/** each row gets an open button, and Enter on a read-only title opens it */
	openable: Schema.optional(Schema.Boolean),
	/**
	 * how Space shows a row: "card", a quick look over the grid's top end that follows focus and the
	 * pointer and leaves the grid its keys (the default), or "sheet", a side sheet with the whole record
	 */
	peek: Schema.optional(Schema.Literals(["card", "sheet"])),
	/** column edges can be dragged, or moved with Alt+Arrow keys on a header; each asks for a new view */
	resizable: Schema.optional(Schema.Boolean),
	/** a "+" header after the last column, emitting `RequestedAddColumn`: its label, "Add a field" */
	addColumn: Schema.optional(Schema.String),
	/** a menu on each header ("Edit field", "Delete field"), emitting `RequestedColumnAction` */
	columnActions: Schema.optional(Schema.Array(ItemAction)),
	/** a "Hide field" entry in each field's column menu, asking for a view with the field hidden */
	hideable: Schema.optional(Schema.Boolean),
	/** a "Freeze up to here" entry in each field's column menu, asking for a view with `frozen` set */
	freezable: Schema.optional(Schema.Boolean),
	/** field headers can be dragged to a new place, or moved with Alt+Shift+Arrow keys; each asks for a new view */
	movable: Schema.optional(Schema.Boolean),
	/** why nothing here can be edited: "You can view this table, not edit it" */
	readOnly: Schema.optional(Schema.String),
	/**
	 * said as a toast when Escape drops words typed in a cell: "Dropped what you typed. Mod+Z brings it
	 * back." Mod+Z on that cell, before anything else is edited or focus moves, opens its editor with
	 * them again. Left out, Escape drops them silently, as a spreadsheet does
	 */
	droppedNotice: Schema.optional(Schema.String),
	/** show placeholder rows while the records load */
	loading: Schema.optional(Schema.Boolean),
	/** what the grid says when there are no records: a title and a hint */
	empty: Schema.optional(Schema.Struct({ title: Schema.String, hint: Schema.optional(Schema.String) })),
	/** how each requested change settled: pending, accepted, or refused with a reason */
	outcomes: Schema.optional(Schema.Array(Outcome)),
	/** a sentence about the last bulk action or a table-level refusal */
	notice: Schema.optional(Schema.NullOr(Schema.String)),
	/** how tall rows are: `compact` (32px, the default) or `comfortable` (40px) */
	density: Schema.optional(Schema.Literals(["compact", "comfortable"])),
	/** a row's height in pixels, for a height neither density gives; wins over `density` */
	rowHeight: Schema.optional(Schema.Number),
	/**
	 * a row under the records where each column adds up: a count, a sum, the earliest date. The
	 * person picks one per column; the pick comes back as `RequestedView`, in the view's `calculations`
	 */
	calculate: Schema.optional(Schema.Boolean),
	/** the locale numbers and dates are formatted in; the browser's by default */
	locale: Schema.optional(Schema.String),
})
export type DataGridProps = typeof DataGridProps.Type
export const DataGridEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	...RecordViewEvents,
	/** a cell's button: "Run agent", "Retry", a button field's press */
	RequestedCellAction: { item: Schema.String, key: Schema.String, action: Schema.String },
	/** the "+" header was pressed: open a field editor to add a field */
	RequestedAddColumn: {},
	/** one of `columnActions` on a column (title for the first) */
	RequestedColumnAction: { key: Schema.String, action: Schema.String },
})
export type DataGridEvents = typeof DataGridEvents.Type
const propertyOf = (props: DataGridProps, key: string): Property | undefined =>
	key === TITLE ? titlePropertyOf(props) : props.fields.find((p) => p.key === key)

/** Why a cell can't be edited, or undefined when it can. */
export const lockedReason = (props: DataGridProps, item: Item, key: string): string | undefined => {
	if (props.readOnly !== undefined) return props.readOnly
	if (key === TITLE) return props.title?.editable === true ? item.locked : "The title is edited on the record's page."
	const property = propertyOf(props, key)
	if (property === undefined) return `There's no field ${key}.`
	return item.locked ?? fieldLocked(property) ?? item.cells?.[key]?.locked
}
