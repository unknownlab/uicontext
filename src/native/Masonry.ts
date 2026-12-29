import type * as Native from "@effect/ui-native/Native"
import { masonryFrame, type MasonryItem } from "../Masonry.core.ts"

export { masonryLayout, type MasonryItem, type MasonryPlace } from "../Masonry.core.ts"
export interface MasonryOptions<M, R = never> {
	readonly label: string
	readonly items: readonly MasonryItem[]
	readonly item: (item: MasonryItem, index: number) => Native.NoTextInput<M, R>
	readonly maxColumns?: 1 | 2 | 3 | 4 | undefined
	/** The list owner supplies its measured inner width, including after split-view resize. */
	readonly width: number
}
export const Masonry = <M, R = never>(h: Native.H<M>, options: MasonryOptions<M, R>) => {
	const { height, frames } = masonryFrame(options.items, options.width, options.maxColumns)
	return h.view.prop("role", "list").prop("accessibilityLabel", options.label).style({ height, width: "100%" }).children(
		options.items.map((item, index) => h.view.key(item.key).style({ position: "absolute", ...frames[index] }).children(options.item(item, index))))
}
