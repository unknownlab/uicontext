import { Pressable } from "@effect/ui-native/kit/Pressable"
import { VirtualList } from "@effect/ui-native/kit/VirtualList"
import type * as Native from "@effect/ui-native/Native"
import type { Component } from "effect/ui"
import { bytes, destinations, type FileBrowserLogic, FileBrowserMessage as Msg, type FileBrowserProps, type FileItem, pathTo, SortBy, TOP, visible } from "../FileBrowser.core.ts"
import { formatNumber } from "../domain/Format.ts"
import { fileBrowserLabels } from "../locale/en/fileBrowser.ts"
import { countLabel, labels, localeRead } from "../locale/labels.ts"
import type { ComboboxProps } from "../Picker.core.ts"
import { a11yState } from "./AccessibilityState.ts"
import type { Button } from "./Button.ts"
import { holdDelay, pressFeedback, themeOf } from "./Theme.ts"
import { desktop } from "./tokens.ts"

const { t } = labels(fileBrowserLabels)
type Message = typeof Msg.Type
const glyph = { _tag: "Text", text: "" } as const
const toggle = (id: string) => Msg.ClickedItem({ id, shift: false, mod: true })
export const fileKey = (key: string) => Msg.PressedKey({ key, shift: false, mod: false, alt: false })

/** A touch opens a file until a long press starts selection. A pointer selects first.
 * The checkboxes allow extending the selection on hosts without key modifiers. */
export const fileBrowserView = <Extra = never>(h: Native.H<Message | Extra>, props: FileBrowserProps, m: Component.Model<typeof FileBrowserLogic>, options: {
	readonly button: typeof Button
	readonly pointer?: { readonly inside: boolean } | undefined
	readonly picker: (props: ComboboxProps) => Native.NoTextInput<Message | Extra>
	readonly rename: (label: string) => Native.NoTextInput<Message | Extra>
}) => {
	const { button, pointer } = options
	const theme = themeOf(h)
	const folder = props.value ?? null
	const base = props.id ?? "files"
	const locale = props.locale ?? localeRead(h)?.locale
	const path = pathTo(props.items, folder)
	const selected = new Set(m.selected)
	const rows = visible(props, folder, m.sort)
	const active = rows.findIndex((r) => r.id === m.active)
	const editing = m.renaming === null ? undefined : rows.find((r) => r.id === m.renaming)
	const size = pointer ? desktop.row : theme.density.row
	const row = { flexDirection: "row", alignItems: "center", gap: theme.space.sm } as const
	const meta = { ...theme.type.meta, color: theme.color.muted }
	const choices = () => {
		const targets = destinations(props, selected)
		if (folder !== null) targets.unshift({ value: TOP, label: props.label })
		return options.picker({ name: t(h, "fileBrowser.moveTo"), selected: null, empty: { value: "", label: t(h, "fileBrowser.moveTo2"), glyph },
			options: targets.map((target) => ({ ...target, glyph })), disabled: targets.length === 0 })
	}
	const draw = (item: FileItem) => {
		const checked = selected.has(item.id)
		const focused = pointer?.inside && item.id === m.active
		const modified = pointer ? item.modified : undefined
		const length = item.kind === "file" && item.size !== undefined ? bytes(item.size, locale) : undefined
		const label = [item.name, modified, length].filter(Boolean).join(" ")
		const press = pointer ? Msg.ClickedItem({ id: item.id, mod: false, shift: false }) : selected.size ? toggle(item.id) : Msg.OpenedItem({ id: item.id })
		return h.view.key(item.id).style({ ...row, height: size, borderWidth: 1, borderColor: focused ? theme.color.accent : "transparent",
			backgroundColor: checked ? theme.color.selected : theme.color.panel }).children(
			Pressable(h, { onPress: toggle(item.id) }).prop("testID", `${base}-select-${item.id}`).prop("role", "checkbox").prop("accessibilityLabel", item.name)
				.prop("accessibilityState", a11yState({ checked })).style({ width: size, height: size, alignItems: "center", justifyContent: "center", cursor: "pointer" })
				.children(h.text.style({ ...theme.type.control, color: theme.color.accent }).children(checked ? "☑" : "☐")),
			Pressable(h, { onPress: press, onLongPress: toggle(item.id), props: { delayLongPress: holdDelay, ...pressFeedback() } })
				.prop("testID", `${base}-item-${item.id}`).prop("role", "button").prop("accessibilityLabel", label).prop("accessibilityState", a11yState({ selected: checked }))
				.style({ ...row, flex: 1, height: size, cursor: "pointer", paddingEnd: theme.space.sm }).children(
					h.text.prop("numberOfLines", 1).style({ ...theme.type.control, color: theme.color.fg, flex: 1 }).children(item.name),
					pointer && h.text.style(meta).children(modified ?? ""),
					h.text.style(meta).children(item.kind === "folder" ? (localeRead(h)?.direction === "rtl" ? "‹" : "›") : length ?? "—")),
		)
	}
	const total = rows.reduce((sum, r) => sum + (selected.has(r.id) ? r.size ?? 0 : 0), 0)
	const count = countLabel(h, rows.length, "item", locale)
	return h.view.style({ flex: 1, minHeight: 0, gap: theme.space.sm }).children(
		h.scroll.horizontal().style({ flexGrow: 0 }).prop("accessibilityLabel", t(h, "fileBrowser.labelFolderPath", { label: props.label })).children(
			button(h, { label: props.label, disabled: !!editing, onPress: Msg.ClickedCrumb({ folder: null }) }),
			path.map((f) => button(h, { label: f.name, disabled: !!editing, emphasis: "ghost", onPress: Msg.ClickedCrumb({ folder: f.id }) }).key(f.id))),
		editing ? h.view.style({ gap: theme.space.sm }).children(
			options.rename(t(h, "fileBrowser.renameName", { name: editing.name })),
			h.view.style(row).children(button(h, { label: t(h, "fileBrowser.cancel"), onPress: Msg.PressedDraftKey({ key: "Escape" }) }),
				button(h, { label: t(h, "fileBrowser.rename"), tone: "primary", disabled: !m.draft.trim(), onPress: Msg.PressedDraftKey({ key: "Enter" }) })),
		) : h.view.style({ flex: 1, minHeight: 0, gap: theme.space.sm }).children(
			h.view.style({ ...row, flexWrap: "wrap" }).children(
				SortBy.literals.map((by) => button(h, { label: t(h, `fileBrowser.${by}`) + (by === m.sort.by ? m.sort.descending ? " ↓" : " ↑" : ""),
					emphasis: "ghost", onPress: Msg.ClickedSort({ by }) }, { selected: by === m.sort.by }).key(by)),
				rows.length > 0 && button(h, { label: t(h, selected.size ? "fileBrowser.clear" : "fileBrowser.selectAll"),
					onPress: selected.size ? Msg.Cleared() : Msg.PressedKey({ key: "a", mod: true, shift: false, alt: false }) })),
			rows.length === 0 ? h.text.style(meta).children(t(h, "fileBrowser.thisFolderIsEmpty")) : VirtualList(h, {
				key: `list:${folder ?? TOP}`, props: { keys: rows.map((r) => r.id), itemSize: size, measure: false,
					...(pointer?.inside && active >= 0 ? { scrollTo: { target: { _tag: "Index", index: active }, align: "center" } } : {}) },
				view: (window) => window.list(h.scroll.prop("accessibilityLabel", path.at(-1)?.name ?? props.label).style({ flex: 1 })).children(
					window.items.map((index) => { const item = rows[index]; return item && window.item({ element: draw(item), index }) })),
			}),
			h.text.prop("role", "status").style(meta).children(selected.size ? t(h, "fileBrowser.formatnumberOfFormatcountSelected", {
				formatNumber: formatNumber(selected.size, locale), formatCount: count, value: total ? `, ${bytes(total, locale)}` : "" }) : count),
			h.view.prop("accessibilityLabel", t(h, "fileBrowser.actions")).style({ ...row, flexWrap: "wrap" }).children(
				!props.readOnly && button(h, { label: t(h, "fileBrowser.newFolder"), onPress: Msg.ClickedNewFolder() }),
				selected.size === 1 && button(h, { label: t(h, "fileBrowser.open"), onPress: Msg.ClickedOpen() }),
				!props.readOnly && selected.size === 1 && button(h, { label: t(h, "fileBrowser.rename"), onPress: Msg.ClickedRename() }),
				!props.readOnly && selected.size > 0 && button(h, { label: t(h, "fileBrowser.delete"), tone: "danger", onPress: Msg.ClickedDelete() })),
			!props.readOnly && selected.size > 0 && choices(),
		),
	)
}
