import type { OpenTui } from "@effect/ui-opentui"
import { eventOf, type MenuEntry, type MenuEvents } from "../Menu.core.ts"
import { menuLines } from "../MenuRows.ts"
import { type Action, actionRow, type Cursor, hot } from "./Actions.ts"
import { tone, windowAround } from "./tone.ts"

export interface MenuOptions<M> {
	readonly entries: ReadonlyArray<MenuEntry>
	readonly submenu: string | null
	readonly query?: string | undefined
	readonly back: string
	readonly onSubmenu: (value: string | null) => M
	readonly onSelect: (event: typeof MenuEvents.Type) => M | undefined
}

/** A page for the owner's actionKeys layout. The application supplies the search field
 * and can keep the page open after a checkbox or radio pick. */
export const menuItems = <M>(options: MenuOptions<M>): Action<M>[] => {
	const { lines, page } = menuLines(options.entries, options.submenu, options.query ?? "")
	const items: Action<M>[] = []
	if (page) items.push({ x: 0, y: 0, id: "back", label: `← ${options.back}`, onPress: options.onSubmenu(null) })
	for (const line of lines) {
		if (line.kind === "Label" || line.kind === "Separator") {
			items.push({ x: 0, y: items.length, id: line.value, disabled: true, label: line.label || "────────" })
			continue
		}
		const prefix = line.kind === "Checkbox" ? (line.checked ? "[x] " : "[ ] ") : line.kind === "Radio" ? (line.checked ? "(•) " : "( ) ") : ""
		const suffix = (line.shortcut ? `  ${line.shortcut}` : "") + (line.kind === "Submenu" ? "  ›" : "")
		const event = line.disabled ? undefined : eventOf(options.entries, line.value, undefined)
		const onPress = line.disabled ? undefined : line.kind === "Submenu" ? options.onSubmenu(line.value) : event && options.onSelect(event)
		items.push({ x: 0, y: items.length, id: `row:${line.value}`, label: `${prefix}${line.label}${suffix}`, disabled: !!line.disabled, onPress })
	}
	return items
}

export const Menu = <M>(h: OpenTui.H<M>, at: Cursor<M>, items: ReadonlyArray<Action<M>>, empty: string, visible = 12) => {
	const index = Math.max(0, items.findIndex((item) => hot(at, item.id)))
	const { start, end } = windowAround(items.length, index, Math.max(1, visible))
	return h.box.style({ flexDirection: "column" }).children(
		!items.length && h.text.style({ fg: tone.muted }).children(empty),
		...items.slice(start, end).map((item) => actionRow(h, at, item, item.label)),
	)
}
