import type { OpenTui } from "@effect/ui-opentui"
import { actionRow, type Action, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

export type ActionToolbarItem =
	| { readonly kind?: "button" | undefined; readonly value: string; readonly label: string; readonly pressed?: boolean | undefined; readonly disabled?: boolean | undefined; readonly shortcut?: string | undefined }
	| { readonly kind: "separator" | "spacer" }
	| { readonly kind: "text"; readonly text: string }
export interface ActionToolbarOptions<M> {
	readonly items: readonly ActionToolbarItem[]
	readonly disabled?: boolean | undefined
	readonly orientation?: "horizontal" | "vertical" | undefined
	readonly onPress: (value: string, pressed: boolean | undefined) => M
}

/** Geometry and visuals change together when an owner rotates a toolbar in a narrow terminal. */
export const toolbarItems = <M>(options: ActionToolbarOptions<M>) => {
	const vertical = options.orientation === "vertical"
	const rows = options.items.map((item, index) => {
		if (!("value" in item)) return item
		const action: Action<M> = { id: item.value, label: item.label, x: vertical ? 0 : index, y: vertical ? index : 0,
			disabled: !!(options.disabled || item.disabled), activate: () => options.onPress(item.value, item.pressed === undefined ? undefined : !item.pressed) }
		return { kind: "action" as const, action, text: `${item.pressed ? "● " : ""}${item.label}${item.shortcut ? ` (${item.shortcut})` : ""}` }
	})
	return { rows, vertical, items: rows.flatMap((row) => row.kind === "action" ? [row.action] : []) }
}
export const ActionToolbar = <M>(h: OpenTui.H<M>, at: Cursor<M>, toolbar: ReturnType<typeof toolbarItems<M>>) =>
	h.box.style({ flexDirection: toolbar.vertical ? "column" : "row", minWidth: 0 }).children(toolbar.rows.map((row, i) => {
		if (row.kind === "action") return actionRow(h, at, row.action, row.text)
		if (row.kind === "spacer") return h.box.key(`gap:${i}`).style({ flexGrow: 1 })
		return h.text.key(`label:${i}`).style({ fg: tone.muted, wrapMode: "none", truncate: true, height: 1 }).children(row.kind === "text" ? row.text : toolbar.vertical ? "───" : " │")
	}))
