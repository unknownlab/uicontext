import { formatNumber } from "./domain/Format.ts"

/** First and last stay in reach. The number of slots stays put as the current page moves. */
export const pageItems = (page: number, pages: number, siblings = 1): ReadonlyArray<number | "gap"> => {
	const slots = siblings * 2 + 5
	if (pages <= slots) return Array.from({ length: pages }, (_, i) => i + 1)
	const current = Math.min(Math.max(1, page), pages)
	const near = slots - 2
	if (current <= near - siblings - 1) return [...Array.from({ length: near }, (_, i) => i + 1), "gap", pages]
	if (current >= pages - (near - siblings - 2)) return [1, "gap", ...Array.from({ length: near }, (_, i) => pages - near + 1 + i)]
	return [1, "gap", ...Array.from({ length: siblings * 2 + 1 }, (_, i) => current - siblings + i), "gap", pages]
}

/** The page that keeps the first row in view when the page size changes. */
export const pageForSize = (page: number, oldSize: number, newSize: number): number => Math.floor(((page - 1) * oldSize) / newSize) + 1

export interface PageRange {
	readonly page: number
	readonly pageSize: number
	readonly total: number | null
	readonly hasMore?: boolean | undefined
	readonly noun?: readonly [one: string, other: string] | undefined
}

export interface PaginationOptions<M> extends PageRange {
	readonly label?: string | undefined
	readonly disabled?: boolean | undefined
	readonly pageSizes?: ReadonlyArray<number> | undefined
	readonly onPage: (page: number) => M
	readonly onPageSize?: ((size: number, page: number) => M) | undefined
}

/** A filter may have removed the page the caller was on. Never offer an out-of-range step. */
export const pageRange = (options: PageRange) => {
	const { total, pageSize } = options
	const pages = total === null ? null : Math.max(1, Math.ceil(total / pageSize))
	const page = Math.max(1, pages === null ? options.page : Math.min(options.page, pages))
	const first = total === 0 ? 0 : (page - 1) * pageSize + 1
	const last = total === null ? page * pageSize : Math.min(total, page * pageSize)
	const hasNext = pages === null ? options.hasMore === true : page < pages
	const noun = options.noun === undefined ? "" : ` ${total === 1 ? options.noun[0] : options.noun[1]}`
	return { page, pages, first, last, hasNext, noun }
}

export const rangeText = (options: PageRange) => {
	const { first, last, noun } = pageRange(options)
	const span = `${formatNumber(first)}–${formatNumber(last)}`
	return options.total === 0 ? `No${noun || " results"}` : `${span}${options.total === null ? "" : ` of ${formatNumber(options.total)}`}${noun}`
}
