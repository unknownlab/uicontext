import type * as Native from "@effect/ui-native/Native"
import { type Chord, type PageKey, pageStep } from "../../PageKeys.core.ts"
import { keyReceiver } from "./Keys.ts"

/** Mount only inside the active page. A focused editor or modal owns its own receiver. GPUI's
 * input keyPress is a logical key; a shell with modifier events can use pageStep directly. */
export const DesktopPageKeys = <M>(h: Native.H<M>, options: {
	readonly id: string
	readonly table: readonly PageKey<M>[]
	readonly state: Chord
	readonly onChord: (state: Chord, message?: M) => M
	readonly onFocus: (focused: boolean) => M
	readonly blocked?: boolean
	/** The shell may supply its monotonic clock. GPUI need not define DOM performance. */
	readonly now?: () => number
}) => options.blocked ? null : keyReceiver(h, options.id, (key) => {
	const next = pageStep(options.table, options.state, { key, shift: key.length === 1 && key.toLowerCase() !== key }, options.now?.() ?? Date.now())
	return next.message === undefined && !next.state.prefix.length && !options.state.prefix.length ? undefined : options.onChord(next.state, next.message)
}, options.onFocus)
