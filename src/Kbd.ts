import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Style, sx, visuallyHidden } from "./Sx.ts"
import { color, corner, font, leading, space, stroke, weight, family } from "./tokens.stylex.ts"
import { keysOf } from "./Kbd.core.ts"
export { formatKeys, type Key, keysOf, splitKeys, spokenKeys } from "./Kbd.core.ts"

// Kbd: a keyboard key, or a combination such as ⌘K, as small keycaps beside a label, in a menu or
// in a tooltip. A combination is a <kbd> of <kbd>s, as HTML defines it. The caps show symbols and
// screen readers hear words ("Command K"), so a symbol is never the only thing read out.
//
//   Kbd(h, "mod+k")            ⌘ K on a Mac, Ctrl K elsewhere
//   Kbd(h, "⌘⇧P")              ⌘ ⇧ P
//   Kbd(h, ["Shift", "Enter"]) ⇧ ↵
//
// Write keys joined by "+", as one string of symbols, or as a list. "mod" is ⌘ on a Mac and Ctrl
// elsewhere: pass `mac` from `isMac()` once the page runs in a browser (it's true by default, so a
// page rendered on the server matches the first paint).

/** Whether the page runs on a Mac (or an iPad), for `mac`. False on the server. */
export const isMac = () =>
	typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/u.test(navigator.platform || navigator.userAgent)

const styles = stylex.create({
	combo: {
		display: "inline-flex",
		alignItems: "center",
		gap: space.xxs,
		verticalAlign: "middle",
		fontFamily: family.sans,
		fontStyle: "normal",
	},
	cap: {
		boxSizing: "border-box",
		display: "inline-flex",
		alignItems: "center",
		justifyContent: "center",
		paddingInline: space.xs,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.lineStrong,
		borderRadius: `calc(${corner.tag} - 2px)`,
		backgroundColor: color.raised,
		// a hairline lip at the bottom, so the cap reads as a key
		boxShadow: `inset 0 -1px 0 ${color.lineStrong}`,
		color: color.muted,
		fontFamily: "inherit",
		fontWeight: weight.medium,
		lineHeight: leading.solid,
		whiteSpace: "nowrap",
		fontVariantNumeric: "tabular-nums",
	},
	md: { minWidth: 20, height: 20, fontSize: font.xs },
	// on a filled surface (inside a solid button): the ink of what it sits on, a faint outline
	inherit: { borderColor: "color-mix(in srgb, currentColor 30%, transparent)", backgroundColor: "transparent", boxShadow: "none", color: "inherit" },
	sm: { minWidth: 16, height: 16, paddingInline: 3, fontSize: font.xxs },
	// no box of its own; gone on a touch screen with no keyboard to press
	hint: { display: { default: "contents", "@media (hover: none) and (pointer: coarse)": "none" } },
})

export interface KbdOptions {
	/** The keycap's size; `md` by default. */
	readonly size?: "sm" | "md" | undefined
	/** "inherit" takes the color of what it sits on, for a keycap inside a button */
	readonly tone?: "default" | "inherit" | undefined
	/** ⌘ ⌥ ⇧ on a Mac, Ctrl Alt Shift elsewhere; true by default */
	readonly mac?: boolean | undefined
	/** StyleX styles applied after the keycap’s own. */
	readonly style?: Style | undefined
}

export const Kbd = <M>(h: Html.H<M>, keys: string | ReadonlyArray<string>, options: KbdOptions = {}) => {
	const caps = keysOf(keys, options)
	const size = options.size ?? "md"
	// a key combination reads left to right in every language
	return h.kbd
		.attrs({ dir: "ltr", ...sx(styles.combo, options.style) })
		.children(
			h.span.attrs(sx(visuallyHidden)).children(caps.map((key) => key.spoken).join(" ")),
			...caps.map((key, index) =>
				h.kbd.key(`${index}`).attrs({ "aria-hidden": "true", ...sx(styles.cap, styles[size], options.tone === "inherit" && styles.inherit) }).children(key.cap),
			),
		)
}

/**
 * Around a key hint ("⌘↵ to post", ⌘K on a search button): it shows where there's a keyboard and
 * hides on a touch-only screen. It adds no box, so the hint lays out as if it weren't there.
 *
 *   KeyHint(h).children(Kbd(h, "mod+enter", { size: "sm" }), " to post")
 */
export const KeyHint = <M>(h: Html.H<M>) => h.span.attrs({ "data-key-hint": "", ...sx(styles.hint) })
