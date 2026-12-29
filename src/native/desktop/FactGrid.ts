import type * as Native from "@effect/ui-native/Native"
import { factGrid, type FactGridOptions } from "../FactGrid.ts"
import { themeOf } from "../Theme.ts"
import { recordColumns } from "./RecordColumns.ts"

export interface DesktopFactGridOptions<M, R = never> extends FactGridOptions<string | Native.NoTextInput<M, R>> {
	/** The measured width after the enclosing pane's padding. */
	readonly width: number
	readonly minWidth?: number | undefined
}

/** Up to three tiles per row by default. A rich value keeps its own accessible controls. */
export const DesktopFactGrid = <M, R = never>(h: Native.H<M>, options: DesktopFactGridOptions<M, R>) => {
	const { space } = themeOf(h)
	const gap = options.variant === "plain" ? space.lg : space.sm
	const limit = Math.min(options.facts.length, options.columns ?? 3)
	const track = recordColumns(options.width, gap, options.minWidth ?? 120, limit)
	return factGrid(h, options, track.width)
}
