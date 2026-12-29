export type PageKey<M> = {
	readonly message: M
	/** When omitted either shift state matches. */
	readonly shift?: boolean | undefined
	readonly repeat?: boolean | undefined
	readonly mod?: boolean | undefined
	readonly whileTyping?: boolean | undefined
} & ({ readonly key: string; readonly keys?: never } | { readonly keys: readonly [string, ...Array<string>]; readonly key?: never })

export interface PagePress {
	readonly key: string
	readonly mod?: boolean
	readonly shift?: boolean
	readonly repeat?: boolean
	readonly editable?: boolean
	readonly blocked?: boolean
}
export interface Chord {
	readonly prefix: readonly string[]
	readonly until: number
}
export const idleChord: Chord = { prefix: [], until: 0 }
const canonical = (key: string) => key.length === 1 ? key.toLowerCase() : key

/** Keep one prefix per active pane. Losing the pane or opening an overlay drops its prefix. */
export const pageStep = <M>(table: readonly PageKey<M>[], state: Chord, press: PagePress, now: number, timeout = 1000): { state: Chord; message?: M } => {
	if (press.blocked || !press.key) return { state: idleChord }
	const available = table.filter((row) => (!press.editable || row.whileTyping) && (!press.repeat || row.repeat)
		&& !!row.mod === !!press.mod && (row.shift === undefined || row.shift === !!press.shift))
	const prior = now < state.until && !press.editable ? state.prefix : []
	const key = canonical(press.key)
	for (const prefix of prior.length ? [[...prior, key], [key]] : [[key]]) {
		let partial = false
		for (const row of available) {
			const keys = row.keys ?? [row.key]
			if (!prefix.every((k, i) => keys[i] !== undefined && canonical(keys[i]) === k)) continue
			if (keys.length === prefix.length) return { state: idleChord, message: row.message }
			partial = true
		}
		if (partial) return { state: { prefix, until: now + timeout } }
	}
	return { state: idleChord }
}
