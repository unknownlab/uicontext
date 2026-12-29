export interface MasonryItem {
	readonly key: string
	/** height ÷ width of the item's picture: 1.5 for a portrait 2:3 photo, 0 for none */
	readonly ratio: number
	/** px under the picture that don't grow with the width: a caption, a footer */
	readonly extra?: number | undefined
}

/** Where an item goes with `columns` columns: its column, and what's above it there. */
export interface MasonryPlace {
	readonly column: number
	/** the ratios of the items above it, summed */
	readonly ratios: number
	/** their extra px, summed */
	readonly extras: number
	/** how many are above it */
	readonly above: number
}

export const GAP = 12
// a column's width while choosing the shortest: the order picked holds within a few px either way
const NOMINAL = 240

/** Puts each item, in order, in the shortest column so far. */
export const masonryLayout = (items: ReadonlyArray<MasonryItem>, columns: number) => {
	const heights = Array.from({ length: columns }, () => ({ ratios: 0, extras: 0, above: 0 }))
	const places = items.map((item): MasonryPlace => {
		let column = 0
		const height = (c: { ratios: number; extras: number; above: number }) => c.ratios * NOMINAL + c.extras + c.above * GAP
		for (let c = 1; c < columns; c++) if (height(heights[c]!) < height(heights[column]!) - 0.5) column = c
		const at = heights[column]!
		const place = { column, ...at }
		heights[column] = { ratios: at.ratios + Math.max(0, item.ratio), extras: at.extras + Math.max(0, item.extra ?? 0), above: at.above + 1 }
		return place
	})
	return { places, heights }
}

/** Resolve column-relative positions in pane points while retaining source reading order. */
export const masonryFrame = (items: readonly MasonryItem[], width: number, maxColumns = 4) => {
	const columns = Math.max(1, Math.min(maxColumns, Math.floor((width + GAP) / (NOMINAL + GAP))))
	const lane = Math.max(0, width - GAP * (columns - 1)) / columns
	const { places, heights } = masonryLayout(items, columns)
	const height = Math.max(0, ...heights.map((c) => c.ratios * lane + c.extras + Math.max(0, c.above - 1) * GAP))
	const frames = items.map((item, index) => {
		const p = places[index]
		return { start: (p?.column ?? 0) * (lane + GAP), width: lane, height: lane * Math.max(0, item.ratio) + Math.max(0, item.extra ?? 0),
			top: p ? p.ratios * lane + p.extras + p.above * GAP : 0 }
	})
	return { height, frames }
}
