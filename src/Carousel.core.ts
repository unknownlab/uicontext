export const slideIndex = (index: number, count: number, perView = 1) => Math.max(0, Math.min(index, count - perView))

/** Retain the leading slide by key across inserts and clamp the last page after a resize. */
export const slideWindow = <A>(items: readonly A[], key: (item: A) => string, current: string | null, perView: number) => {
	const count = items.length
	const size = Math.min(count, Math.max(1, perView))
	const start = slideIndex(items.findIndex((item) => key(item) === current), count, size)
	const visible = items.slice(start, start + size)
	const pages = count === 0 ? [] : items.slice(0, count - size + 1).map(key)
	return { count, start, visible, pages, previous: pages[start - 1], next: pages[start + 1] }
}
