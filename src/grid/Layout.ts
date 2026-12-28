import type { DataGridModel, DataGridProps } from "../DataGrid.ts"
import { gridLayout, groupKey, type Entry, type GridLayout } from "../DataGrid.core.ts"
import { TITLE } from "../domain/RecordQuery.ts"
import { tableLead } from "../collection.stylex.ts"

export { groupKey, isGroupKey, rangeOf, rowKey, titlePropertyOf, type Entry, type Nesting, type Range } from "../DataGrid.core.ts"

/** the header row's id, for focus */
export const HEADER = ":header"
/** the lead column's width: wider on a touch screen, where its checkbox and tools are finger-sized */
export const leadOf = (props: { readonly openable?: boolean | undefined }) => (props.openable === true ? tableLead.openable : tableLead.width)

export type Column = GridLayout["columns"][number] & { readonly left: string | undefined }
export type Layout = Omit<GridLayout, "columns"> & { readonly columns: ReadonlyArray<Column>; readonly frozenEdge: string }

/** The title column's width: its own on a wide grid; on a phone, where it doesn't stay put, most of the grid. */
export const titleWidth = (width: number) => `min(${width}px, max(45cqi, min(60cqi, 560px - 40cqi)))`

// Only the browser computes sticky offsets. Opening records changes the leading control's width.
const layouts = new WeakMap<GridLayout, { readonly lead: string; readonly layout: Layout }>()
export const layoutOf = (props: DataGridProps, collapsed: ReadonlyArray<string>): Layout => {
	const grid = gridLayout(props, collapsed)
	const lead = leadOf(props)
	const cached = layouts.get(grid)
	if (cached?.lead === lead) return cached.layout
	let edge = 0
	const offset = () => `calc(${lead} + ${edge}px + ${titleWidth(grid.columns[0]?.width ?? 280)})`
	const columns = grid.columns.map((column, n) => {
		const left = n === 0 ? lead : n <= grid.frozen ? offset() : undefined
		if (n > 0 && n <= grid.frozen) edge += column.width
		return { ...column, left }
	})
	const layout = { ...grid, columns, frozenEdge: offset() }
	layouts.set(grid, { lead, layout })
	return layout
}

/** What focus calls an entry: a group by its key, a row by its record; with none, focus is on the header. */
export const idOf = (entry: Entry | undefined) => (entry === undefined ? HEADER : entry._tag === "Group" ? groupKey(entry.group.value) : entry.item.id)

export const effectiveFocus = (layout: Layout, focus: DataGridModel["focus"]): NonNullable<DataGridModel["focus"]> => {
	if (focus !== null && (focus.item === HEADER || layout.at.has(focus.item))) {
		return layout.cells.includes(focus.key) ? focus : { item: focus.item, key: TITLE }
	}
	return { item: idOf(layout.entries[0]), key: TITLE }
}
