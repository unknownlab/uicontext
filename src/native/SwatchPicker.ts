import { Pressable } from "@effect/ui-native/kit/Pressable"
import type * as Native from "@effect/ui-native/Native"
import { isDark } from "../domain/Swatch.ts"
import { Icon } from "./Icon.ts"
import { type ControlTarget, themeOf, pressFeedback } from "./Theme.ts"
import { a11yState } from "./AccessibilityState.ts"

export { isDark }
export interface Swatch {
	/** A native color, not a CSS variable. */
	readonly value: string
	readonly name: string
	readonly ink?: "light" | "dark" | "scheme" | undefined
}
export interface SwatchPickerOptions<M> {
	readonly label: string
	readonly hideLabel?: boolean | undefined
	readonly swatches: ReadonlyArray<Swatch>
	readonly value: string | null
	readonly onChange: (value: string | null) => M
	readonly none?: string | undefined
	readonly size?: "sm" | "md" | "lg" | undefined
	readonly shape?: "round" | "square" | undefined
	readonly disabled?: boolean | undefined
}

/** A small swatch still gets a full control-sized hit target. No color is a distinct, named radio. */
export const SwatchPicker = <M>(h: Native.H<M>, options: SwatchPickerOptions<M>, target?: ControlTarget<M>) => {
	const theme = themeOf(h)
	const edge = { sm: 20, md: 28, lg: 36 }[options.size ?? "md"]
	const radius = options.shape === "square" ? theme.corner.control : theme.corner.pill
	const one = (value: string | null, name: string, ink?: Swatch["ink"]) => {
		const checked = options.value === value
		const light = ink === "scheme" ? theme.scheme === "light" : ink ? ink === "light" : isDark(value ?? theme.color.panel)
		const button = (options.disabled ? h.view : Pressable(h, { onPress: options.onChange(value), props: pressFeedback({ opacity: theme.state.pressed }) }))
			.key(value === null ? "none" : `color:${value}`).prop("role", "radio").prop("accessibilityLabel", name)
			.prop("accessibilityState", a11yState({ checked, disabled: !!options.disabled }))
			.style({ minHeight: theme.density.control, minWidth: theme.density.control, alignItems: "center", justifyContent: "center" })
			.children(h.view.style({ padding: theme.space.xxs, borderWidth: theme.stroke.control, borderColor: checked ? theme.color.fg : "transparent", borderRadius: radius })
				.children(h.view.style({ width: edge, height: edge, borderRadius: radius, backgroundColor: value ?? theme.color.panel, borderWidth: theme.stroke.hairline,
					borderColor: theme.color.lineStrong, justifyContent: "center", alignItems: "center" }).children(
					value === null ? h.text.style({ color: theme.color.danger, fontSize: edge * 0.7 }).children("∕")
						// content color: contrast with the supplied swatch, independently of the app scheme
						: checked && Icon(h, "check", { size: Math.round(edge * 0.65), color: light ? "#ffffff" : "#111111" }),
				)))
		return target ? target(button, value === null ? "none" : `color:${value}`, !!options.disabled) : button
	}
	return h.view.style({ gap: theme.space.xs, opacity: options.disabled ? theme.state.disabled : 1 }).children(
		!options.hideLabel && h.text.style({ ...theme.type.control, color: theme.color.fg }).children(options.label),
		h.view.prop("role", "radiogroup").prop("accessibilityLabel", options.label).style({ flexDirection: "row", flexWrap: "wrap" }).children(
			options.none !== undefined && one(null, options.none), options.swatches.map(({ value, name, ink }) => one(value, name, ink)),
		),
	)
}
