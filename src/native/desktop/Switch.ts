import { Pressable } from "@effect/ui-native/kit/Pressable"
import type * as Native from "@effect/ui-native/Native"
import { a11yState } from "../AccessibilityState.ts"
import type { SwitchOptions } from "../Switch.ts"
import { themeOf, pressFeedback } from "../Theme.ts"
import { desktop } from "../tokens.ts"

/** A single focus stop, including the label. No dependency on a platform Switch manager. */
export const DesktopSwitch = <M>(h: Native.H<M>, options: SwitchOptions<M> & {
	readonly hovered?: boolean | undefined
	readonly onHover?: ((over: boolean) => M) | undefined
}) => {
	const t = themeOf(h)
	const { checked, label, description } = options
	const inert = !!options.disabled || !!options.readOnly
	const onHover = options.onHover
	const row = (inert ? h.view : Pressable(h, {
		onPress: options.onToggle(!checked), onHoverIn: onHover?.(true), onHoverOut: onHover?.(false), props: pressFeedback({ opacity: t.state.pressed }),
	})).prop("role", "switch").prop("focusable", !inert).prop("testID", options.testID)
		.prop("accessibilityLabel", label ?? options.ariaLabel).prop("accessibilityHint", description)
		.prop("accessibilityState", a11yState({ checked, disabled: !!options.disabled }))
		.style({ flexDirection: "row", alignItems: "center", gap: t.space.sm, minHeight: desktop.control, cursor: inert ? "auto" : "pointer",
			opacity: options.disabled ? t.state.disabled : 1, ...(options.hovered && !inert ? { backgroundColor: t.color.hover } : {}) })
		.children(
			h.view.style({ width: desktop.control, padding: t.space.xxs, borderRadius: t.corner.pill,
				alignItems: checked ? "flex-end" : "flex-start", backgroundColor: checked ? t.color.accent : t.color.controlLine }).children(
				h.view.style({ width: desktop.body, height: desktop.body, borderRadius: t.corner.pill, backgroundColor: checked ? t.color.accentFg : t.color.panel }),
			),
			label !== undefined && h.view.prop("accessibilityElementsHidden", true).prop("importantForAccessibility", "no-hide-descendants").style({ flexShrink: 1 }).children(
				h.text.style({ ...t.type.control, color: t.color.fg }).children(label),
				description !== undefined && h.text.style({ ...t.type.meta, color: t.color.muted }).children(description),
			),
		)
	return options.key === undefined ? row : row.key(options.key)
}
