import type * as Native from "@effect/ui-native/Native"
import { Table, type Column, type TableOptions } from "../Table.ts"
import { a11yState } from "../AccessibilityState.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

export interface DesktopTableOptions<M, Row, R = never> extends TableOptions<M, Row, R> {
	/** Sorting is controlled: the owner can fetch a new page instead of sorting the visible slice. */
	readonly alignHeadings?: boolean | undefined
	readonly sort?: { readonly key: string; readonly descending: boolean } | undefined
	readonly sortable?: ReadonlyArray<string> | undefined
	readonly onSort?: ((key: string, descending: boolean) => M) | undefined
}

export const DesktopTable = <M, Row, R = never>(h: Native.H<M>, options: DesktopTableOptions<M, Row, R>) => {
	const { onSort, sort } = options
	const header = (col: Column<Row, M, R>) => {
		if (!onSort || col.headingView || !options.sortable?.includes(col.key)) return col
		const active = sort?.key === col.key
		const direction = active ? (sort.descending ? " ↓" : " ↑") : ""
		return { ...col, headingView: DesktopButton(h, {
			label: col.heading + direction, size: "sm", emphasis: "ghost", onPress: onSort(col.key, active && !sort.descending),
		}, { selected: active }).style(options.alignHeadings ? { justifyContent: col.numeric ? "flex-end" : "flex-start", paddingHorizontal: 0 } : {}) }
	}
	const [first, ...others] = options.columns
	return Table(h, { ...options, density: options.density ?? "compact", hover: options.hover ?? true, columns: [header(first), ...others.map(header)] })
}

/** A compact selection cell for Fabric hosts without an SVG renderer. */
export const DesktopSelectionCell = <M>(h: Native.H<M>, options: {
	readonly label: string
	readonly checked: boolean
	readonly indeterminate?: boolean
	readonly disabled: boolean
	readonly onToggle: M
}) => DesktopButton(h, { label: options.indeterminate ? "⊟" : options.checked ? "☑" : "□", accessibilityLabel: options.label,
	disabled: options.disabled, emphasis: "ghost", onPress: options.onToggle })
	.prop("role", "checkbox").prop("accessibilityState", a11yState({ checked: options.indeterminate ? "mixed" : options.checked, disabled: options.disabled }))
	.style({ paddingHorizontal: 0 })

/** A horizontal board with independently scrollable lanes and persistent group headings. */
export const DesktopBoard = <M, Row, R = never>(h: Native.H<M>, options: {
	readonly groups: ReadonlyArray<{ readonly value: string; readonly label: string; readonly items: ReadonlyArray<Row> }>
	readonly rowKey: (row: Row) => string
	readonly card: (row: Row) => Native.NoTextInput<M, R>
}) => {
	const t = themeOf(h)
	return h.scroll.horizontal().style({ flex: 1 }).contentContainerStyle({ padding: t.space.md, gap: t.space.md }).children(
		options.groups.map((group) => h.view.key(group.value).prop("role", "group").prop("accessibilityLabel", group.label)
			.style({ width: 232, backgroundColor: t.color.app, borderRadius: t.corner.control, padding: t.space.sm, gap: t.space.sm }).children(
				h.view.style({ flexDirection: "row", justifyContent: "space-between", padding: t.space.xs }).children(
					h.text.prop("role", "heading").style({ ...t.type.control, color: t.color.fg }).children(group.label),
					h.text.style({ ...t.type.meta, color: t.color.muted }).children(String(group.items.length))),
				h.scroll.style({ flex: 1 }).contentContainerStyle({ gap: t.space.sm }).children(group.items.map((row) =>
					h.view.key(options.rowKey(row)).style({ backgroundColor: t.color.panel, borderRadius: t.corner.control, borderWidth: t.stroke.hairline,
						borderColor: t.color.line, padding: t.space.sm, gap: t.space.xs }).children(options.card(row)))),
			)),
	)
}
