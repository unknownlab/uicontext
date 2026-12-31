import type * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { ContextMenuState, contextMenuClosed } from "../../src/Menu.core.ts"
import type { DesktopSplitView } from "../../src/native/desktop/SplitView.ts"
import type { Tabs } from "../../src/native/Tabs.ts"
import type { Breadcrumbs } from "../../src/native/Breadcrumbs.ts"
import type { Pagination } from "../../src/native/Pagination.ts"
import type { CommandMenu } from "../../src/native/CommandMenu.ts"
import type { Menu } from "../../src/native/Menu.ts"
import type { Slider } from "../../src/native/Slider.ts"
import type { RepeatingFields } from "../../src/native/RepeatingFields.ts"
import type { Autocomplete } from "../../src/native/Autocomplete.ts"
import type { Combobox } from "../../src/native/Picker.ts"
import type { DatePicker } from "../../src/native/DatePicker.ts"
import type { DateRangePicker } from "../../src/native/DateRangePicker.ts"
import type { TimePicker } from "../../src/native/TimePicker.ts"
import type { ConfirmDialogOptions } from "../../src/native/Dialog.ts"
import type { DesktopDatePicker } from "../../src/native/desktop/DatePicker.ts"
import type { DesktopDateRangePicker } from "../../src/native/desktop/DateRangePicker.ts"
import type { DesktopTimePicker } from "../../src/native/desktop/TimePicker.ts"
import type { ContextMenu } from "../../src/native/ContextMenu.ts"
import type { DesktopPopover } from "../../src/native/desktop/Popover.ts"
import type { DataGrid } from "../../src/native/DataGrid.ts"
import type { Demo } from "./catalog.ts"
import { Plan, plan, orders, priorities, queue, related, tasks, review, reviewers, schedule, sorted, teams, today } from "./tasks.ts"
import { dataGrid, Grid, grid } from "./grid.ts"
import type { Msg as Messages, Views } from "./gallery.ts"

export const Scene = Schema.Struct({ plan: Plan, page: Schema.Int, overlay: Schema.Boolean, deleted: Schema.Boolean, context: ContextMenuState, width: Schema.Int, grid: Grid })
type Scene = typeof Scene.Type
export const scene = (): Scene => ({ plan: plan(), page: 1, overlay: false, deleted: false, context: contextMenuClosed, width: 300, grid: grid() })
type Message = typeof Messages.Type
type Child = Exclude<Native.NoTextInput<Message>, readonly unknown[]>
export interface Scenes {
	split: typeof DesktopSplitView
	tabs: typeof Tabs; crumbs: typeof Breadcrumbs; pagination: typeof Pagination; palette: typeof CommandMenu; menu: typeof Menu
	slider: typeof Slider; repeating: typeof RepeatingFields; autocomplete: typeof Autocomplete; combo: typeof Combobox
	date: typeof DatePicker | typeof DesktopDatePicker; range: typeof DateRangePicker | typeof DesktopDateRangePicker; time: typeof TimePicker | typeof DesktopTimePicker; confirm: (h: Native.H<Message>, props: ConfirmDialogOptions<Message>) => Child
	context: typeof ContextMenu; popover: typeof DesktopPopover; grid: typeof DataGrid
	trigger: (h: Native.H<Message>, props: { id: string; label: string; open: boolean }, press: Message) => Child
	reply?: (h: Native.H<Message>) => Native.NoTextInput<Message>
	app?: (h: Native.H<Message>, id: string) => Native.NoTextInput<Message>
}
export function render(Msg: typeof Messages, h: Native.H<Message>, id: Demo["id"], s: Scene, choice: string, v: Views, items: Demo[], text: (value: string) => Child): Native.NoTextInput<Message> {
	const change = (patch: Partial<Scene>) => Msg.Scene({ scene: { ...s, ...patch } })
	const update = (patch: Partial<Plan>) => change({ plan: { ...s.plan, ...patch } })
	const choose = (choice: string): Message => Msg.Choose({ choice })
	const p = s.plan
	const slider = () => v.slider(h, { label: "Review minutes", value: p.minutes, min: 5, max: 60, step: 5, onMove: (minutes: number) => update({ minutes }) })
	switch (id) {
		case "composer": return v.reply?.(h)
		case "command-menu": return h.view.style({ height: 340 }).children(v.palette(h, { props: { trigger: "Find a demo", commands: items.filter((item) => item.id !== id).map((item) => ({ id: item.id, label: item.title, group: item.category })) }, onEmit: (e) => e._tag === "RequestedCommand" ? Msg.Open({ id: e.id }) : undefined }))
		case "split-view": {
			const { current, next } = related(choice)
			return h.view.style({ height: 250 }).children(v.split(h, {
				open: !!current, listLabel: "Tasks", detailLabel: "Task", backLabel: "Tasks", onBack: choose(""),
				listWidth: s.width, onResize: (width) => change({ width }),
				list: h.view.style({ gap: 8 }).children(...tasks.map((row) => v.button(h, { label: row.title, onPress: choose(row.id) }).key(row.id))),
				detail: current && next ? [text(`${current.id} · ${current.title} · ${current.status}`), v.button(h, { label: `Related: ${next.title}`, onPress: choose(next.id) })] : text("Select a task"),
			}))
		}
		case "tabs": {
			const q = queue(choice, s.page, choose, (page) => change({ page }))
			return [v.crumbs(h, { props: { trail: q.trail }, onEmit: ({ id }) => choose(id) }), v.tabs(h, { ...q.tabs, panel: () => text(q.text) }), v.pagination(h, q.page)]
		}
		case "menu": return [v.menu(h, { props: { label: "Sort tasks", entries: orders }, onEmit: (e) => e._tag === "RequestedPick" ? choose(e.value) : undefined }), text(`Order: ${choice || "ID"}`), ...sorted(choice).map(text)]
		case "autocomplete": return [v.autocomplete(h, { props: { label: "Team", value: choice, suggestions: teams }, onEmit: ({ value }) => choose(value) }), text(`Assigned to: ${choice || "Nobody"}`)]
		case "slider": return [slider(), text(`${p.minutes} minutes`)]
		case "repeating-fields": {
			const rows = (id: string, name?: string, to?: number) => change({ plan: reviewers(p, id, name, to) })
			return [v.combo(h, { props: { name: "Priority", selected: p.priority, options: priorities, empty: { value: "", label: "Choose priority", glyph: { _tag: "Text", text: "?" } } }, onEmit: ({ value }) => update({ priority: value }) }), slider(),
				v.repeating(h, { id: "reviewers", legend: "Review order", noun: "reviewer", rows: p.rows, min: 1, max: 4, onAdd: rows(""), onRemove: (id) => rows(id), onMove: (id, to) => rows(id, undefined, to),
					row: ({ id, name }) => v.search(h, { id: `reviewer-${id}`, label: "Name", placeholder: "Reviewer", value: name, onChange: (value) => rows(id, value) }) }), text(review(p))]
		}
		case "date-picker": return [v.range(h, { props: { label: "Release window", today, value: p.range }, onEmit: ({ value }) => update({ range: value }) }),
			v.date(h, { props: { label: "Review date", today, value: p.date }, onEmit: (e) => e._tag === "RequestedChange" ? update({ date: e.value }) : undefined }),
			v.time(h, { props: { label: "Start", value: p.time, step: 15 }, onEmit: ({ value }) => update({ time: value }) }), text(schedule(p))]
		case "dialog": return [text(s.deleted ? "Task deleted" : "A1 · Check contrast"), s.deleted ? v.button(h, { label: "Undo", onPress: change({ deleted: false }) }) : v.trigger(h, { id: "remove", label: "Delete task", open: s.overlay }, change({ overlay: true })),
			v.confirm(h, { key: "remove", open: s.overlay, title: "Delete task?", description: "Remove Check contrast from the queue.", confirmLabel: "Delete", onCancel: change({ overlay: false }), onConfirm: change({ overlay: false, deleted: true }) })]
		case "context-menu": return h.view.style({ height: 280, gap: 12 }).on("layout", ({ layout }) => change({ width: Math.round(layout.width) })).children(
			v.trigger(h, { id: "info", label: "Task details", open: s.overlay }, change({ overlay: true })),
			v.context(h, { state: s.context, title: "Priority", onStateChange: (context) => change({ context }), entries: priorities.map(({ value, label }) => ({ _tag: "Item", value, label })),
				onSelect: (e) => e._tag === "RequestedPick" ? change({ plan: { ...p, priority: e.value }, context: contextMenuClosed }) : undefined,
				view: (area) => area(h.view.style({ padding: 16 }).children(text(`Check contrast · ${p.priority}`)), "A1") }),
			v.button(h, { label: "Change priority", onPress: change({ context: { open: true, target: "A1", submenu: null } }) }),
			v.popover(h, { id: "info", label: "Task details", anchor: { x: 0, y: 0, width: s.width, height: 44 }, pane: { width: s.width, height: 280 }, open: s.overlay, onOpenChange: (overlay) => change({ overlay }), children: text(`A1 · Check contrast · ${p.priority} priority`) }))
		case "data-grid": {
			const g = dataGrid(s.grid, (grid) => change({ grid }))
			return [v.search(h, { id: "filter", label: "Filter tasks", placeholder: "Title", value: s.grid.query, onChange: (query) => change({ grid: { ...s.grid, query, selected: [], anchor: null } }) }), text(g.summary), v.grid(h, g.props, g)]
		}
	}
}
