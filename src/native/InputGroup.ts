import type * as Native from "@effect/ui-native/Native"
import { Button, type ButtonOptions } from "./Button.ts"
import { Kbd } from "./Kbd.ts"
import { themeOf } from "./Theme.ts"

export type InputAddon<M> = { readonly text: string } | { readonly icon: Native.NoTextInput<M> } | { readonly kbd: string }
	| { readonly button: Pick<ButtonOptions<M>, "label" | "icon" | "iconOnly" | "disabled"> & { readonly onPress: M } }
export interface InputAddonsOptions<M> {
	readonly start?: readonly InputAddon<M>[] | undefined
	readonly end?: readonly InputAddon<M>[] | undefined
	readonly dir?: "ltr" | undefined
	readonly style?: Native.ViewStyle | undefined
}
export interface InputGroupOptions {
	readonly start?: string | undefined
	readonly end?: string | undefined
	readonly style?: Native.ViewStyle | undefined
}

export const inputFrame = (button: typeof Button, keys: typeof Kbd) => <M, R = never>(h: Native.H<M>, options: InputAddonsOptions<M>, input: Native.NoTextInput<M, R>) => {
	const theme = themeOf(h)
	const edge = (items: readonly InputAddon<M>[] | undefined) => items?.map((item) => {
		if ("icon" in item) return h.view.children(item.icon)
		if ("kbd" in item) return keys(h, item.kbd, { size: "sm" })
		if ("button" in item) return button(h, { ...item.button, size: "sm", emphasis: "ghost" })
		return h.text.style({ ...theme.type.meta, flexShrink: 1, color: theme.color.muted }).children(item.text)
	})
	return h.view.style({ flexDirection: "row", direction: options.dir, alignItems: "center", gap: theme.space.xs,
		paddingHorizontal: theme.space.sm, borderWidth: 1, borderColor: theme.color.lineStrong, borderRadius: theme.corner.control, ...options.style }).children(
		edge(options.start), h.view.style({ flex: 1, minWidth: 0 }).children(input), edge(options.end))
}
export const InputAddons = inputFrame(Button, Kbd)
export const fixedFrame = (frame: typeof InputAddons) => <M, R = never>(h: Native.H<M>, options: InputGroupOptions, input: Native.NoTextInput<M, R>) =>
	frame(h, { start: options.start === undefined ? [] : [{ text: options.start }], end: options.end === undefined ? [] : [{ text: options.end }], style: options.style }, input)
export const InputGroup = fixedFrame(InputAddons)
