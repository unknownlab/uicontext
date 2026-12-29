import type { OpenTui } from "@effect/ui-opentui"
import { type Chord, type PageKey, pageStep } from "../PageKeys.core.ts"

// physical arrows: match the shortcut as bound, not a position in a reading sequence.
const logical = new Map([["return", "Enter"], ["escape", "Escape"], ["up", "ArrowUp"], ["down", "ArrowDown"], ["left", "ArrowLeft"], ["right", "ArrowRight"], ["space", " "], ["tab", "Tab"], ["backspace", "Backspace"], ["delete", "Delete"]])
/** Pass as the page handler to actionKeys. Do not mount another global key subscription. */
export const pageKeys = <M>(table: readonly PageKey<M>[], state: Chord, onChord: (next: Chord, message?: M) => M, blocked = false) =>
	(event: OpenTui.KeyPayload, editing: boolean): M | undefined => {
		const next = pageStep(table, state, { key: logical.get(event.key) ?? event.key, mod: event.ctrl || event.meta,
			shift: event.shift, repeat: event.repeat, editable: editing || event.editable, blocked: blocked || event.option }, performance.now())
		return next.message === undefined && !next.state.prefix.length && !state.prefix.length ? undefined : onChord(next.state, next.message)
	}
