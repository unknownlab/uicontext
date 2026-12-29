import type { OpenTui } from "@effect/ui-opentui"
import { toggled } from "../domain/Toggle.ts"
import { type Cursor, type Orientation, actionStrip, position } from "./Actions.ts"
import { Toggle, type ToggleItem } from "./Toggle.ts"

export const toggleItems = <M>(options: {
	readonly items: readonly { readonly value: string; readonly label: string; readonly disabled?: boolean; readonly shortcut?: string }[]
	readonly value: readonly string[]
	readonly multiple?: boolean
	readonly disabled?: boolean
	readonly orientation?: Orientation
	readonly onChange: (value: readonly string[]) => M
}): ToggleItem<M>[] => options.items.map((item, index) => ({
	id: item.value, ...position(index, options.orientation), label: item.label, shortcut: item.shortcut,
	disabled: !!(options.disabled || item.disabled), pressed: options.value.includes(item.value),
	activate: () => options.onChange(toggled(options.value, item.value, !!options.multiple)),
}))

export const ToggleGroup = <M>(h: OpenTui.H<M>, at: Cursor<M>, items: readonly ToggleItem<M>[], visible?: number) =>
	actionStrip(h, at, items, (item) => Toggle(h, at, item), visible, items.find((item) => item.pressed)?.id)
