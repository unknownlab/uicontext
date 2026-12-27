import { Component, UiSchema } from "effect/ui"
import { Schema } from "effect"
import { formatNumber } from "./domain/Format.ts"
import { localeSource } from "./locale/key.ts"
import { themeSource } from "./theme/key.ts"

export const TOP = "\u0000top"

export const FileItem = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	name: Schema.String,
	kind: Schema.Literals(["folder", "file"]),
	/** The folder it's in; null at the top. */
	parent: Schema.NullOr(Schema.String),
	/** in bytes */
	size: Schema.optional(Schema.Number),
	/** "2026-03-04"; sorts as text, and shows as given. */
	modified: Schema.optional(Schema.String),
})
export type FileItem = typeof FileItem.Type

export const SortBy = /* @__PURE__ */ Schema.Literals(["name", "modified", "size"])
export type SortBy = typeof SortBy.Type

/** The folders from the top down to `folder`, itself included. */
export const pathTo = (items: ReadonlyArray<FileItem>, folder: string | null): ReadonlyArray<FileItem> =>
	ancestry(new Map(items.map((item) => [item.id, item])), folder) ?? []

const ancestry = (byId: ReadonlyMap<string, FileItem>, folder: string | null) => {
	const out: Array<FileItem> = []
	const seen = new Set<string>()
	for (let id = folder; id !== null;) {
		const at = byId.get(id)
		if (at?.kind !== "folder" || seen.has(id)) return undefined
		seen.add(at.id)
		out.push(at)
		id = at.parent
	}
	return out.reverse()
}

/** Folders first, then by the field; names compare the way people count: "File 2" before "File 10". */
export const sortItems = (items: ReadonlyArray<FileItem>, by: SortBy, descending: boolean): ReadonlyArray<FileItem> => {
	const name = (a: FileItem, b: FileItem) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" })
	const field = (a: FileItem, b: FileItem) =>
		by === "size" ? (a.size ?? 0) - (b.size ?? 0) : by === "modified" ? (a.modified ?? "").localeCompare(b.modified ?? "") : name(a, b)
	return [...items].sort((a, b) => (a.kind !== b.kind ? (a.kind === "folder" ? -1 : 1) : (descending ? -1 : 1) * (field(a, b) || name(a, b))))
}

export const FileBrowserProps = /* @__PURE__ */ Schema.Struct({
	/** What the files are: "Team drive". */
	label: Schema.String,
	items: Schema.Array(FileItem),
	/** The open folder; the top when null or left out. The app keeps it and hears each change. */
	value: Schema.optional(Schema.NullOr(Schema.String)),
	/** Files can be opened but not changed. */
	readOnly: Schema.optional(Schema.Boolean),
	/** Starts the ids inside it, unique on the page; "files" by default. */
	id: Schema.optional(Schema.String),
	/** For sizes and counts; the browser's by default. */
	locale: Schema.optional(Schema.String),
})
export type FileBrowserProps = typeof FileBrowserProps.Type

export const FileBrowserEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** A folder was opened: its id, or null for the top. */
	RequestedChange: { value: Schema.NullOr(Schema.String) },
	/** A file was opened. */
	RequestedOpen: { id: Schema.String },
	/** A new name, trimmed and changed. */
	RequestedRename: { id: Schema.String, name: Schema.String },
	/** Items to move into a folder, or to the top when `to` is null. */
	RequestedMove: { ids: Schema.Array(Schema.String), to: Schema.NullOr(Schema.String) },
	/** Items to delete; a folder goes with what is in it, if the app says so. */
	RequestedDelete: { ids: Schema.Array(Schema.String) },
	/** New folder was pressed in this folder; the app picks the name. */
	RequestedCreateFolder: { parent: Schema.NullOr(Schema.String) },
})

export const FileBrowserMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	PressedKey: { key: Schema.String, shift: Schema.Boolean, mod: Schema.Boolean, alt: Schema.Boolean },
	Refreshed: {},
	Cleared: {},
	ClickedItem: { id: Schema.String, shift: Schema.Boolean, mod: Schema.Boolean },
	OpenedItem: { id: Schema.String },
	ClickedCrumb: { folder: Schema.NullOr(Schema.String) },
	ClickedSort: { by: SortBy },
	ClickedOpen: {},
	ClickedRename: {},
	UpdatedDraft: { name: Schema.String },
	PressedDraftKey: { key: Schema.String },
	BlurredDraft: {},
	PickedMoveTo: { to: Schema.String },
	ClickedDelete: {},
	ClickedNewFolder: {},
	StartedDrag: { id: Schema.String },
	/** The drop target under the pointer while dragging: a folder id, TOP, or null for none. */
	DraggedOver: { to: Schema.NullOr(Schema.String) },
	Dropped: { to: Schema.NullOr(Schema.String) },
})

export const bytes = (n: number | undefined, locale: string | undefined) =>
	n === undefined ? "—" : n < 1000 ? `${formatNumber(n, locale)} B` : n < 1e6 ? `${formatNumber(n / 1e3, locale, { maximumFractionDigits: 0 })} KB` : n < 1e9 ? `${formatNumber(n / 1e6, locale, { maximumFractionDigits: 1 })} MB` : `${formatNumber(n / 1e9, locale, { maximumFractionDigits: 1 })} GB`

export const visible = (props: FileBrowserProps, folder: string | null, sort: { readonly by: SortBy; readonly descending: boolean }) =>
	sortItems(props.items.filter((i) => i.parent === folder), sort.by, sort.descending)

/** The menu and drop targets obey the same rules. Walk up once, including for a deep
 * or malformed hierarchy. Never let a move turn a folder into its own ancestor. */
export const moveIds = (props: FileBrowserProps, selected: ReadonlyArray<string>, to: string | null) => {
	if (props.readOnly || !selected.length || to === (props.value ?? null)) return []
	const byId = new Map(props.items.map((item) => [item.id, item]))
	const path = ancestry(byId, to)
	if (!path || path.some((item) => selected.includes(item.id))) return []
	return selected.filter((id) => byId.get(id)?.parent === (props.value ?? null))
}

/** Build the index once for the whole menu, not once per folder. */
export const destinations = (props: FileBrowserProps, selected: ReadonlySet<string>) => {
	const index = new Map(props.items.map((item) => [item.id, item]))
	const folders = props.items.filter((item) => item.kind === "folder" && item.id !== props.value)
	return sortItems(folders, "name", false).flatMap(({ id }) => {
		const path = ancestry(index, id)
		return !path || path.some((f) => selected.has(f.id)) ? [] : [{ value: id, label: path.map((f) => f.name).join(" / ") }]
	})
}

const definition = /* @__PURE__ */ Component.define({
	name: "FileBrowser",
	props: FileBrowserProps,
	model: Schema.Struct({
		selected: Schema.Array(Schema.String),
		anchor: Schema.NullOr(Schema.String),
		active: Schema.NullOr(Schema.String),
		renaming: Schema.NullOr(Schema.String),
		/** The drop target being dragged over, so the view can mark it. */
		over: Schema.NullOr(Schema.String),
		draft: Schema.String,
		sort: Schema.Struct({ by: SortBy, descending: Schema.Boolean }),
	}),
	message: FileBrowserMessage,
	events: FileBrowserEvents,
	reads: { locale: localeSource, theme: themeSource },
})

export const FileBrowserLogic = /* @__PURE__ */ definition.logic({
	// the open folder is the app's: drawn from `value`, changed only by asking
	init: () => ({ selected: [], anchor: null, active: null, renaming: null, over: null, draft: "", sort: { by: "name", descending: false } }),
	onPropsChange: (p, before) => p.items !== before.items || p.value !== before.value || p.readOnly !== before.readOnly ? FileBrowserMessage.Refreshed() : undefined,
	update: {
		Refreshed: ($) => {
			const ids = new Set($.props.items.filter((item) => item.parent === ($.props.value ?? null)).map((item) => item.id))
			const keep = (id: string | null) => id !== null && ids.has(id) ? id : null
			return $.evolve({ selected: $.model.selected.filter((id) => ids.has(id)), anchor: keep($.model.anchor),
				active: keep($.model.active), renaming: $.props.readOnly ? null : keep($.model.renaming) })
		},
		Cleared: ($) => $.evolve({ selected: [], anchor: null }),
		ClickedItem: ($, { id, shift, mod }) => {
			const rows = visible($.props, $.props.value ?? null, $.model.sort).map((i) => i.id)
			if (!rows.includes(id)) return $.model
			if (shift && $.model.anchor !== null && rows.includes($.model.anchor)) {
				const a = rows.indexOf($.model.anchor)
				const b = rows.indexOf(id)
				return $.evolve({ selected: rows.slice(Math.min(a, b), Math.max(a, b) + 1), active: id })
			}
			if (mod) {
				const has = $.model.selected.includes(id)
				return $.evolve({ selected: has ? $.model.selected.filter((x) => x !== id) : [...$.model.selected, id], anchor: id, active: id })
			}
			return $.evolve({ selected: [id], anchor: id, active: id })
		},
		OpenedItem: ($, { id }) => {
			// a double-click in the rename field picks a word; it doesn't open the item
			if ($.model.renaming === id) return $.model
			const item = $.props.items.find((i) => i.id === id)
			if (item === undefined) return $.model
			if (item.kind === "file") return $.emit(FileBrowserEvents.RequestedOpen({ id }))
			return $.evolve({ selected: [], anchor: null, active: null, renaming: null }).emit(FileBrowserEvents.RequestedChange({ value: id }))
		},
		ClickedCrumb: ($, { folder }) =>
			$.evolve({ selected: [], anchor: null, active: null, renaming: null }).emit(FileBrowserEvents.RequestedChange({ value: folder })),
		ClickedSort: ($, { by }) => $.evolve({ sort: { by, descending: $.model.sort.by === by ? !$.model.sort.descending : by !== "name" } }),
		ClickedOpen: ($) => {
			const id = $.model.selected.length === 1 ? $.model.selected[0] ?? null : null
			if (id === null) return $.model
			const item = $.props.items.find((i) => i.id === id)
			if (item === undefined) return $.model
			if (item.kind === "file") return $.emit(FileBrowserEvents.RequestedOpen({ id }))
			return $.evolve({ selected: [], anchor: null, active: null }).emit(FileBrowserEvents.RequestedChange({ value: id }))
		},
		ClickedRename: ($) => {
			const id = $.model.selected.length === 1 ? $.model.selected[0] ?? null : null
			const item = id === null ? undefined : $.props.items.find((i) => i.id === id)
			if (item === undefined || $.props.readOnly === true) return $.model
			return $.evolve({ renaming: item.id, draft: item.name })
		},
		UpdatedDraft: ($, { name }) => $.evolve({ draft: name }),
		PressedDraftKey: ($, { key }) => {
			if (key === "Escape") return $.evolve({ renaming: null })
			if (key !== "Enter") return $.model
			const id = $.model.renaming
			const name = $.model.draft.trim()
			const item = $.props.items.find((i) => i.id === id)
			const next = $.evolve({ renaming: null })
			return $.props.readOnly || id === null || name === "" || item === undefined || name === item.name ? next : next.emit(FileBrowserEvents.RequestedRename({ id, name }))
		},
		BlurredDraft: ($) => {
			const id = $.model.renaming
			const name = $.model.draft.trim()
			const item = $.props.items.find((i) => i.id === id)
			const next = $.evolve({ renaming: null })
			return $.props.readOnly || id === null || name === "" || item === undefined || name === item.name ? next : next.emit(FileBrowserEvents.RequestedRename({ id, name }))
		},
		PickedMoveTo: ($, { to }) => {
			if ($.model.selected.length === 0 || to === "") return $.model
			const target = to === TOP ? null : to
			const ids = moveIds($.props, $.model.selected, target)
			return ids.length === 0 ? $.model : $.evolve({ selected: [] }).emit(FileBrowserEvents.RequestedMove({ ids, to: target }))
		},
		ClickedDelete: ($) => ($.model.selected.length === 0 || $.props.readOnly === true ? $.model : $.evolve({ selected: [] }).emit(FileBrowserEvents.RequestedDelete({ ids: $.model.selected }))),
		ClickedNewFolder: ($) => ($.props.readOnly === true ? $.model : $.emit(FileBrowserEvents.RequestedCreateFolder({ parent: $.props.value ?? null }))),
		StartedDrag: ($, { id }) => ($.model.selected.includes(id) ? $.model : $.evolve({ selected: [id], anchor: id, active: id })),
		DraggedOver: ($, { to }) => $.evolve({ over: to }),
		Dropped: ($, { to }) => {
			const ids = moveIds($.props, $.model.selected, to)
			return ids.length === 0 ? $.model : $.evolve({ selected: [] }).emit(FileBrowserEvents.RequestedMove({ ids, to }))
		},
		PressedKey: ($, { key, shift, mod, alt }) => {
			const rows = visible($.props, $.props.value ?? null, $.model.sort)
			const ids = rows.map((i) => i.id)
			const at = $.model.active === null ? -1 : ids.indexOf($.model.active)
			const go = (to: number) => {
				const id = ids[Math.max(0, Math.min(ids.length - 1, to))]
				if (id === undefined) return $.model
				if (shift) {
					const anchor = $.model.anchor ?? $.model.active ?? id
					const a = ids.indexOf(anchor)
					const b = ids.indexOf(id)
					return $.evolve({ active: id, anchor, selected: ids.slice(Math.min(a, b), Math.max(a, b) + 1) })
				}
				return $.evolve({ active: id, anchor: id, selected: [id] })
			}
			if (key === "ArrowDown") return go(at + 1)
			if ((key === "ArrowUp" && alt) || key === "Backspace") {
				// up a folder, with the one we came from picked
				const from = $.props.value ?? null
				if (from === null) return $.model
				const parent = $.props.items.find((i) => i.id === from)?.parent ?? null
				return $.evolve({ selected: [from], anchor: from, active: from, renaming: null }).emit(FileBrowserEvents.RequestedChange({ value: parent }))
			}
			if (key === "ArrowUp") return go(at === -1 ? 0 : at - 1)
			if (key === "Home") return go(0)
			if (key === "End") return go(ids.length - 1)
			if (key === "a" && mod) return $.evolve({ selected: ids })
			if (key === "Enter") {
				const item = rows.find((i) => i.id === $.model.active)
				if (item === undefined) return $.model
				if (item.kind === "file") return $.emit(FileBrowserEvents.RequestedOpen({ id: item.id }))
				return $.evolve({ selected: [], anchor: null, active: null, renaming: null }).emit(FileBrowserEvents.RequestedChange({ value: item.id }))
			}
			if (key === " " && $.model.active !== null) {
				const id = $.model.active
				return $.evolve({ selected: $.model.selected.includes(id) ? $.model.selected.filter((x) => x !== id) : [...$.model.selected, id], anchor: id })
			}
			if (key === "F2") {
				const id = $.model.active
				const item = id === null ? undefined : $.props.items.find((i) => i.id === id)
				if (item === undefined || $.props.readOnly === true) return $.model
				return $.evolve({ renaming: item.id, draft: item.name, selected: [item.id] })
			}
			if (key === "Delete") return $.model.selected.length === 0 || $.props.readOnly === true ? $.model : $.evolve({ selected: [] }).emit(FileBrowserEvents.RequestedDelete({ ids: $.model.selected }))
			if (key.length === 1 && !mod) {
				// a letter jumps to the next name starting with it, wrapping round
				const lower = key.toLocaleLowerCase()
				for (let step = 1; step <= ids.length; step++) {
					const i = (at + step) % ids.length
					if (rows[i]?.name.toLocaleLowerCase().startsWith(lower)) return go(i)
				}
			}
			return $.model
		},
	},
})
