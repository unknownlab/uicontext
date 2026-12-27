import type * as Native from "@effect/ui-native/Native"
import { formatNumber } from "../domain/Format.ts"
import { labels } from "../locale/labels.ts"
import { paginationLabels } from "../locale/en/pagination.ts"
import { pageForSize, pageItems, pageRange, rangeText, type PaginationOptions } from "../Pagination.core.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

export type { PaginationOptions } from "../Pagination.core.ts"
const { t } = labels(paginationLabels)

/** A touch bar keeps the current page between two large steps. A pointer bar adds direct jumps. */
export const Pagination = <M>(h: Native.H<M>, options: PaginationOptions<M>, pointerButton?: typeof Button) => {
	const theme = themeOf(h)
	const button = pointerButton ?? Button
	const { page, pages, hasNext } = pageRange(options)
	const { onPageSize, disabled } = options
	const row = { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: theme.space.xs } as const
	const words = { ...theme.type.meta, color: theme.color.muted }
	const step = (next: boolean) => button(h, {
		label: next ? t(h, "pagination.next") : t(h, "pagination.previous"),
		accessibilityLabel: next ? t(h, "pagination.nextPage") : t(h, "pagination.previousPage"),
		disabled: disabled || (next ? !hasNext : page <= 1), size: "sm", onPress: options.onPage(page + (next ? 1 : -1)),
	})
	return h.view.prop("role", "group").prop("accessibilityLabel", options.label ?? t(h, "pagination.pagination"))
		.style(pointerButton ? { ...row, justifyContent: "space-between" } : { gap: theme.space.sm }).children(
			h.text.prop("role", "status").prop("accessibilityLiveRegion", "polite").style(words).children(rangeText(options)),
			onPageSize && options.pageSizes && h.view.style(row).children(
				h.text.style(words).children(t(h, "pagination.rowsPerPage")),
				options.pageSizes.map((size) => button(h, {
					label: formatNumber(size), disabled, size: "sm", emphasis: size === options.pageSize ? "soft" : "ghost",
					onPress: onPageSize(size, pageForSize(page, options.pageSize, size)),
				}, { selected: size === options.pageSize }).key(String(size))),
			),
			options.total !== 0 && h.view.style(row).children(
				step(false),
				pages === null ? null : pointerButton ? pageItems(page, pages).map((item, index) => item === "gap"
					? h.text.key(`gap:${index}`).style(words).children("…")
					: button(h, { label: formatNumber(item), accessibilityLabel: t(h, "pagination.pageN", { n: formatNumber(item) }),
						size: "sm", emphasis: item === page ? "soft" : "ghost", disabled, onPress: options.onPage(item) }, { selected: item === page }).key(String(item)))
					: h.text.style(words).children(t(h, "pagination.pageFormatnumberOfFormatnumber", { formatNumber: formatNumber(page), formatNumber2: formatNumber(pages) })),
				step(true),
			),
		)
}
