// CodeInput's text edits, with no host: what Tab, Shift+Tab and Enter change, as one replacement the
// browser can type and undo.

/** Text to put in place of `from` to `to`, and what to select after. */
export interface TextEdit {
	readonly from: number
	readonly to: number
	readonly text: string
	readonly start: number
	readonly end: number
}

/** Spaces a Tab's worth of indentation takes off a line, where the indent is a tab. */
const TAB_SIZE = 2

const lineStart = (text: string, at: number) => text.lastIndexOf("\n", at - 1) + 1

/** Rewrites the start of each line the selection touches; `change` gives a line's new text, longer or shorter at its start. */
const changeLines = (text: string, start: number, end: number, change: (line: string) => string): TextEdit | null => {
	const from = lineStart(text, start)
	// a selection that ends at the start of a line doesn't touch that line
	const last = end > start && text[end - 1] === "\n" ? end - 1 : end
	const lineEnd = text.indexOf("\n", last)
	const to = lineEnd === -1 ? text.length : lineEnd
	let at = from
	let nextStart = start
	let nextEnd = end
	const lines = text.slice(from, to).split("\n").map((line) => {
		const next = change(line)
		const by = next.length - line.length
		// a caret inside what's taken off lands at the start of its line, and one there already stays
		const moved = (caret: number) => (caret > at ? Math.max(by, at - caret) : 0)
		nextStart += moved(start)
		nextEnd += moved(end)
		at += line.length + 1
		return next
	})
	const next = lines.join("\n")
	return next === text.slice(from, to) ? null : { from, to, text: next, start: nextStart, end: nextEnd }
}

/** Tab: indents the selected lines, or at a caret types up to the next stop. */
export const indent = (text: string, start: number, end: number, unit: string): TextEdit | null => {
	if (start !== end) return changeLines(text, start, end, (line) => (line === "" ? line : unit + line))
	const typed = unit.slice((start - lineStart(text, start)) % unit.length)
	return { from: start, to: end, text: typed, start: start + typed.length, end: start + typed.length }
}

/** Shift+Tab: takes one indent off the lines the selection or the caret is in; `null` when there's none to take. */
export const outdent = (text: string, start: number, end: number, unit: string): TextEdit | null => {
	const most = unit === "\t" ? TAB_SIZE : unit.length
	return changeLines(text, start, end, (line) => {
		if (line.startsWith("\t")) return line.slice(1)
		const spaces = line.length - line.replace(/^ +/u, "").length
		return line.slice(Math.min(spaces, most))
	})
}

/** Enter: a line break and the indentation the line has before the caret; `null` when it has none, for the browser to handle. */
export const breakLine = (text: string, start: number, end: number): TextEdit | null => {
	const kept = /^[ \t]*/u.exec(text.slice(lineStart(text, start), start))?.[0] ?? ""
	const at = start + 1 + kept.length
	return kept === "" ? null : { from: start, to: end, text: `\n${kept}`, start: at, end: at }
}

export interface CodeProblem {
	readonly line: number
	readonly message: string
	readonly tone: "error" | "warning"
}
export interface CodeOptions<M> {
	readonly key?: string | undefined
	readonly label?: string | undefined
	readonly name?: string | undefined
	readonly value: string
	readonly onInput: (value: string) => M
	readonly language?: string | undefined
	readonly problems?: readonly CodeProblem[] | undefined
	readonly indent?: string | undefined
	readonly wrap?: boolean | undefined
	readonly minRows?: number | undefined
	readonly maxRows?: number | undefined
	readonly placeholder?: string | undefined
	readonly invalid?: boolean | undefined
	readonly readOnly?: boolean | undefined
	readonly disabled?: boolean | undefined
}

export const codeFrame = <M>(options: CodeOptions<M>) => {
	const value = options.value.replace(/\r\n?/gu, "\n")
	const problems = options.problems ?? []
	const lines = value.split("\n")
	const min = Math.max(1, options.minRows ?? 4)
	const rows = Math.max(min, Math.min(options.maxRows ?? 20, lines.length))
	return { value, lines, rows, problems, invalid: !!options.invalid || problems.some((p) => p.tone === "error"),
		locked: !!options.disabled || !!options.readOnly, label: options.label ?? options.name ?? options.language ?? "Code" }
}

export const changeIndent = (value: string, from: number, to: number, unit: string, remove: boolean) => {
	const start = Math.max(0, Math.min(from, to, value.length))
	const end = Math.max(start, Math.min(Math.max(from, to), value.length))
	const edit = (remove ? outdent : indent)(value, start, end, unit || "  ")
	return edit && { value: value.slice(0, edit.from) + edit.text + value.slice(edit.to), start: edit.start, end: edit.end }
}
