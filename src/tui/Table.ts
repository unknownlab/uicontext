import type { OpenTui } from "@effect/ui-opentui"
import { tone } from "./tone.ts"

export interface TableOptions<Row, M = never> {
	readonly rows: ReadonlyArray<Row>
	readonly rowKey: (row: Row) => string
	readonly caption?: string | undefined
	readonly columns: ReadonlyArray<{
		readonly key: string
		readonly heading: string
		readonly cell: (row: Row) => string
		readonly width: number
		readonly numeric?: boolean | undefined
		readonly optional?: boolean | undefined
	}>
	readonly empty: string
	readonly narrow?: boolean | undefined
	readonly offset?: number | undefined
	readonly visible: number
	readonly active?: string | undefined
	readonly onSelect?: ((row: Row) => M) | undefined
}

/** Leave truncation and the width of wide glyphs to OpenTUI. Only build cells in the viewport. */
export const Table = <M, Row>(h: OpenTui.H<M>, options: TableOptions<Row, M>) => {
	const columns = options.columns.filter((col, i) => !i || !options.narrow || !col.optional)
	const size = Math.max(1, options.visible)
	const start = Math.max(0, Math.min(options.offset ?? 0, options.rows.length - size))
	const line = (row: { readonly value: Row } | null) => {
		const active = row && options.active === options.rowKey(row.value)
		const box = h.box.style({ height: 1, flexDirection: "row", gap: 1, ...(active ? { backgroundColor: tone.accent } : {}) }).children(
			...columns.map((col) => h.box.key(col.key).style({ width: col.width, flexShrink: 0, alignItems: col.numeric ? "flex-end" : "flex-start" }).children(
				h.text.style({ fg: active ? tone.selectedFg : row ? tone.fg : tone.accent, wrapMode: "none", truncate: true, maxWidth: col.width }).children(row ? col.cell(row.value) : col.heading),
			)),
		)
		return row && options.onSelect ? box.on("mousedown", ({ button }) => button === 0 ? options.onSelect?.(row.value) : undefined) : box
	}
	return h.box.style({ flexDirection: "column", overflow: "hidden" }).children(
		options.caption !== undefined && h.text.style({ fg: tone.muted }).children(options.caption), line(null),
		options.rows.length === 0 && h.text.style({ fg: tone.muted }).children(options.empty),
		...options.rows.slice(start, start + size).map((value) => line({ value }).key(options.rowKey(value))),
	)
}
