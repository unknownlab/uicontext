import { type MenuEntry, radioValue, searchFound } from "./Menu.core.ts"
import type { Glyph } from "./domain/Glyph.ts"

/** A keyboard cursor moves through individual radio choices, not the group as a whole. */
export interface MenuLine {
	readonly kind: "Item" | "Checkbox" | "Radio" | "Submenu" | "Label" | "Separator"
	readonly value: string
	readonly label: string
	readonly disabled?: boolean | undefined
	readonly checked?: boolean | undefined
	readonly shortcut?: string | undefined
	readonly description?: string | undefined
	readonly glyph?: Glyph | undefined
	readonly tone?: "danger" | undefined
}

export const menuLines = (entries: ReadonlyArray<MenuEntry>, submenu: string | null, query: string) => {
	const child = entries.find((e) => e._tag === "Submenu" && !e.disabled && e.value === submenu)
	const page = child?._tag === "Submenu" ? child : undefined
	const shown = query.trim() ? searchFound(entries, query.trim()) : page?.entries ?? entries
	const lines: MenuLine[] = []
	const heading = (label: string) => lines.push({ kind: "Label", value: `label:${lines.length}`, label, disabled: true })
	for (const entry of shown) {
		switch (entry._tag) {
			case "Separator": lines.push({ kind: "Separator", value: `separator:${lines.length}`, label: "", disabled: true }); break
			case "Label": heading(entry.label); break
			case "Radio":
				if (entry.label !== undefined) heading(entry.label)
				for (const item of entry.options) lines.push({ ...item, kind: "Radio", value: radioValue(entry.group, item.value), checked: item.value === entry.value })
				break
			default: lines.push({ ...entry, kind: entry._tag })
		}
	}
	return { page, lines }
}
