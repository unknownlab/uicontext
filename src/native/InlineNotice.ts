import type * as Native from "@effect/ui-native/Native"
import type { Tone } from "../variants.ts"
import { themed, themeOf } from "./Theme.ts"

// A line under a field or a list. Keep the text mounted while empty, so the first change is
// announced too. The action is a separate stop, never part of the live region's name.
//
//   InlineNotice(h, { text: model.error, tone: "danger", action: Button(h, { label: "Retry", onPress: Msg.Retried() }) })

export interface InlineNoticeOptions<M, R = never> {
	/** What happened or what's wrong. Empty hides the action and the tone mark. */
	readonly text: string
	/** Errors interrupt; the other messages wait for a pause. */
	readonly tone?: Exclude<Tone, "accent"> | undefined
	/** A button or link to act on the message. */
	readonly action?: Native.NoTextInput<M, R> | undefined
	readonly size?: "sm" | "md" | undefined
	/** Names the message for tests. */
	readonly testID?: string | undefined
}

const styles = themed((t) => ({
	root: { gap: t.space.xs, alignItems: "flex-start" },
	line: { flexDirection: "row", alignItems: "flex-start", gap: t.space.sm },
	text: { flexShrink: 1, minWidth: 0, color: t.color.fg },
	quiet: { color: t.color.muted },
	dot: { width: 6, height: 6, borderRadius: t.corner.pill },
} as const))

export const InlineNotice = <M, R = never>(h: Native.H<M>, options: InlineNoticeOptions<M, R>) => {
	const theme = themeOf(h)
	const s = styles(theme)
	const tone = options.tone ?? "neutral"
	const type = options.size === "sm" ? theme.type.meta : theme.type.body
	return h.view.style(s.root).children(
		h.view.style({ ...s.line, minHeight: type.lineHeight }).children(
			options.text !== "" && tone !== "neutral" &&
				h.view.style({ ...s.dot, marginTop: (type.lineHeight - s.dot.height) / 2, backgroundColor: theme.color[tone] }).prop("importantForAccessibility", "no"),
			h.text.key("message")
				.style({ ...type, ...s.text, ...(tone === "neutral" ? s.quiet : {}) })
				.prop("role", tone === "danger" ? "alert" : "status")
				.prop("accessibilityLiveRegion", tone === "danger" ? "assertive" : "polite")
				.prop("testID", options.testID)
				.children(options.text),
		),
		options.text !== "" && options.action,
	)
}
