import type * as Native from "@effect/ui-native/Native"
import type { Glyph } from "../../domain/Glyph.ts"
import { GlyphView } from "../Glyph.ts"
import { themeOf } from "../Theme.ts"
import { desktop } from "../tokens.ts"

/** A cell always reserves the same leading slot. Supply a fallback for records with no glyph. */
export const DesktopGlyph = <M>(h: Native.H<M>, glyph: Glyph | undefined, options: { readonly fallback: string; readonly size?: number; readonly decorative?: boolean }) => {
	const theme = themeOf(h)
	const size = options.size ?? desktop.body
	return h.view.style({ minWidth: size, minHeight: size, flexShrink: 0, alignItems: "center", justifyContent: "center" })
		.prop("importantForAccessibility", options.decorative ? "no-hide-descendants" : "auto").children(
			glyph ? GlyphView(h, glyph, size) : h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(options.fallback))
}
