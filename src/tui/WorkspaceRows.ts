import type { WorkspaceRow } from "../blocks/WorkspaceRows.ts"
import type { ContactRow } from "./Contact.ts"

/** Notes are cursor stops too, so keyboard users can reach the end of long step output. */
export const workspaceItems = <M>(label: string, rows: readonly WorkspaceRow<M>[], columns: number) => {
	const items: ContactRow<M>[] = []
	const width = Math.max(1, Math.floor((columns - 3) / 2))
	for (const row of rows) {
		const { id, input, press } = row
		if (input) items.push({ id, label: row.label, x: 0, y: items.length, control: true, value: input.value, error: input.error, onChange: input.change, onSubmit: input.submit?.() })
		else if (press) items.push({ id, label: row.label, x: 0, y: items.length, disabled: !!row.disabled, activate: press })
		else {
			let line = 0
			for (const part of row.label.split("\n")) {
				const chars = Array.from(part)
				for (let i = 0; i < Math.max(1, chars.length); i += width) items.push({ id: `note:${id}:${line++}`, label: chars.slice(i, i + width).join(""), x: 0, y: items.length })
			}
		}
	}
	return { label, items }
}
