import type * as Native from "@effect/ui-native/Native"
import { alternatives, type KeyHintsOptions, spokenHint } from "../KeyHints.core.ts"
import { keyHintsLabels } from "../locale/en/keyHints.ts"
import { labels } from "../locale/labels.ts"
import { Kbd } from "./Kbd.ts"
import { themeOf } from "./Theme.ts"

export { type KeyHint, type KeyHintsOptions, spokenHint } from "../KeyHints.core.ts"
const { t } = labels(keyHintsLabels)

/** Set `touch` while an external keyboard is available. The list doesn't register shortcuts. */
export const KeyHints = <M>(h: Native.H<M>, options: KeyHintsOptions) => {
	if (!options.touch || !options.hints.length) return null
	const theme = themeOf(h)
	return h.view.prop("role", "list").prop("accessibilityLabel", options.label ?? t(h, "keyHints.keyboardShortcuts"))
		.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm, justifyContent: options.align === "end" ? "flex-end" : "flex-start",
			...(options.variant === "bar" ? { borderTopWidth: theme.stroke.hairline, borderColor: theme.color.line, padding: theme.space.sm } : {}) }).children(
			options.hints.map((hint, index) => h.view.key(String(index)).prop("accessible", true).prop("accessibilityLabel", spokenHint(hint, options))
				.style({ flexDirection: "row", alignItems: "center", flexWrap: "wrap", flexShrink: 1, gap: theme.space.xs }).children(
					alternatives(hint.keys).map((key, i) => Kbd(h, key, { size: "sm", mac: options.mac }).key(String(i)).prop("accessible", false)),
					h.text.prop("accessible", false).style({ ...theme.type.meta, color: theme.color.muted, flexShrink: 1 }).children(hint.label),
				)),
		)
}
