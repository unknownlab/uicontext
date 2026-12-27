import type { OpenTui } from "@effect/ui-opentui"
import { pageForSize, pageItems, pageRange, rangeText, type PaginationOptions } from "../Pagination.core.ts"
import { actionRow, type Action, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

/** Use the same items for the focus layout and the two rows. A narrow pane can omit direct jumps. */
export const pageActions = <M>(options: PaginationOptions<M>, compact = false): Action<M>[] => {
	const { page, pages, hasNext } = pageRange(options)
	const actions: Action<M>[] = []
	const jump = (id: string, label: string, target: number, disabled: boolean) => actions.push({
		id, label, x: actions.length, y: 0, disabled: !!options.disabled || disabled, activate: () => options.onPage(target),
	})
	if (options.total !== 0) {
		jump("previous", "Previous", page - 1, page <= 1)
		if (!compact && pages !== null) {
			for (const item of pageItems(page, pages)) {
				if (item === "gap") actions.push({ id: `gap:${actions.length}`, x: actions.length, y: 0, label: "…", disabled: true })
				else jump(`page:${item}`, item === page ? `[${item}]` : String(item), item, item === page)
			}
		}
		jump("next", "Next", page + 1, !hasNext)
	}
	const { onPageSize } = options
	if (onPageSize) options.pageSizes?.forEach((size, x) => actions.push({
		id: `size:${size}`, x, y: 1, label: `${size}/page`, disabled: !!options.disabled || size === options.pageSize,
		activate: () => onPageSize(size, pageForSize(page, options.pageSize, size)),
	}))
	return actions
}

export const Pagination = <M>(h: OpenTui.H<M>, at: Cursor<M>, options: PaginationOptions<M>, compact = false) => {
	const items = pageActions(options, compact)
	return h.box.style({ flexDirection: "column" }).children(
		h.text.style({ fg: tone.muted }).children(options.label ? `${options.label}: ${rangeText(options)}` : rangeText(options)),
		...[0, 1].map((y) => {
			const row = items.filter((item) => item.y === y)
			return row.length > 0 && h.box.key(String(y)).style({ flexDirection: "row" }).children(...row.map((item) => actionRow(h, at, item, item.label)))
		}),
	)
}
