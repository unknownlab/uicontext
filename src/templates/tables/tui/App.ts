import { OpenTui, OpenTuiCommand, OpenTuiSubscription } from "@effect/ui-opentui"
import { Schema } from "effect"
import { Component, Mount, UiSchema } from "effect/ui"
import { formatValue, readValue, TITLE } from "../../../domain/RecordQuery.ts"
import { Measure } from "../../../tui/Measure.ts"
import { Table } from "../../../tui/Table.ts"
import { hints, tone, windowAround } from "../../../tui/tone.ts"
import { choiceText, editable, locked, Workbench, WorkbenchMessage as Msg, workbenchServices, workspace } from "../keyboard/Workbench.ts"

const Terminal = UiSchema.TaggedEnum({
	Measured: { width: Schema.Int, height: Schema.Int }, Search: { active: Schema.Boolean }, PickedField: { key: Schema.String }, Quit: {},
})
const model = Schema.Struct({ width: Schema.Int, height: Schema.Int, searching: Schema.Boolean, key: Schema.String })
const visible = (height: number) => Math.max(1, height - 1)
const keys = hints([["↑↓", "row"], ["←→", "field"], ["↵", "edit"], ["/", "find"], ["s", "sort"], ["v", "view"], ["x", "select"], ["r", "range"], ["o", "first link"], ["Tab", "table"], ["n", "new"], ["Del", "delete"], ["q", "quit"]])

export const TerminalRecords = OpenTui.component(Workbench, { message: Terminal, model }).make({
	init: () => ({ width: 60, height: 10, searching: false, key: TITLE }),
	update: {
		Measured: ($, { width, height }) => $.model.width === width && $.model.height === height ? $.model : $.evolve({ width, height }),
		Search: ($, { active }) => $.evolve({ searching: active }),
		PickedField: ($, { key }) => $.evolve({ key }),
		PickedTable: ($) => $.evolve({ key: TITLE }),
		NextView: ($) => $.evolve({ key: TITLE }),
		OpenedLink: ($) => $.evolve({ key: TITLE }),
		Quit: ($) => $.run(OpenTuiCommand.quit()),
	},
	subscriptions: ({ model: m, queries }) => {
		const { fields, failed, ready, links } = workspace(queries, m)
		const i = Math.max(0, fields.findIndex((f) => f.key === m.key))
		return [OpenTuiSubscription.onKeyPress<typeof Msg.Type | typeof Terminal.Type>((e) => {
			if (e.defaultPrevented || e.ctrl || e.meta || e.option || m.busy) return
			const key = e.key
			if (e.repeat && !["up", "down", "left", "right", "pageup", "pagedown"].includes(key)) return
			// While editing, leave text, selection, and cursor movement to the real input.
			if (m.searching) return key === "escape" || key === "return" ? Terminal.Search({ active: false }) : undefined
			if (m.editor) return key === "escape" ? Msg.Canceled() : key === "return" ? Msg.Submitted() : undefined
			if (m.deleting !== null) return key === "escape" || key === "n" ? Msg.Canceled() : key === "y" ? Msg.ConfirmedDelete() : undefined
			if (key === "q") return Terminal.Quit()
			if (failed && key === "r") return Msg.PressedRetry()
			if (key === "tab") return Msg.PickedTable({ table: m.table === "Companies" ? "Contacts" : "Companies" })
			if (!ready) return
			if (key === "escape") return Msg.Searched({ text: "" })
			if (e.sequence === "/") return Terminal.Search({ active: true })
			if (key === "down" || key === "up") return Msg.Moved({ by: key === "down" ? 1 : -1 })
			if (key === "pagedown" || key === "pageup") return Msg.Moved({ by: (key === "pagedown" ? 1 : -1) * visible(m.height) })
			if (key === "right" || key === "left") return Terminal.PickedField({ key: fields[(i + (key === "right" ? 1 : -1) + fields.length) % fields.length]?.key ?? TITLE })
			if (key === "v") return Msg.NextView()
			if (key === "o" && links[0]) return Msg.OpenedLink({ id: links[0].id })
			if (key === "x" || key === "r") return Msg.Selected({ extend: key === "r" })
			if (key === "s") return Msg.Sorted({ sort: { key: m.key, direction: m.sort.key === m.key && m.sort.direction === "asc" ? "desc" : "asc" } })
			if (key === "n") return Msg.PressedNew()
			if (key === "return") return Msg.Edited({ key: m.key })
			if (key === "delete") return Msg.PressedDelete()
		}, { preventDefault: true })]
	},
	view: (h, m) => {
		const { fields, field, items, index, current, failed, ready, removing, saved, grid } = workspace(h.queries, m)
		const active = fields.find((f) => f.key === m.key) ?? fields[0]
		const count = visible(m.height)
		const { start } = windowAround(items.length, index, count)
		const nameWidth = m.width < 32 ? m.width : Math.floor(m.width / 2)
		const other = active?.key === TITLE ? grid.grouped ?? fields[1] : active
		const selected = new Set(m.selected)
		const draft = m.editor
		const status = m.busy ? "Saving…" : m.deleting !== null ? `Delete ${removing ?? "record"}?  y yes   n cancel` :
			draft ? `${draft.id === null ? "New record" : field?.label ?? draft.key}   ↵ save   Esc cancel` : m.searching ? "Find by name   ↵ done" :
				failed ? "Unable to read records.  r retry" : !ready ? "Loading…" : keys
		return h.box.style({ width: "100%", height: "100%", flexDirection: "column" }).children(
			h.text.style({ fg: tone.accent, wrapMode: "none", truncate: true }).children(`${m.table}  ${current ? index + 1 : 0}/${items.length}  ${fields.find((f) => f.key === m.sort.key)?.label ?? m.sort.key} ${m.sort.direction === "asc" ? "↑" : "↓"}  ${saved?.label ?? ""} ${selected.size ? `${selected.size} selected` : ""} ${m.search}`),
			h.box.style({ flexGrow: 1, flexBasis: 0, minHeight: 0, overflow: "hidden" }).onMount(Measure({}).pipe(Mount.map(Terminal.Measured))).children(
				ready && Table(h, { rows: items, rowKey: (r) => r.id, visible: count, offset: start, active: current?.id, empty: "No matching records",
					onSelect: locked(m) ? undefined : (r) => Msg.Focused({ id: r.id }), narrow: m.width < 32,
					columns: [{ key: TITLE, heading: "Name", cell: (r) => selected.has(r.id) ? `✓ ${r.title}` : r.title, width: nameWidth },
						...(other ? [{ key: other.key, heading: other.label, width: Math.max(1, m.width - nameWidth - 1), optional: true,
							cell: (r: typeof items[number]) => formatValue(other, readValue(r, other.key)) }] : [])] })),
			active && current && h.text.style({ fg: tone.fg, wrapMode: "none", truncate: true }).children(`${active.label}${editable(active, current) ? "" : " (read only)"}: ${formatValue(active, readValue(current, active.key))}`),
			draft && field?.options && h.text.style({ fg: tone.muted }).children(choiceText(field) ?? ""),
			m.error !== null && h.text.style({ fg: tone.danger }).children(m.error),
			h.text.style({ fg: m.deleting !== null ? tone.danger : tone.muted }).children(status),
			!m.busy && (draft || m.searching) && h.input.key(draft ? "value" : "filter").focused(true).value(draft?.text ?? m.search)
				.on("input", ({ value }) => draft ? Msg.Typed({ text: value }) : Msg.Searched({ text: value })),
		)
	},
})

export const TablesTerminal = TerminalRecords.pipe(Component.provide(workbenchServices))
