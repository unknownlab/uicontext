import { type Item, type Property, type ViewInput, viewOf, visibleFields } from "./domain/Record.ts"
import { filterItems, type Group, groupItems, kindWidth, sortItems, TITLE } from "./domain/RecordQuery.ts"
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
