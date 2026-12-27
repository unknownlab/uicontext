import type { OpenTui } from "@effect/ui-opentui"
import { badgeInk, type BadgeTone } from "./Badge.ts"

const markers = { neutral: "·", success: "✓", warning: "!", info: "i", danger: "×" }
/** Retain a non-colour signal for monochrome terminals. A recovery action stays a separate target. */
export const InlineNotice = <M, R = never>(h: OpenTui.H<M>, options: {
	readonly text: string
	readonly tone?: Exclude<BadgeTone, "accent">
	readonly action?: OpenTui.NoTextInput<M, R>
}) => {
	const state = options.tone ?? "neutral"
	return h.box.style({ flexDirection: "row", gap: 1, minWidth: 0 }).children(
		h.text.style({ fg: badgeInk(state), flexShrink: 0 }).children(markers[state]),
		h.text.style({ flexGrow: 1, flexShrink: 1, minWidth: 0, wrapMode: "word" }).children(options.text), options.action,
	)
}
