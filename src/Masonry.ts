import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Style, sx } from "./Sx.ts"

// Masonry: a wall of photos or cards of different heights, packed into columns with no gaps under
// the short ones: a moodboard, a photo library, inspiration, a recipe wall. Each item says its shape
// (`ratio`, its height over its width) and any fixed height below it, such as a two-line caption,
// and goes into the shortest column so far.
//
//   Masonry(h, { label: "Moodboard", items: photos.map((p) => ({ key: p.id, ratio: p.height / p.width, extra: 44 })),
//     item: (item, i) => PhotoCard(h, photos[i]) })
//
// The page keeps the items in their own order: Tab and a screen reader go through them as given,
// while the eye reads them across the columns. There's nothing to measure, so it renders on the
// server as it will look: 1 column under 280px of its own width, 2 to 560, 3 to 880, then 4 (or
// `maxColumns`). Items should fill the box they're given.

import { GAP, masonryLayout, type MasonryItem } from "./Masonry.core.ts"
export { masonryLayout, type MasonryItem, type MasonryPlace } from "./Masonry.core.ts"

// the width of a column in a wall `n` columns across, as CSS
const columnWidth = (n: number) => `((100cqi - ${(n - 1) * GAP}px) / ${n})`

const styles = stylex.create({
	root: { containerType: "inline-size", inlineSize: "100%", minInlineSize: 0 },
	wall: { position: "relative", margin: 0, padding: 0, listStyle: "none" },
	item: { position: "absolute", boxSizing: "border-box", display: "grid", overflow: "hidden" },
})

// each value for a wall 1, 2, 3 and 4 columns across, by the container's width; the ranges never overlap,
// since StyleX gives container queries no order
const at = {
	two: "@container (min-width: 280px) and (max-width: 559.98px)",
	three: "@container (min-width: 560px) and (max-width: 879.98px)",
	four: "@container (min-width: 880px)",
} as const

const columns = stylex.create({
	blockSize: (a: string, b: string, c: string, d: string) => ({ blockSize: { default: a, [at.two]: b, [at.three]: c, [at.four]: d } }),
	insetInlineStart: (a: string, b: string, c: string, d: string) => ({ insetInlineStart: { default: a, [at.two]: b, [at.three]: c, [at.four]: d } }),
	insetBlockStart: (a: string, b: string, c: string, d: string) => ({ insetBlockStart: { default: a, [at.two]: b, [at.three]: c, [at.four]: d } }),
	inlineSize: (a: string, b: string, c: string, d: string) => ({ inlineSize: { default: a, [at.two]: b, [at.three]: c, [at.four]: d } }),
})

/** One value per width; a wall with fewer columns keeps its widest layout from there on. */
const perWidth = (values: ReadonlyArray<string>) => {
	const v = (i: number) => values[Math.min(i, values.length - 1)]!
	return [v(0), v(1), v(2), v(3)] as const
}

export interface MasonryOptions<M> {
	/** What the wall holds, for screen readers: "Moodboard". */
	readonly label: string
	readonly items: ReadonlyArray<MasonryItem>
	/** Draws an item; it fills its box. */
	readonly item: (item: MasonryItem, index: number) => View.Content<M>
	/** 4 by default; fewer for wide cards. */
	readonly maxColumns?: 1 | 2 | 3 | 4 | undefined
	readonly style?: Style | undefined
}

/** A wall of items of different heights, packed into columns. */
export const Masonry = <M>(h: Html.H<M>, options: MasonryOptions<M>) => {
	const max = options.maxColumns ?? 4
	const layouts = Array.from({ length: max }, (_, i) => masonryLayout(options.items, i + 1))
	const wall = perWidth(layouts.map(({ heights }, i) => {
		const w = columnWidth(i + 1)
		return `max(${heights.map((c) => `calc(${c.ratios} * ${w} + ${c.extras + Math.max(0, c.above - 1) * GAP}px)`).join(", ")})`
	}))
	return h.div.attrs(sx(styles.root, options.style)).children(
		h.ul
			.attrs({ "aria-label": options.label, ...sx(styles.wall, columns.blockSize(...wall)) })
			.children(
				options.items.map((item, i) => {
					const places = layouts.map(({ places }, n) => {
						const p = places[i]!
						const w = columnWidth(n + 1)
						return {
							x: n === 0 ? "0px" : `calc(${p.column} * (${w} + ${GAP}px))`,
							y: `calc(${p.ratios} * ${w} + ${p.extras + p.above * GAP}px)`,
							w: `calc${w}`,
							b: `calc(${Math.max(0, item.ratio)} * ${w} + ${Math.max(0, item.extra ?? 0)}px)`,
						}
					})
					const of = (key: "x" | "y" | "w" | "b") => perWidth(places.map((p) => p[key]))
					return h.li.key(item.key).attrs(sx(
						styles.item,
						columns.insetInlineStart(...of("x")),
						columns.insetBlockStart(...of("y")),
						columns.inlineSize(...of("w")),
						columns.blockSize(...of("b")),
					)).children(options.item(item, i))
				}),
			),
	)
}

