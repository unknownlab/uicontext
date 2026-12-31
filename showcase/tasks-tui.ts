import type { OpenTui } from "@effect/ui-opentui"
import { actionKeys, cursor, point, type Action, type Focus } from "../src/tui/Actions.ts"
import { SplitView, splitItems } from "../src/tui/SplitView.ts"
import { Tabs, tabItems } from "../src/tui/Tabs.ts"
import { Breadcrumbs, breadcrumbActions } from "../src/tui/Breadcrumbs.ts"
import { Pagination, pageActions } from "../src/tui/Pagination.ts"
import { Menu, menuItems } from "../src/tui/Menu.ts"
import { Slider, sliderItems } from "../src/tui/Slider.ts"
import { Autocomplete, autocompleteItems } from "../src/tui/Autocomplete.ts"
import { Combobox, comboboxItems } from "../src/tui/Combobox.ts"
import { TextField, type TextFieldOptions } from "../src/tui/TextField.ts"
import { RepeatingFields, repeatingItems, recoverRow } from "../src/tui/RepeatingFields.ts"
import { DatePicker, dateItems } from "../src/tui/DatePicker.ts"
import { DateRangePicker, rangeDraft, rangeItems } from "../src/tui/DateRangePicker.ts"
import { TimePicker, timeItems } from "../src/tui/TimePicker.ts"
import { Dialog, dialogItems, dialogFocus, dialogKeys } from "../src/tui/Dialog.ts"
import { DataGrid, gridItems } from "../src/tui/DataGrid.ts"
import { Button } from "../src/tui/Button.ts"
import { dataGrid } from "./shared/grid.ts"
import { orders, priorities, queue, related, tasks, review, reviewers, schedule, sorted, teams, today, type Plan } from "./shared/tasks.ts"
import { key, move, Msg, type Task } from "./work-tui.ts"

type M = typeof Msg.Type
type H = OpenTui.H<M>
const block = "demo"
export function pane(id: string, m: { task: Task; nav: Focus; height: number; width: number }) {
	const { task: s, nav } = m
	const p = s.plan
	const height = Math.max(3, m.height - 6)
	const focus = (id: string, editing = false) => point(nav, block, id, editing)
	const change = (patch: Partial<Task>, next = nav): M => Msg.Task({ task: { ...s, ...patch }, nav: next })
	const update = (patch: Partial<Plan>) => change({ plan: { ...p, ...patch }, draft: "" })
	const at = cursor<M>(block, nav, move)
	const plan = id === "repeating-fields"
	const date = id === "date-picker"
	const help = date ? "1 Date · 2 Window · 3 Time" : plan ? "1 Names · 2 Priority · 3 Time" : "Arrows · Enter · r reset"
	const show = (items: Action<M>[], view: (h: H) => OpenTui.NoTextInput<M>) => ({ view, help,
		keys: actionKeys<M>([{ id: block, x: 0, y: 0, items }], nav, move, key("escape"), (e, typing) => {
			if (e.ctrl || e.meta) return
			if (id === "split-view" && s.choice && e.key === "escape") return change({ choice: "" }, focus(s.choice))
			if (s.row && e.key === "escape") return change({ row: "" }, focus(`edit:${s.row}`))
			if (typing) return
			if ((plan || date) && ["1", "2", "3"].includes(e.key)) return change({ page: Number(e.key), draft: "", row: "" }, focus((plan ? ["edit:" + p.rows[0]?.id, "query", "0:-1"] : ["typed", "start", "time"])[Number(e.key) - 1] ?? ""))
			if (["r", "q", "t", "escape"].includes(e.key)) return key(e.key)
		}) })
	if (id === "split-view") {
		const { current, next } = related(s.choice)
		const open = (choice: string) => change({ choice }, focus("related"))
		const split = splitItems({ columns: m.width - 2, open: !!current, backLabel: "Back to tasks", onBack: change({ choice: "" }, focus(s.choice)) })
		const list = tasks.map(({ id, title }, y) => ({ id, label: title, x: 0, y, onPress: open(id) }))
		const link = next && { id: "related", label: `Related: ${next.title}`, x: split.list ? 1 : 0, y: 1, onPress: open(next.id) }
		const items = [...(split.list ? list : []), ...split.items.map((row) => ({ ...row, x: split.list ? 1 : 0 })), ...(current && link ? [link] : [])]
		return show(items, (h) => SplitView(h, at, split, list.map((item) => Button(h, at, item)), current && link ? [h.text.children(`${current.id} · ${current.title} · ${current.status}`), Button(h, at, link)] : null))
	}
	if (id === "tabs") {
		const choose = (choice: string) => change({ choice, page: 1 }, focus(choice))
		const q = queue(s.choice, s.page, choose, (page): M => change({ page }, focus(page === q.page.total ? "previous" : "next")))
		const tabs = tabItems(q.tabs)
		const trail = { trail: q.trail, onOpen: choose }
		const rows = [tabs, pageActions(q.page, true), breadcrumbActions(trail)]
		return show(rows.flatMap((items, y) => items.map((item) => ({ ...item, y }))), (h) => [Tabs(h, at, tabs, () => h.text.children(q.text)), Pagination(h, at, q.page, true), Breadcrumbs(h, at, trail)])
	}
	if (id === "menu") {
		const items = menuItems<M>({ entries: orders, submenu: null, back: "Back", onSubmenu: () => key("escape"), onSelect: (e) => e._tag === "RequestedPick" ? change({ choice: e.value }) : undefined })
		return show(items, (h) => [Menu(h, at, items, "No options"), h.text.children(`Order: ${s.choice || "ID"}`), ...sorted(s.choice).map((text) => h.text.children(text))])
	}
	if (id === "autocomplete") {
		const list = autocompleteItems<M>({ label: "Team", value: s.choice, suggestions: teams, onChange: (choice) => change({ choice }) })
		return show(list.items, (h) => [Autocomplete(h, at, list, height), h.text.children(`Assigned to: ${s.choice || "Nobody"}`)])
	}
	if (id === "slider" || (plan && s.page === 3)) {
		const list = sliderItems<M>({ label: "Review minutes", value: p.minutes, min: 5, max: 60, step: 5, onMove: (value) => update({ minutes: typeof value === "number" ? value : value[0] }) })
		return show(list.items, (h) => [Slider(h, at, list, 20), h.text.children(plan ? review(p) : `${p.minutes} minutes`)])
	}
	if (plan && s.page === 2) {
		const list = comboboxItems<M>({ name: "Priority", selected: p.priority, options: priorities, empty: { value: "", label: "Choose", glyph: { _tag: "Text", text: "?" } } }, { query: s.draft, onQuery: (draft) => change({ draft }), onSelect: (priority) => update({ priority }) })
		return show(list.items, (h) => Combobox(h, at, list, height))
	}
	if (plan) {
		const row = p.rows.find((row) => row.id === s.row)
		if (row) {
			const field: TextFieldOptions<M> = { id: "name", label: "Reviewer", value: row.name, control: true, x: 0, y: 0, onChange: (name) => change({ plan: reviewers(p, row.id, name) }), onSubmit: change({ row: "" }, focus(`edit:${row.id}`)) }
			return show([field], (h) => TextField(h, at, field))
		}
		const rows = (id: string, to?: number) => {
			const plan = reviewers(p, id, undefined, to)
			return change({ plan }, id ? recoverRow(nav, block, p.rows, plan.rows) : focus(`edit:${p.next}`))
		}
		const list = repeatingItems({ id: "reviewers", legend: "Review order", noun: "reviewer", rows: p.rows, min: 1, max: 4, summary: (row) => row.name || "Enter name", onAdd: rows(""), onRemove: rows, onMove: rows, onEdit: (row) => change({ row }, focus("name", true)) })
		return show(list.items, (h) => [RepeatingFields(h, at, list, height), h.text.children(review(p))])
	}
	if (date && s.page === 2) {
		const props = { label: "Release window", value: p.range, today }
		const list = rangeItems<M>({}, props, s.range, (range) => change({ range }), ({ value }) => change({ plan: { ...p, range: value }, page: 1 }, focus("typed")), change({ range: rangeDraft(props), page: 1 }, focus("typed")))
		return show(list.items, (h) => DateRangePicker(h, at, list, height))
	}
	if (date && s.page === 3) {
		const list = timeItems<M>({ label: "Start", value: p.time, step: 15, draft: s.draft, onDraft: (draft) => change({ draft }), onChange: (time) => update({ time }), clearLabel: "Clear", empty: "No times" })
		return show(list.items, (h) => [TimePicker(h, at, list, Math.max(1, height - 4)), h.text.children(schedule(p))])
	}
	if (date) {
		const list = dateItems<M>({}, { label: "Review date", value: p.date, today }, { draft: s.draft, month: s.month, onMonth: (month) => change({ month }), onDraft: (draft) => change({ draft }), onChange: (date) => update({ date }) })
		return show(list.items, (h) => [DatePicker(h, at, list, height), h.text.children(schedule(p))])
	}
	if (id === "dialog") {
		if (s.confirming) {
			const close = (deleted: boolean) => change({ confirming: false, deleted }, focus("remove"))
			const list = dialogItems<M>({ id: block, title: "Delete task?", description: "Check contrast", onCancel: close(false), confirm: { label: "Delete", onPress: close(true) } })
			return { help: "Esc cancel", keys: dialogKeys(list, nav, move), view: (h: H) => Dialog(h, list, nav, move, 2) }
		}
		const button = { id: "remove", label: s.deleted ? "Undo" : "Delete task", x: 0, y: 0, onPress: s.deleted ? change({ deleted: false }) : change({ confirming: true }, dialogFocus(block)) }
		return show([button], (h) => [h.text.children(s.deleted ? "Task deleted" : "A1 · Check contrast"), Button(h, at, button)])
	}
	if (id === "data-grid") {
		const g = dataGrid(s.grid, (grid) => change({ grid }))
		const list = gridItems(g.props, g.state, g.send)
		const field: TextFieldOptions<M> = { id: "filter", x: 0, y: 0, control: true, label: "Filter tasks", value: s.grid.query, onChange: (query) => change({ grid: { ...s.grid, query, selected: [], anchor: null } }) }
		const data = { ...list, label: g.summary, items: [field, ...list.items.map((row) => ({ ...row, y: row.y + 1 }))] }
		return show(data.items, (h) => DataGrid(h, at, data, height))
	}
}
