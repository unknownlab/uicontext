import { Pressable } from "@effect/ui-native/kit/Pressable"
import type * as Native from "@effect/ui-native/Native"
import { formatNumber } from "../../domain/Format.ts"
import { a11yState } from "../AccessibilityState.ts"
import type { SegmentedControlOptions } from "../SegmentedControl.ts"
import { themeOf, pressFeedback } from "../Theme.ts"
import { pointerTarget, type PointerOptions } from "./Pointer.ts"

/** A wrap-safe choice strip. Unlike the touch control it doesn't slide a thumb across lines. */
export const DesktopSegmentedControl = <M>(h: Native.H<M>, options: SegmentedControlOptions<M> & PointerOptions<M>) => {
	const t = themeOf(h)
	const target = pointerTarget(h, options)
	const group = h.view.prop("role", "radiogroup").prop("accessibilityLabel", options.label).prop("testID", options.testID)
		.style({ flexDirection: "row", flexWrap: "wrap", alignSelf: options.fullWidth ? "stretch" : "flex-start",
			borderRadius: t.corner.control, backgroundColor: t.color.raised, padding: t.space.xxs }).children(options.options.map((item) => {
			const checked = item.value === options.value
			const disabled = !!options.disabled || !!item.disabled
			const locked = disabled || !!options.readOnly
			const label = item.count !== undefined && item.count > 0 ? `${item.label} ${formatNumber(item.count)}` : item.label
			const button = (locked || checked ? h.view : Pressable(h, { onPress: options.onChange(item.value), props: pressFeedback({ opacity: t.state.pressed }) }))
				.key(item.value).prop("role", "radio").prop("accessibilityLabel", label).prop("accessibilityState", a11yState({ checked, disabled }))
				.prop("testID", options.testID === undefined ? undefined : `${options.testID}-${item.value}`)
				.style({ flexGrow: options.fullWidth ? 1 : 0, alignItems: "center", justifyContent: "center", borderRadius: t.corner.control,
					paddingHorizontal: options.size === "sm" ? t.space.sm : t.space.lg, opacity: disabled ? t.state.disabled : 1,
					...(checked ? { backgroundColor: t.color.panel, ...t.shadow.control } : {}) })
				.children(h.text.style({ ...t.type.control, color: checked ? t.color.fg : t.color.muted }).children(item.icon ? `${item.icon} ${label}` : label))
			return target(button, item.value, locked)
		}))
	return options.key === undefined ? group : group.key(options.key)
}
