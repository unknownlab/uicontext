import { bytes, destinations, FileBrowserMessage as Msg, type FileBrowserProps, pathTo, type SortBy, TOP, visible } from "../FileBrowser.core.ts"
import { fileBrowserLabels } from "../locale/en/fileBrowser.ts"
import { labels, type LabelOwner, localeRead } from "../locale/labels.ts"
import { Contact, type ContactRow } from "./Contact.ts"

const { t } = labels(fileBrowserLabels)
export interface FileView {
	readonly sort: { readonly by: SortBy; readonly descending: boolean }
	readonly selected: readonly string[]
	readonly renaming: string | null
	readonly draft: string
}
export const browserItems = <M>(h: LabelOwner, props: FileBrowserProps, model: FileView, send: (msg: typeof Msg.Type) => M) => {
	const folder = props.value ?? null
	const locale = props.locale ?? localeRead(h)?.locale
	const path = pathTo(props.items, folder)
	const label = [props.label, ...path.map((item) => item.name)].join(" / ")
	const rows = visible(props, folder, model.sort)
	const current = new Set(rows.map((item) => item.id))
	const selected = new Set(model.selected.filter((id) => current.has(id)))
	const items: ContactRow<M>[] = []
	const add = (id: string, label: string, message: typeof Msg.Type) => items.push({ id, label, x: 0, y: items.length, activate: () => send(message) })
	const editing = model.renaming && !props.readOnly ? rows.find((item) => item.id === model.renaming) : undefined
	if (editing) {
		const save = Msg.PressedDraftKey({ key: "Enter" })
		items.push({ id: "draft", label: t(h, "fileBrowser.renameName", { name: editing.name }), value: model.draft, control: true, x: 0, y: 0,
			onChange: (name: string) => send(Msg.UpdatedDraft({ name })), onSubmit: send(save) })
		if (model.draft.trim()) add("save", t(h, "fileBrowser.rename"), save)
		add("cancel", t(h, "fileBrowser.cancel"), Msg.PressedDraftKey({ key: "Escape" }))
		return { label, items }
	}
	if (folder !== null) {
		add("root", `↑ ${props.label}`, Msg.ClickedCrumb({ folder: null }))
		for (const parent of path.slice(0, -1)) add(`parent:${parent.id}`, `↑ ${parent.name}`, Msg.ClickedCrumb({ folder: parent.id }))
	}
	for (const by of ["name", "modified", "size"] as const) add(`sort:${by}`, `${t(h, `fileBrowser.${by}`)}${model.sort.by === by ? model.sort.descending ? " ↓" : " ↑" : ""}`, Msg.ClickedSort({ by }))
	if (!props.readOnly) add("create", t(h, "fileBrowser.newFolder"), Msg.ClickedNewFolder())
	if (rows.length) add("all", t(h, "fileBrowser.selectAll"), Msg.PressedKey({ key: "a", mod: true, shift: false, alt: false }))
	if (model.selected.length) add("clear", t(h, "fileBrowser.clear"), Msg.Cleared())
	if (selected.size && !props.readOnly && selected.size === model.selected.length) {
		if (selected.size === 1) add("rename", t(h, "fileBrowser.rename"), Msg.ClickedRename())
		add("delete", `${t(h, "fileBrowser.delete")} (${selected.size})`, Msg.ClickedDelete())
		if (folder !== null) add("move:root", `${t(h, "fileBrowser.moveTo")} ${props.label}`, Msg.PickedMoveTo({ to: TOP }))
		for (const destination of destinations(props, selected)) add(`to:${destination.value}`, `${t(h, "fileBrowser.moveTo")} ${destination.label}`, Msg.PickedMoveTo({ to: destination.value }))
	}
	for (const { id, name, size, kind, modified } of rows) {
		const title = kind === "folder" ? `${name}/` : name
		add(`open:${id}`, `${t(h, "fileBrowser.open")} ${title}`, Msg.OpenedItem({ id }))
		add(`select:${id}`, `${selected.has(id) ? "☑" : "☐"} ${title} · ${modified ?? ""} ${bytes(size, locale)}`, Msg.ClickedItem({ id, mod: true, shift: false }))
	}
	return { label, items, preview: rows.length ? `${selected.size}/${rows.length}` : t(h, "fileBrowser.thisFolderIsEmpty") }
}
export const FileBrowser = Contact
