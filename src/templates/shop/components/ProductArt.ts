import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Style, sx } from "../../../Sx.ts"
import { color, corner } from "../../../tokens.stylex.ts"
import { shapes } from "../domain/Art.ts"
import type { Art, Color } from "../domain/Product.ts"

const styles = stylex.create({
	tile: { display: "grid", placeItems: "center", aspectRatio: "1", minInlineSize: 0, overflow: "hidden", borderRadius: corner.card, backgroundColor: `color-mix(in srgb, currentColor 16%, ${color.selected})` },
	ink: (value: string) => ({ color: value }),
	svg: { inlineSize: "76%", blockSize: "76%" },
	body: { fill: "currentColor" },
	shade: { fill: `color-mix(in srgb, currentColor 76%, ${color.mediaStage})` },
	light: { fill: `color-mix(in srgb, currentColor 48%, ${color.onMedia})` },
	// nothing left: the picture steps back, and the words beside it say so
	gone: { filter: "grayscale(0.8)", opacity: 0.6 },
})

/** Decorative: the product's name always stands beside it. */
export const ProductArt = <M>(h: Html.H<M>, options: { readonly art: Art; readonly color: Color | undefined; readonly soldOut?: boolean | undefined; readonly style?: Style | undefined }) =>
	h.span.attrs({ "aria-hidden": "true", ...sx(styles.tile, options.color !== undefined && styles.ink(options.color.value), options.soldOut === true && styles.gone, options.style) }).children(
		h.svg.attrs({ viewBox: "0 0 120 120", ...sx(styles.svg) }).children(
			shapes[options.art].map(([tone, d], i) => h.path.key(String(i)).attrs({ d, ...sx(styles[tone]) })),
		),
	)
