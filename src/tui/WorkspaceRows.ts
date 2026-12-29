import type { WorkspaceRow } from "../blocks/WorkspaceRows.ts"
import type { ContactRow } from "./Contact.ts"

const segments = new Intl.Segmenter(undefined, { granularity: "grapheme" })
/** Prefer whitespace breaks, but keep a single long token navigable even in a narrow pane. */
export const terminalLines = (text: string, width: number) => {
	const lines: string[] = []
	for (const part of text.split("\n")) {
		let line = ""
		let used = 0
		for (const word of part.split(/(\s+)/u)) {
			const glyphs = Array.from(segments.segment(word), ({ segment }) => ({ segment, cells: /^[\x20-\x7e]$/u.test(segment) ? 1 : 2 }))
			const size = glyphs.reduce((sum, g) => sum + g.cells, 0)
			if (used && used + size > width) {
				lines.push(line.trimEnd())
				line = ""
				used = 0
				if (!word.trim()) continue
			}
			for (const { segment, cells } of glyphs) {
				if (used && used + cells > width) { lines.push(line); line = ""; used = 0 }
				line += segment
				used += cells
			}
		}
		lines.push(line)
	}
	return lines
}

/** Notes are cursor stops too, so keyboard users can reach the end of long step output. */
export const workspaceItems = <M>(label: string, rows: readonly WorkspaceRow<M>[], columns: number) => {
	const items: ContactRow<M>[] = []
	const width = Math.max(2, columns - 3)
	for (const row of rows) {
		const { id, input, press } = row
		if (input) items.push({ id, label: row.label, x: 0, y: items.length, control: true, value: input.value, error: input.error, onChange: input.change, onSubmit: input.submit?.() })
		else if (press) items.push({ id, label: row.label, x: 0, y: items.length, disabled: !!row.disabled, activate: press })
		else {
			let line = 0
			for (const part of terminalLines(row.label, width)) items.push({ id: `note:${id}:${line++}`, label: part, x: 0, y: items.length })
		}
	}
	return { label, items }
}
