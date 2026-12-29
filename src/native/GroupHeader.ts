import { Pressable } from "@effect/ui-native/kit/Pressable"
import type * as Native from "@effect/ui-native/Native"
import { formatNumber } from "../domain/Format.ts"
import { localeRead } from "../locale/labels.ts"
import { a11yState } from "./AccessibilityState.ts"
import { Icon } from "./Icon.ts"
import { type ControlTarget, pressFeedback, themeOf } from "./Theme.ts"

export interface GroupHeaderOptions<M, R = never> {
	readonly title: string
	readonly count?: number | undefined
	readonly tone?: "danger" | "accent" | undefined
	readonly open?: boolean | undefined
	readonly onToggle?: M | undefined
	readonly end?: Native.NoTextInput<M, R> | undefined
	readonly locale?: string | undefined
	readonly testID?: string | undefined
}

/** A folding header and its trailing controls are separate accessibility targets. Sticky placement
 * belongs to the enclosing native list, not the header. */
export const GroupHeader = <M, R = never>(h: Native.H<M>, options: GroupHeaderOptions<M, R>, target?: ControlTarget<M>) => {
	const theme = themeOf(h)
	const count = options.count === undefined ? undefined : formatNumber(options.count, options.locale ?? localeRead(h)?.locale)
	const title = count === undefined ? options.title : `${options.title}, ${count}`
	const open = options.open !== false
	const row = { flexDirection: "row", alignItems: "center", gap: theme.space.sm, minHeight: theme.density.control } as const
	const words = [
		h.text.style({ ...theme.type.control, color: theme.color[options.tone ?? "fg"], flexShrink: 1 }).children(options.title),
		count !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(count),
	]
	const header = options.onToggle === undefined
		? h.view.style({ ...row, flex: 1 }).prop("accessible", true).prop("role", "heading").children(words)
		: Pressable(h, { onPress: options.onToggle, props: pressFeedback({ backgroundColor: theme.color.hover }) })
			.style({ ...row, flex: 1 }).prop("role", "button").prop("accessibilityState", a11yState({ expanded: open }))
			.children(Icon(h, open ? "chevronDown" : "forward", { size: 16, color: theme.color.muted }), words)
	const named = header.prop("accessibilityLabel", title).prop("testID", options.testID)
	return h.view.style(row).children(target ? target(named, options.testID ?? options.title, options.onToggle === undefined) : named, options.end)
}
