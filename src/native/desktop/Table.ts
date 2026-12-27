import type * as Native from "@effect/ui-native/Native"
import { Table, type Column, type TableOptions } from "../Table.ts"
import { DesktopButton } from "./Button.ts"

export interface DesktopTableOptions<M, Row, R = never> extends TableOptions<M, Row, R> {
	/** Sorting is controlled: the owner can fetch a new page instead of sorting the visible slice. */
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
		}, { selected: active }) }
	}
	const [first, ...others] = options.columns
	return Table(h, { ...options, density: options.density ?? "compact", hover: options.hover ?? true, columns: [header(first), ...others.map(header)] })
}
