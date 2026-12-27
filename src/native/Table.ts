import type * as Native from "@effect/ui-native/Native"
import { VirtualList } from "@effect/ui-native/kit/VirtualList"
import { themeOf } from "./Theme.ts"

export interface Column<Row, M, R = never> {
	readonly key: string
	readonly heading: string
	readonly cell: (row: Row) => string | number | Native.NoTextInput<M, R>
	/** The heading and every cell share this width, including their insets. */
	readonly width?: number | undefined
	readonly headingView?: Native.NoTextInput<M, R>
	readonly numeric?: boolean | undefined
	readonly rowHeader?: boolean | undefined
	readonly nowrap?: boolean | undefined
	readonly optional?: boolean | undefined
}

export interface TableOptions<M, Row, R = never> {
	readonly caption?: string | undefined
	readonly label?: string | undefined
	readonly rows: ReadonlyArray<Row>
	readonly rowKey: (row: Row) => string
	readonly columns: readonly [Column<Row, M, R>, ...ReadonlyArray<Column<Row, M, R>>]
	readonly empty: string
	readonly density?: "comfortable" | "compact" | undefined
	/** Set on narrow panes to keep just the essential columns. */
	readonly narrow?: boolean | undefined
	readonly hover?: boolean | undefined
	readonly hovered?: string | null | undefined
	readonly onHover?: ((key: string | null) => M) | undefined
}

/** A horizontal viewport moves the headings with the cells. Long tables get a vertical list
 * below the headings; give the table a bounded height, as for a record list. */
export const Table = <M, Row, R = never>(h: Native.H<M>, options: TableOptions<M, Row, R>) => {
	const t = themeOf(h)
	const compact = options.density === "compact"
	const columns = options.columns.filter((col, i) => !options.narrow || !col.optional || col.rowHeader || i === 0)
	const width = (col: Column<Row, M, R>) => col.width ?? (col.numeric ? 112 : 176)
	const line = { flexDirection: "row", borderBottomWidth: t.stroke.hairline, borderColor: t.color.line } as const
	const cell = (col: Column<Row, M, R>, value: ReturnType<typeof col.cell>, heading: boolean) =>
		h.view.key(col.key).prop("role", heading ? "columnheader" : col.rowHeader ? "rowheader" : "cell")
			.style({ width: width(col), paddingHorizontal: t.space.md, paddingVertical: compact ? t.space.xs : t.space.md,
				justifyContent: "center", alignItems: col.numeric ? "flex-end" : "stretch" }).children(
				typeof value === "string" || typeof value === "number" ? h.text.prop("numberOfLines", col.nowrap ? 1 : undefined)
					.style({ ...(heading || col.rowHeader ? t.type.control : t.type.body), color: heading ? t.color.muted : t.color.fg,
						...(col.numeric ? { fontVariant: ["tabular-nums"] } : {}) }).children(String(value)) : value,
			)
	const row = (item: Row) => {
		const key = options.rowKey(item)
		const tr = h.view.key(key).prop("role", "row")
			.style({ ...line, ...(options.hover && options.hovered === key ? { backgroundColor: t.color.hover } : {}) })
			.children(columns.map((col) => cell(col, col.cell(item), false)))
		return options.hover && options.onHover ? tr.on("pointerEnter", options.onHover(key)).on("pointerLeave", options.onHover(null)) : tr
	}
	const long = options.rows.length > 200
	return h.view.prop("role", "table").prop("accessibilityLabel", options.caption ?? options.label)
		.style({ minWidth: 0, gap: t.space.sm, ...(long ? { flex: 1, minHeight: 0 } : {}) }).children(
			options.caption !== undefined && h.text.prop("role", "heading").style({ ...t.type.control, color: t.color.fg }).children(options.caption),
			h.scroll.horizontal().style({ flexGrow: long ? 1 : 0 }).keyboardShouldPersistTaps("handled").children(
				h.view.style({ width: columns.reduce((sum, col) => sum + width(col), 0) }).children(
					h.view.prop("role", "row").style({ ...line, backgroundColor: t.color.raised }).children(columns.map((col) => cell(col, col.headingView ?? col.heading, true))),
					long ? VirtualList(h, {
						key: "rows", props: { keys: options.rows.map(options.rowKey), itemSize: compact ? 37 : 45, initialCount: 40, overscan: 10 },
						view: (list) => list.list(h.scroll.style({ flex: 1 })).children(...list.items.flatMap((index) => {
							const item = options.rows[index]
							return item === undefined ? [] : [list.item({ element: row(item), index })]
						})),
					}) : options.rows.map(row),
				),
			),
			options.rows.length === 0 && h.text.prop("role", "status").style({ ...t.type.body, color: t.color.muted }).children(options.empty),
		)
}

export const DataTable = Table
