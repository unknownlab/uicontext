import type { OpenTui } from "@effect/ui-opentui"
import { type Action, type Cursor, type Orientation, actionStrip, position } from "./Actions.ts"
import { Button, buttonItem, type ButtonOptions } from "./Button.ts"

export const buttonItems = <M>(options: {
	readonly buttons: readonly Omit<ButtonOptions<M>, "x" | "y">[]
	readonly orientation?: Orientation
	readonly disabled?: boolean
}) => options.buttons.map((button, index) => buttonItem({
	...button, ...position(index, options.orientation), disabled: !!(options.disabled || button.disabled),
}))

/** Pass the same items to actionKeys. A busy action keeps its space but is not a stop. */
export const ButtonGroup = <M>(h: OpenTui.H<M>, at: Cursor<M>, items: readonly Action<M>[], visible?: number) =>
	actionStrip(h, at, items, (item) => Button(h, at, item), visible)
