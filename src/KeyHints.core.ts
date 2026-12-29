import { spokenKeys } from "./Kbd.core.ts"

export interface KeyHint {
	/** One key or combination ("enter", "mod+k"), or a list of keys that do the same thing (["up", "down"]). */
	readonly keys: string | ReadonlyArray<string>
	/** What they do: "Move", "Open", "Close". */
	readonly label: string
}

export interface KeyHintsOptions {
	/** The hints, in order. */
	readonly hints: ReadonlyArray<KeyHint>
	/** Names the list for a screen reader; "Keyboard shortcuts" by default. */
	readonly label?: string | undefined
	/** `bar` draws a line above, for the foot of a dialog or a panel. */
	readonly variant?: "plain" | "bar" | undefined
	/** Which end of the row the hints sit at; `start` by default. */
	readonly align?: "start" | "end" | undefined
	/** Keeps the strip on touch screens too, for a tablet with a keyboard. */
	readonly touch?: boolean | undefined
	/** ⌘ on a Mac, Ctrl elsewhere; true by default. */
	readonly mac?: boolean | undefined
}

export const alternatives = (keys: KeyHint["keys"]): ReadonlyArray<string> => (typeof keys === "string" ? [keys] : keys)

/** "Up arrow or Down arrow: Move": a hint as a screen reader hears it. */
export const spokenHint = (hint: KeyHint, options: { readonly mac?: boolean | undefined } = {}): string =>
	`${alternatives(hint.keys).map((k) => spokenKeys(k, options)).join(" or ")}: ${hint.label}`
