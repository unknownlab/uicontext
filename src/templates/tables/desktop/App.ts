import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { formatValue, readValue, TITLE } from "../../../domain/RecordQuery.ts"
import { fieldRef, focusField } from "../../../native/Form.ts"
import { LayoutProvider } from "../../../native/Layout.ts"
import { themeOf, ThemeProvider } from "../../../native/Theme.ts"
import { DesktopButton } from "../../../native/desktop/Button.ts"
import { DesktopConfirmDialog, DesktopTrigger } from "../../../native/desktop/Dialog.ts"
import { DesktopPagination } from "../../../native/desktop/Pagination.ts"
import { DesktopSplitView } from "../../../native/desktop/SplitView.ts"
import { DesktopTable } from "../../../native/desktop/Table.ts"
import { DesktopField } from "../../../native/desktop/TextField.ts"
import { noun, TableName } from "../domain/Base.ts"
import { choiceText, editable, locked, Workbench, WorkbenchMessage as Msg, workbenchServices, workspace } from "../keyboard/Workbench.ts"

const Pane = UiSchema.TaggedEnum({ Resized: { width: Schema.Int }, Closed: {}, Hovered: { id: Schema.NullOr(Schema.String) } })
const pageSize = 10
const edit = focusField("records", "value")
const search = focusField("records", "search")
export const DesktopRecords = Native.component(Workbench, {
	message: Pane, model: Schema.Struct({ width: Schema.Int, open: Schema.Boolean, hovered: Schema.NullOr(Schema.String) }),
}).make({
	init: () => ({ width: 472, open: false, hovered: null }),
	update: {
		Resized: ($, { width }) => $.evolve({ width }),
		Hovered: ($, { id }) => $.evolve({ hovered: id }),
		Closed: ($) => locked($.model) ? $.model : $.evolve({ open: false }).run(search),
		Focused: ($) => $.evolve({ open: true }),
		OpenedLink: ($) => $.evolve({ open: true }),
		PressedNew: ($) => $.evolve({ open: true }).run(edit),
		Edited: ($) => $.evolve({ open: true }).run(edit),
		Refused: ($) => $.run(edit),
		Deleted: ($) => $.evolve({ open: false }).run(search),
	},
	view: (h, m) => {
		const t = themeOf(h)
		const { items, current, fields, field, index, removing, failed, ready, saved, grid, links } = workspace(h.queries, m)
		const disabled = locked(m)
		const page = Math.floor(index / pageSize) + 1
		const start = (page - 1) * pageSize
		const detailColumn = grid.grouped ?? fields.find((f) => f.key === (m.table === "Companies" ? "stage" : "role")) ?? fields[1]
		const row = { flexDirection: "row", gap: t.space.sm, flexWrap: "wrap" } as const
		const caption = { ...t.type.meta, color: t.color.muted }
		const label = { ...t.type.control, color: t.color.fg }
		const list = h.view.style({ flex: 1, gap: t.space.sm, padding: t.space.md }).children(
			h.view.style(row).children(
				TableName.literals.map((table) => DesktopButton(h, { label: table, disabled, onPress: Msg.PickedTable({ table }) }, { selected: table === m.table }).key(table)),
				DesktopButton(h, { label: `New ${noun[m.table][0]}`, tone: "primary", disabled: disabled || !ready, onPress: Msg.PressedNew() })),
			ready && h.view.style(row).children(
				DesktopButton(h, { label: `Next view: ${saved?.label ?? "Default"}`, disabled, onPress: Msg.NextView() }),
				current && DesktopButton(h, { label: m.selected.includes(current.id) ? "Deselect row" : "Select row", disabled, onPress: Msg.Selected({ extend: false }) }),
				m.anchor !== null && DesktopButton(h, { label: "Select range", disabled, onPress: Msg.Selected({ extend: true }) })),
			ready && DesktopField(h, { id: "records-search", label: "Find by name", placeholder: "Find by name", value: m.search, disabled,
				onChange: (text) => Msg.Searched({ text }), onSubmit: current && Msg.Edited({ key: TITLE }),
				onKey: (key) => {
					if (key === "Escape") return Msg.Searched({ text: "" })
					if (key === "ArrowDown" || key === "ArrowUp") return Msg.Moved({ by: key === "ArrowDown" ? 1 : -1 })
					if (key === "PageDown" || key === "PageUp") return Msg.Moved({ by: key === "PageDown" ? pageSize : -pageSize })
				} }).ref(fieldRef("records", "search")),
			failed ? DesktopButton(h, { label: "Retry", onPress: Msg.PressedRetry() }) : !ready ? h.text.style(caption).children("Loading…") :
				h.scroll.key(`page:${m.table}:${page}`).style({ flex: 1 }).children(DesktopTable(h, {
					label: m.table, rows: items.slice(start, start + pageSize), rowKey: (r) => r.id, empty: "No matching records",
					hovered: m.hovered, onHover: (id) => Pane.Hovered({ id }),
					sort: { key: m.sort.key, descending: m.sort.direction === "desc" }, sortable: disabled ? [] : fields.map((f) => f.key),
					onSort: (key, descending) => Msg.Sorted({ sort: { key, direction: descending ? "desc" : "asc" } }),
					columns: [{ key: TITLE, heading: "Name", rowHeader: true, width: 236,
						cell: (r) => DesktopButton(h, { label: m.selected.includes(r.id) ? `✓ ${r.title}` : r.title, disabled, emphasis: current?.id === r.id ? "soft" : "ghost", onPress: Msg.Focused({ id: r.id }) },
							{ selected: current?.id === r.id }).style({ justifyContent: "flex-start" }) },
						...(detailColumn ? [{ key: detailColumn.key, heading: detailColumn.label, cell: (r: typeof items[number]) => formatValue(detailColumn, readValue(r, detailColumn.key)) }] : [])],
				})),
			ready && DesktopPagination(h, { page, pageSize, total: items.length, disabled, onPage: (n) => Msg.Moved({ by: (n - 1) * pageSize - index }) }),
		)
		const detail = h.scroll.key(m.editor ? "editor" : `detail:${current?.id ?? ""}`).style({ flex: 1 })
			.keyboardShouldPersistTaps("handled").contentContainerStyle({ gap: t.space.md, padding: t.space.lg }).children(
			h.view.style({ ...row, alignItems: "center", justifyContent: "space-between" }).children(
				h.text.prop("role", "heading").style({ ...label, flexShrink: 1 }).children(m.editor?.id === null ? `New ${noun[m.table][0]}` : current?.title ?? "Select a record"),
				!m.editor && current && DesktopTrigger(h, { props: { id: "delete-record", label: m.selected.length ? `Delete selected (${m.selected.length})` : "Delete record", open: m.deleting !== null }, onEmit: () => Msg.PressedDelete() }),
			),
			!m.editor && links.map((link) => DesktopButton(h, { label: `Open ${link.label}`, disabled, onPress: Msg.OpenedLink({ id: link.id }) }).key(link.id)),
			m.editor ? h.view.key("edit").style({ gap: t.space.sm }).children(
				h.text.style(caption).children(field?.label ?? m.editor.key),
				DesktopField(h, { id: "records-value", value: m.editor.text, label: field?.label ?? m.editor.key, disabled: m.busy,
					invalid: !!m.error, onChange: (text) => Msg.Typed({ text }), onSubmit: Msg.Submitted(), onKey: (key) => key === "Escape" ? Msg.Canceled() : undefined }).ref(fieldRef("records", "value")),
				field?.options && h.text.style(caption).children(choiceText(field)),
				m.error !== null && h.text.prop("role", "alert").style({ ...t.type.meta, color: t.color.danger }).children(m.error),
				h.view.style(row).children(DesktopButton(h, { label: "Cancel", disabled: m.busy, onPress: Msg.Canceled() }),
					DesktopButton(h, { label: "Save", tone: "primary", busy: m.busy, onPress: Msg.Submitted() })),
			) : current && fields.map((f) => {
				const text = formatValue(f, readValue(current, f.key)) || "—"
				return h.view.key(f.key).style({ gap: t.space.xs }).children(h.text.style(caption).children(f.label),
					editable(f, current) ? DesktopButton(h, { label: text, accessibilityLabel: `Edit ${f.label}: ${text}`, disabled, emphasis: "ghost", onPress: Msg.Edited({ key: f.key }) })
						.style({ justifyContent: "flex-start" }) : h.text.style(label).children(text))
			}),
		)
		return h.view.style({ flex: 1, backgroundColor: t.color.panel }).children(
			DesktopSplitView(h, { list, detail, open: m.open, listLabel: m.table, backLabel: m.table, detailLabel: "Record", onBack: m.editor ? Msg.Canceled() : Pane.Closed(),
				listWidth: m.width, onResize: (width) => Pane.Resized({ width }) }),
			DesktopConfirmDialog(h, { key: "delete-record", title: `Delete ${removing ?? "record"}?`, description: "This also removes its links.", open: m.deleting !== null,
				confirmLabel: "Delete", confirmDisabled: m.busy || !removing, onConfirm: Msg.ConfirmedDelete(), onCancel: Msg.Canceled() }),
		)
	},
})

export const TablesDesktop = Native.component({ name: "TablesDesktop", model: Schema.Null, message: Schema.Never }).make({
	init: () => null, update: ($) => $.model,
	view: (h) => ThemeProvider(h, { view: () => LayoutProvider(h, { view: () => DesktopRecords(h, {}) }) }),
}).pipe(Component.provide(workbenchServices))
