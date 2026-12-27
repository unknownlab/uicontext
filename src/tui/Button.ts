import type { OpenTui } from "@effect/ui-opentui"
import { type Action, type Cursor, actionRow } from "./Actions.ts"

export interface ButtonOptions<M> extends Action<M> {
	readonly busy?: boolean | undefined
	readonly onPress: M
}
/** Use the returned item in the block too, so busy buttons are skipped by the keyboard. */
export const buttonItem = <M>(button: ButtonOptions<M>): Action<M> => button.busy ? { ...button, disabled: true, label: `${button.label}…` } : button
export const Button = <M>(h: OpenTui.H<M>, at: Cursor<M>, button: Action<M>) => actionRow(h, at, button, `[ ${button.label} ]`)
