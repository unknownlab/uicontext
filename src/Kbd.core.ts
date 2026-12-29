/** One key: what its cap shows, and what a screen reader says. */
export interface Key {
	readonly cap: string
	readonly spoken: string
}

const MODIFIER_SYMBOLS = new Set(["⌘", "⇧", "⌥", "⌃"])

// name (lower case) → [cap on a Mac, cap elsewhere, spoken on a Mac, spoken elsewhere]
const NAMED: Readonly<Record<string, readonly [string, string, string, string]>> = {
	mod: ["⌘", "Ctrl", "Command", "Control"],
	cmd: ["⌘", "⌘", "Command", "Command"],
	command: ["⌘", "⌘", "Command", "Command"],
	meta: ["⌘", "Win", "Command", "Windows"],
	"⌘": ["⌘", "⌘", "Command", "Command"],
	ctrl: ["⌃", "Ctrl", "Control", "Control"],
	control: ["⌃", "Ctrl", "Control", "Control"],
	"⌃": ["⌃", "⌃", "Control", "Control"],
	shift: ["⇧", "Shift", "Shift", "Shift"],
	"⇧": ["⇧", "⇧", "Shift", "Shift"],
	alt: ["⌥", "Alt", "Option", "Alt"],
	option: ["⌥", "Alt", "Option", "Alt"],
	opt: ["⌥", "Alt", "Option", "Alt"],
	"⌥": ["⌥", "⌥", "Option", "Option"],
	enter: ["↵", "Enter", "Return", "Enter"],
	return: ["↵", "Enter", "Return", "Enter"],
	"↵": ["↵", "↵", "Return", "Return"],
	escape: ["Esc", "Esc", "Escape", "Escape"],
	esc: ["Esc", "Esc", "Escape", "Escape"],
	tab: ["Tab", "Tab", "Tab", "Tab"],
	space: ["Space", "Space", "Space", "Space"],
	backspace: ["⌫", "Backspace", "Delete", "Backspace"],
	delete: ["⌦", "Del", "Forward delete", "Delete"],
	up: ["↑", "↑", "Up arrow", "Up arrow"],
	arrowup: ["↑", "↑", "Up arrow", "Up arrow"],
	"↑": ["↑", "↑", "Up arrow", "Up arrow"],
	down: ["↓", "↓", "Down arrow", "Down arrow"],
	arrowdown: ["↓", "↓", "Down arrow", "Down arrow"],
	"↓": ["↓", "↓", "Down arrow", "Down arrow"],
	left: ["←", "←", "Left arrow", "Left arrow"],
	arrowleft: ["←", "←", "Left arrow", "Left arrow"],
	"←": ["←", "←", "Left arrow", "Left arrow"],
	right: ["→", "→", "Right arrow", "Right arrow"],
	arrowright: ["→", "→", "Right arrow", "Right arrow"],
	"→": ["→", "→", "Right arrow", "Right arrow"],
}

/** Splits a combination into its keys: "mod+k", "Shift + Enter", "⌘⇧P", or a list as it is. */
export const splitKeys = (keys: string | ReadonlyArray<string>): ReadonlyArray<string> => {
	if (typeof keys !== "string") return keys.map((key) => key.trim()).filter((key) => key !== "")
	const text = keys.trim()
	// "+" alone is the plus key; "mod++" is mod and plus
	if (text.length > 1 && text.includes("+")) {
		const parts = text.split("+").map((part) => part.trim())
		const out: Array<string> = []
		for (const [index, part] of parts.entries()) {
			if (part !== "") out.push(part)
			else if (index === parts.length - 1 && parts[index - 1] === "") out.push("+")
		}
		return out
	}
	// a run of modifier symbols, then the key: "⌘⇧P" → ⌘ ⇧ P
	const chars = [...text]
	const modifiers: Array<string> = []
	for (const char of chars) {
		if (modifiers.length === chars.length - 1 || !MODIFIER_SYMBOLS.has(char)) break
		modifiers.push(char)
	}
	return chars.length === 0 ? modifiers : [...modifiers, chars.slice(modifiers.length).join("")]
}

/** What each key's cap shows and what a screen reader says, for a Mac or another platform. */
export const keysOf = (keys: string | ReadonlyArray<string>, options: { readonly mac?: boolean | undefined } = {}): ReadonlyArray<Key> => {
	const mac = options.mac ?? true
	return splitKeys(keys).map((key) => {
		const name = key.toLowerCase()
		const named = Object.hasOwn(NAMED, name) ? NAMED[name] : undefined
		if (named !== undefined) return { cap: mac ? named[0] : named[1], spoken: mac ? named[2] : named[3] }
		const cap = key.length === 1 ? key.toUpperCase() : key.charAt(0).toUpperCase() + key.slice(1)
		return { cap, spoken: key === "+" ? "Plus" : cap }
	})
}

/** The combination as one line of text, for a title or a menu's shortcut column: "⌘K", "Ctrl+K". */
export const formatKeys = (keys: string | ReadonlyArray<string>, options: { readonly mac?: boolean | undefined } = {}) => {
	const caps = keysOf(keys, options).map((key) => key.cap)
	return (options.mac ?? true) ? caps.join("") : caps.join("+")
}

/** The combination in words, as a screen reader should say it: "Command K". */
export const spokenKeys = (keys: string | ReadonlyArray<string>, options: { readonly mac?: boolean | undefined } = {}) =>
	keysOf(keys, options).map((key) => key.spoken).join(" ")

export interface KbdOptions {
	/** The keycap's size; `md` by default. */
	readonly size?: "sm" | "md" | undefined
	/** "inherit" takes the color of what it sits on, for a keycap inside a button */
	readonly tone?: "default" | "inherit" | undefined
	/** ⌘ ⌥ ⇧ on a Mac, Ctrl Alt Shift elsewhere; true by default */
	readonly mac?: boolean | undefined
}
