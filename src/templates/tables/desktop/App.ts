import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { initials } from "../../../domain/Format.ts"
import type { Item, Property } from "../../../domain/Record.ts"
import { formatValue, readValue, TITLE } from "../../../domain/RecordQuery.ts"
import { fieldRef, focusField } from "../../../native/Form.ts"
import { LayoutProvider, WithLayout } from "../../../native/Layout.ts"
import { themeOf, ThemeProvider } from "../../../native/Theme.ts"
import { DesktopBadge } from "../../../native/desktop/Badge.ts"
import { DesktopButton } from "../../../native/desktop/Button.ts"
import { DesktopConfirmDialog, DesktopTrigger } from "../../../native/desktop/Dialog.ts"
import { DesktopPagination } from "../../../native/desktop/Pagination.ts"
import { DesktopSplitView } from "../../../native/desktop/SplitView.ts"
import { DesktopBoard, DesktopSelectionCell, DesktopTable } from "../../../native/desktop/Table.ts"
import { DesktopField } from "../../../native/desktop/TextField.ts"
import { noun, TableName } from "../domain/Base.ts"
import { editable, locked, Workbench, WorkbenchMessage as Msg, workbenchServices, workspace } from "../keyboard/Workbench.ts"

const Pane = UiSchema.TaggedEnum({
	Resized: { width: Schema.Int }, Closed: {}, Hovered: { id: Schema.NullOr(Schema.String) },
	Filters: {}, Fields: {}, Column: { key: Schema.String },
})
const pageSize = 50
const edit = focusField("records", "value")
const search = focusField("records", "search")
const reset = { open: false, filters: false, columns: false, hovered: null, hidden: [] }
const tone = (value: string) => {
	switch (value) {
		case "won": return "success"
		case "lost": return "danger"
		case "proposal": return "accent"
		case "negotiation": return "warning"
		case "qualified": return "info"
		default: return "neutral"
	}
}
export const DesktopRecords = Native.component(Workbench, {
	message: Pane, model: Schema.Struct({ width: Schema.Int, open: Schema.Boolean, hovered: Schema.NullOr(Schema.String),
		filters: Schema.Boolean, columns: Schema.Boolean, hidden: Schema.Array(Schema.String) }),
}).make({
	init: () => ({ ...reset, width: 720 }),
	update: {
		Resized: ($, { width }) => $.evolve({ width }),
		Hovered: ($, { id }) => $.evolve({ hovered: id }),
		Closed: ($) => locked($.model) ? $.model : $.evolve({ open: false }).run(search),
		Filters: ($) => $.evolve({ filters: !$.model.filters, columns: false }),
		Fields: ($) => $.evolve({ columns: !$.model.columns, filters: false }),
		Column: ($, { key }) => $.evolve({ hidden: $.model.hidden.includes(key) ? $.model.hidden.filter((k) => k !== key) : [...$.model.hidden, key] }),
		PickedView: ($) => $.evolve(reset),
		PickedTable: ($) => $.evolve(reset),
		Searched: ($) => $.evolve({ open: false }),
		Filtered: ($) => $.evolve({ open: false, filters: false }),
		Focused: ($) => $.evolve({ open: true, columns: false, filters: false }),
		OpenedLink: ($) => $.evolve({ ...reset, open: true }),
		PressedNew: ($) => $.evolve({ open: true }).run(edit),
		Edited: ($) => $.evolve({ open: true }).run(edit),
		Refused: ($) => $.run(edit),
		Canceled: ($) => $.model.editor?.id === null && !$.model.busy ? $.evolve({ open: false }).run(search) : $.model,
		Deleted: ($) => $.evolve({ open: false }).run(search),
	},
	view: (h, m) => {
		const t = themeOf(h)
		const { items, records, current, fields, field, index, removing, failed, ready, views, saved, grid, links } = workspace(h.queries, m)
		const disabled = locked(m)
		const page = Math.floor(index / pageSize) + 1
		const start = (page - 1) * pageSize
		const row = { flexDirection: "row", alignItems: "center", gap: t.space.sm, flexWrap: "wrap" } as const
		const line = { borderBottomWidth: t.stroke.hairline, borderColor: t.color.line }
		const caption = { ...t.type.meta, color: t.color.muted }
		const label = { ...t.type.control, color: t.color.fg }
		const bar = { ...row, ...line, paddingHorizontal: t.space.md, paddingVertical: t.space.sm }
		const options = views.filter((v) => v.view.layout !== "form")
		const active = saved ?? options[0]
		const board = saved?.view.layout === "board"
		const filter = fields.find((f) => f.key === (m.table === "Companies" ? "stage" : "owner"))
		const selected = filter?.options?.find((o) => o.value === m.filter?.value)
		const title = (r: Item) => DesktopButton(h, { label: r.title, disabled, emphasis: "ghost", onPress: Msg.Focused({ id: r.id }) },
			{ selected: m.open && current?.id === r.id }).style({ justifyContent: "flex-start", paddingHorizontal: 0 })
		const cell = (r: Item, f: Property) => {
			const value = readValue(r, f.key)
			const text = formatValue(f, value) || "—"
			if (f.key === "stage") return DesktopBadge(h, { label: text, tone: tone(String(value)), dot: true, pill: true })
			if (f.kind === "person" && value) return h.view.style({ ...row, flexWrap: "nowrap" }).children(
				DesktopBadge(h, { label: initials(text), pill: true, tone: value === "iris" ? "warning" : value === "theo" ? "info" : "neutral" }),
				h.text.prop("numberOfLines", 1).style({ ...t.type.body, flexShrink: 1, color: t.color.fg }).children(text))
			return text
		}
		const tables = TableName.literals.map((table) => DesktopButton(h, { label: table, disabled, emphasis: table === m.table ? "soft" : "ghost",
			onPress: Msg.PickedTable({ table }) }, { selected: table === m.table }).key(table).style({ justifyContent: "flex-start" }))
		const tabs = options.map((v) => DesktopButton(h, { label: v.label, disabled, emphasis: v.id === active?.id ? "soft" : "ghost", onPress: Msg.PickedView({ id: v.id }) },
			{ selected: v.id === active?.id }).key(v.id).style({ justifyContent: "flex-start" }))
		const list = WithLayout(h, { view: ({ width }) => {
			const sidebar = width >= 820 && !m.open
			return h.view.style({ flex: 1, flexDirection: "row" }).children(
				sidebar && h.scroll.style({ width: 206, flexGrow: 0, backgroundColor: t.color.app, borderRightWidth: t.stroke.hairline, borderColor: t.color.line })
					.contentContainerStyle({ padding: t.space.md, gap: t.space.xs }).children(
						h.view.style({ ...row, padding: t.space.sm }).children(DesktopBadge(h, { label: "F", emphasis: "solid" }),
							h.text.prop("role", "heading").style(label).children("Fieldnotes")),
						h.text.style({ ...caption, padding: t.space.sm }).children("Tables"), tables,
						h.text.style({ ...caption, padding: t.space.sm, marginTop: t.space.md }).children(`${m.table} views`), tabs),
				h.view.style({ flex: 1, minWidth: 0 }).children(
					h.view.style(bar).children(sidebar ? h.text.style(caption).children(`${m.table}   /`) : tables,
						sidebar && h.text.prop("role", "heading").style(label).children(active?.label ?? m.table),
						h.view.style({ flex: 1 }),
						DesktopButton(h, { label: `New ${noun[m.table][0]}`, tone: "primary", disabled: disabled || !ready, onPress: Msg.PressedNew() })),
					!sidebar && ready && h.view.style(bar).children(tabs),
					ready && h.view.style(bar).children(
						h.view.style({ flexGrow: 1, flexBasis: 154, maxWidth: 300 }).children(DesktopField(h, { id: "records-search", label: "Find by name", placeholder: "Find by name", value: m.search, disabled,
							onChange: (text) => Msg.Searched({ text }), onSubmit: current && Msg.Focused({ id: current.id }),
							onKey: (key) => {
								if (key === "Escape") return Msg.Searched({ text: "" })
								if (key === "ArrowDown" || key === "ArrowUp") return Msg.Moved({ by: key === "ArrowDown" ? 1 : -1 })
								if (key === "PageDown" || key === "PageUp") return Msg.Moved({ by: key === "PageDown" ? pageSize : -pageSize })
							} }).ref(fieldRef("records", "search"))),
						filter && DesktopButton(h, { label: selected ? `${filter.label}: ${selected.label}` : "Filter", emphasis: selected || m.filters ? "soft" : "ghost", disabled, onPress: Pane.Filters() }, { selected: !!selected || m.filters }),
						!board && DesktopButton(h, { label: "Fields", emphasis: m.columns ? "soft" : "ghost", disabled, onPress: Pane.Fields() }, { selected: m.columns }),
						h.view.style({ flex: 1 }), h.text.style(caption).children(`${items.length} ${items.length === 1 ? "record" : "records"}`)),
					m.filters && filter && h.view.style(bar).children(h.text.style(caption).children(filter.label),
						[{ value: "", label: "All" }, ...filter.options ?? []].map((o) => DesktopButton(h, { label: o.label, disabled,
							emphasis: "ghost", onPress: Msg.Filtered({ key: filter.key, value: o.value }) }, { selected: (m.filter?.value ?? "") === o.value }).key(o.value || "all"))),
					m.columns && h.view.style(bar).children(grid.columns.slice(1).map(({ property: f }) => DesktopButton(h, { label: f.label, accessibilityLabel: `${m.hidden.includes(f.key) ? "Show" : "Hide"} ${f.label}`, emphasis: m.hidden.includes(f.key) ? "ghost" : "soft",
						onPress: Pane.Column({ key: f.key }) }, { selected: !m.hidden.includes(f.key) }).key(f.key))),
					m.selected.length > 0 && h.view.style(bar).children(h.text.style(label).children(`${m.selected.length} selected`),
						m.anchor !== null && DesktopButton(h, { label: "Select range", disabled, onPress: Msg.Selected({ extend: true }) }),
						DesktopTrigger(h, { props: { id: "delete-selection", label: "Delete selected", open: m.deleting !== null }, onEmit: () => Msg.PressedDelete() })),
					failed ? DesktopButton(h, { label: "Retry", onPress: Msg.PressedRetry() }) : !ready ? h.text.style(caption).children("Loading…") :
					!items.length ? h.view.style({ padding: t.space.lg, gap: t.space.sm, alignItems: "center" }).children(
						h.text.style(label).children("No matching records"),
						active && DesktopButton(h, { label: "Reset search and filter", onPress: Msg.PickedView({ id: active.id }) })) :
					board ? DesktopBoard(h, {
						groups: grid.entries.flatMap((e) => e._tag === "Group" ? [e.group] : []), rowKey: (r) => r.id,
						card: (r) => h.view.style({ gap: t.space.xs }).children(title(r), fields.filter((f) => ["role", "arr", "owner"].includes(f.key) && f.key !== grid.grouped?.key)
							.map((f) => h.text.key(f.key).style(caption).children(formatValue(f, readValue(r, f.key))))),
					}) : h.scroll.key(`page:${m.table}:${page}`).style({ flex: 1 }).children(DesktopTable(h, {
						label: m.table, rows: items.slice(start, start + pageSize), rowKey: (r) => r.id, empty: "No matching records", alignHeadings: true,
						hovered: m.hovered, onHover: (id) => Pane.Hovered({ id }),
						sort: { key: m.sort.key, descending: m.sort.direction === "desc" }, sortable: disabled ? [] : fields.map((f) => f.key),
						onSort: (key, descending) => Msg.Sorted({ sort: { key, direction: descending ? "desc" : "asc" } }),
						columns: [{ key: "select", heading: "Select", width: 54,
							headingView: DesktopSelectionCell(h, { label: "Select all records", disabled, checked: m.selected.length === items.length,
								indeterminate: m.selected.length > 0 && m.selected.length < items.length, onToggle: Msg.ToggledAll() }),
							cell: (r) => DesktopSelectionCell(h, { label: `Select ${r.title}`, disabled, checked: m.selected.includes(r.id), onToggle: Msg.ToggledRow({ id: r.id }) }) },
							{ key: TITLE, heading: m.table === "Companies" ? "Company" : "Contact", rowHeader: true, width: 204, cell: title },
							...grid.columns.slice(1).filter((c) => !m.hidden.includes(c.key)).map(({ key, property, width }) => ({ key, heading: property.label,
								width: property.kind === "person" ? 198 : Math.max(128, width), numeric: property.kind === "number", nowrap: true, cell: (r: Item) => cell(r, property) }))],
					})),
					!board && items.length > pageSize && DesktopPagination(h, { page, pageSize, total: items.length, disabled, onPage: (n) => Msg.Moved({ by: (n - 1) * pageSize - index }) }),
					ready && h.view.style(bar).children(h.text.style(caption).children(`${items.length} of ${records.length} ${noun[m.table][1]}`),
						current && h.text.style(caption).children(`·  ${current.title}`)),
				),
			)
		} })
		const detail = h.scroll.key(m.editor ? "editor" : `detail:${current?.id ?? ""}`).style({ flex: 1 })
			.keyboardShouldPersistTaps("handled").contentContainerStyle({ gap: t.space.md, padding: t.space.lg }).children(
			h.view.style({ ...row, justifyContent: "space-between" }).children(
				h.text.prop("role", "heading").style({ ...label, flexShrink: 1 }).children(m.editor?.id === null ? `New ${noun[m.table][0]}` : current?.title ?? "Select a record"),
				!m.editor && DesktopButton(h, { label: "Close", disabled, onPress: Pane.Closed() })),
			!m.editor && links.map((link) => DesktopButton(h, { label: `Open ${link.label}`, disabled, onPress: Msg.OpenedLink({ id: link.id }) }).key(link.id)),
			m.editor ? h.view.key("edit").style({ gap: t.space.sm }).children(
				h.text.style(caption).children(field?.label ?? m.editor.key),
				DesktopField(h, { id: "records-value", value: m.editor.text, label: field?.label ?? m.editor.key, disabled: m.busy,
					invalid: !!m.error, onChange: (text) => Msg.Typed({ text }), onSubmit: Msg.Submitted(), onKey: (key) => key === "Escape" ? Msg.Canceled() : undefined }).ref(fieldRef("records", "value")),
				field?.options && h.view.style(row).children(field.options.map((o) => DesktopButton(h, { label: o.label, emphasis: m.editor?.text === o.label ? "soft" : "ghost", disabled: m.busy,
					onPress: Msg.Typed({ text: o.label }) }, { selected: m.editor?.text === o.label }).key(o.value))),
				m.error !== null && h.text.prop("role", "alert").style({ ...t.type.meta, color: t.color.danger }).children(m.error),
				h.view.style(row).children(DesktopButton(h, { label: "Cancel", disabled: m.busy, onPress: Msg.Canceled() }),
					DesktopButton(h, { label: "Save", tone: "primary", busy: m.busy, onPress: Msg.Submitted() })),
			) : current && fields.map((f) => {
				const text = formatValue(f, readValue(current, f.key)) || "—"
				return h.view.key(f.key).style({ ...line, gap: t.space.xs, paddingBottom: t.space.sm }).children(h.text.style(caption).children(f.label),
					editable(f, current) ? DesktopButton(h, { label: text, accessibilityLabel: `Edit ${f.label}: ${text}`, disabled, emphasis: "ghost", onPress: Msg.Edited({ key: f.key }) })
						.style({ justifyContent: "flex-start", paddingHorizontal: 0 }) : h.text.style(label).children(text))
			}),
			!m.editor && current && !m.selected.length && DesktopTrigger(h, { props: { id: "delete-record", label: "Delete record", open: m.deleting !== null }, onEmit: () => Msg.PressedDelete() }),
		)
		return h.view.style({ flex: 1, backgroundColor: t.color.panel }).children(
			DesktopSplitView(h, { list, detail, open: m.open, collapseClosed: true, listLabel: m.table, backLabel: m.table, detailLabel: "Record", onBack: m.editor ? Msg.Canceled() : Pane.Closed(),
				listWidth: m.width, onResize: (width) => Pane.Resized({ width }) }),
			DesktopConfirmDialog(h, { key: m.selected.length ? "delete-selection" : "delete-record", title: `Delete ${removing ?? "record"}?`, description: "This also removes its links.", open: m.deleting !== null,
				confirmLabel: "Delete", confirmDisabled: m.busy || !removing, onConfirm: Msg.ConfirmedDelete(), onCancel: Msg.Canceled() }),
		)
	},
})

export const TablesDesktop = Native.component({ name: "TablesDesktop", model: Schema.Null, message: Schema.Never }).make({
	init: () => null, update: ($) => $.model,
	view: (h) => ThemeProvider(h, { view: () => LayoutProvider(h, { view: () => DesktopRecords(h, {}) }) }),
}).pipe(Component.provide(workbenchServices))
