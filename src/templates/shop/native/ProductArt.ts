import type * as Native from "@effect/ui-native/Native"
import { PathIcon } from "../../../native/Icon.ts"
import { themeOf } from "../../../native/Theme.ts"
import { shapes } from "../domain/Art.ts"
import type { Art, Color } from "../domain/Product.ts"

/** The same paths as the catalog on the Web, drawn with native SVG views. */
export const ProductArt = <M>(h: Native.H<M>, art: Art, color: Color | undefined, size: number) => {
	const t = themeOf(h)
	const ink = color?.value ?? t.color.fg
	const layer = { position: "absolute", top: 0, start: 0 } as const
	return h.view.style({ width: size, height: size, borderRadius: t.corner.card, backgroundColor: t.color.selected })
		.prop("importantForAccessibility", "no-hide-descendants").prop("accessibilityElementsHidden", true)
		.children(shapes[art].map(([tone, d], i) => h.view.key(String(i)).style(layer).children(
			PathIcon(h, d, { viewBox: 120, fill: ink, size }),
			tone !== "body" && h.view.style({ ...layer, opacity: tone === "shade" ? 0.24 : 0.52 }).children(
				PathIcon(h, d, { viewBox: 120, fill: tone === "shade" ? t.color.mediaStage : t.color.onMedia, size }),
			),
		)))
}
