import type { OpenTui } from "@effect/ui-opentui"
import { type Action, type Cursor, actionRow } from "./Actions.ts"

export interface ToggleItem<M> extends Action<M> {
	readonly pressed: boolean
	readonly shortcut?: string | undefined
}

/** Selection belongs to the owner, not the keyboard cursor. */
export const Toggle = <M>(h: OpenTui.H<M>, at: Cursor<M>, item: ToggleItem<M>) =>
	actionRow(h, at, item, `${item.pressed ? "[●]" : "[ ]"} ${item.label}${item.shortcut ? ` (${item.shortcut})` : ""}`)
