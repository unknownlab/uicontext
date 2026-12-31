import { type OpenTui } from "@effect/ui-opentui"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { actionKeys, cursor, Focus, point, start } from "../src/tui/Actions.ts"
import { recordState } from "../src/tui/DataGrid.ts"
import { Detail, detailItems } from "../src/tui/Detail.ts"
import { FieldRows, fieldItems } from "../src/tui/Fields.ts"
import { PropertyPickers, propertyItems } from "../src/tui/PropertyPickers.ts"
import { listItems, RecordList } from "../src/tui/RecordList.ts"
import { commands, Editor, editor, edit, pick, save, select } from "./shared/editors.ts"
import { Dialog, dialogFocus, dialogItems, dialogKeys } from "../src/tui/Dialog.ts"
import { initialFiles, RecordFiles, recordFileItems } from "../src/tui/RecordFiles.ts"
import { attachment, deleteWork, detailProps, inspectProps, listProps, newWork, pickerProps, undoWork } from "./shared/work.ts"

import { Grid, grid } from "./shared/grid.ts"
import { Plan, plan, today } from "./shared/tasks.ts"
import { rangeDraft } from "../src/tui/DateRangePicker.ts"

export const Task = Schema.Struct({ plan: Plan, grid: Grid, page: Schema.Int, choice: Schema.String, draft: Schema.String, month: Schema.NullOr(Schema.String), row: Schema.String,
	range: Schema.Struct({ start: Schema.String, end: Schema.String, compare: Schema.Boolean }), deleted: Schema.Boolean, confirming: Schema.Boolean })
export type Task = typeof Task.Type
export const task = (): Task => ({ plan: plan(), grid: grid(), page: 1, choice: "", draft: "", month: null, row: "", range: rangeDraft({ label: "Release window", today, value: plan().range }), deleted: false, confirming: false })
export const Msg = UiSchema.TaggedEnum({ ...commands, Task: { task: Task, nav: Focus }, Choose: { choice: Schema.String }, Rate: { score: Schema.NullOr(Schema.Int) }, Move: { nav: Focus }, Key: { key: Schema.String }, Resize: { height: Schema.Int, width: Schema.Int } })
type Message = typeof Msg.Type
export const key = (key: string) => Msg.Key({ key })
export const move = (nav: Focus) => Msg.Move({ nav })
const focus = (id: string) => point(start("work"), "work", id, id === "input")
export const Workspace = Schema.Struct({ ...Editor.fields, nav: Focus, finding: Schema.Boolean, inspecting: Schema.Boolean, confirming: Schema.Boolean, preview: Schema.Boolean })
type Workspace = typeof Workspace.Type
const show = (m: Editor, id: string): Workspace => ({ ...m, nav: focus(id), finding: false, inspecting: false, confirming: false, preview: false })
export const fresh = () => show(editor(), "open:A1")
export const create = (m: Workspace) => show(editor(newWork(m.work), m.session + 1), "field:title")
export const restore = (m: Workspace) => {
	const work = undoWork(m.work)
	return show(editor(work, m.session + 1), `open:${work.selected}`)
}
export const remove = (m: Workspace) => {
	const work = deleteWork(m.work)
	return show(editor(work, m.session + 1), work.selected ? `open:${work.selected}` : "new")
}
const confirm = dialogItems<Message>({ id: "work", title: "Delete record?", description: "Discard edits and remove the record.", onCancel: key("escape"), confirm: { label: "Delete", onPress: Msg.DeleteRecord() } })
export const choose = (m: Workspace, id: string) => show(select(m, id), "field:title")
export const submit = (m: Workspace) => {
	const next = save(m)
	return show(next, next.work.draft ? "submit" : `open:${next.work.selected}`)
}
export function updateField(m: Workspace, msg: Extract<Message, { _tag: "Edit" | "Pick" }>) {
	const next = msg._tag === "Edit" ? edit(m, msg.intent) : pick(m, msg.intent)
	if (next.detail.draft || next.picker.draft) return m.detail.draft || m.picker.draft ? { ...m, ...next } : show(next, "input")
	return show(next, msg._tag === "Edit" ? "field:title" : "field:status")
}
export function workKey(m: Workspace, k: string): Workspace | undefined {
	if (m.finding) {
		const query = k === "escape" ? "" : k === "backspace" ? m.work.query.slice(0, -1) : /^[a-z0-9 ]$/iu.test(k) ? (m.work.query + k).slice(0, 40) : m.work.query
		const work = { ...m.work, query }
		return { ...m, work, finding: k !== "return" && k !== "escape", nav: focus(`open:${listProps(work).records[0]?.id}`) }
	}
	if (k === "delete" && m.work.draft) return { ...m, confirming: true, nav: dialogFocus("work") }
	if (k === "r") return fresh()
	if (k === "/" && !m.work.draft) return { ...m, finding: true }
	if (k === "escape") {
		if (m.confirming) return { ...m, confirming: false, nav: focus("delete") }
		if (m.inspecting) return { ...m, inspecting: false, nav: focus("inspect") }
		if (m.work.draft) return show(editor({ ...m.work, draft: null, error: "" }, m.session), `open:${m.work.selected}`)
		if (m.work.query) return { ...m, work: { ...m.work, query: "" } }
	}
	return undefined
}
function pane(m: Workspace) {
	const row = m.work.draft
	if (!row) {
		const list = listItems<Message>(listProps(m.work), recordState(), (i) => i.type === "open" ? Msg.Select({ id: i.id }) : key(""))
		const items = [...list.items, { id: "new", x: 0, y: list.items.length, label: "New record", onPress: Msg.NewRecord() }]
		if (m.work.previous) items.push({ id: "undo", x: 0, y: items.length, label: "Undo change", onPress: Msg.UndoRecord() })
		return { render: RecordList, list: { ...list, items, label: `Find: ${m.work.query}${m.finding ? "_" : ""}${listProps(m.work).records.length ? "" : " · No results"}` } }
	}
	const detail = detailItems<Message>({}, detailProps(row), m.detail, (intent) => Msg.Edit({ intent }))
	const picker = propertyItems<Message>({}, pickerProps(row), m.picker, (intent) => Msg.Pick({ intent }))
	if (m.detail.draft) return { render: Detail, list: detail }
	if (m.picker.draft) return { render: PropertyPickers, list: picker }
	const items = [...detail.items, ...picker.items,
		{ id: "inspect", label: "Review fields", onPress: key("inspect") },
		{ id: "submit", label: m.work.failed ? "Retry" : "Save record", onPress: Msg.Save() },
		...(m.work.rows.some((item) => item.id === row.id) ? [{ id: "delete", label: "Delete record", onPress: key("delete") }] : []),
	].map((item, y) => ({ ...item, x: 0, y }))
	return { render: Detail, list: { label: m.work.error || `Draft · ${row.id}`, items } }
}
const files = (row: Parameters<typeof attachment>[0]) => recordFileItems<Message>({}, attachment(row).props, initialFiles(), { open: () => Msg.Preview(), send: () => Msg.Preview() })
export const workKeys = (m: Workspace) => m.confirming ? dialogKeys(confirm, m.nav, move) : actionKeys<Message>([{ id: "work", x: 0, y: 0, items: m.inspecting && m.work.draft ? files(m.work.draft).items : pane(m).list.items }], m.nav, move, undefined, (e, typing) => {
	if (e.ctrl || e.meta) return
	if (e.key === "escape") {
		const cancel = { type: "cancel" as const }
		if (m.detail.draft) return Msg.Edit({ intent: { ...m.detail, ...cancel } })
		if (m.picker.draft) return Msg.Pick({ intent: { ...m.picker, ...cancel } })
		return key("escape")
	}
	if (typing) return
	if (m.finding) return key(e.key === "space" ? " " : e.key)
	if (e.sequence === "/") return key("/")
	if (["q", "r", "t"].includes(e.key)) return key(e.key)
})
export function workView(h: OpenTui.H<Message>, m: Workspace, height: number) {
	const at = cursor("work", m.nav, move)
	if (m.confirming) return Dialog(h, confirm, m.nav, move, 2)
	if (m.inspecting && m.work.draft) return h.box.style({ flexDirection: "column" }).children(
		FieldRows(h, at, fieldItems<Message>({}, inspectProps(m.work.draft)), Math.max(3, height - 5)),
		RecordFiles(h, at, files(m.work.draft), 1), m.preview && h.text.children(attachment(m.work.draft).body))
	const { render, list } = pane(m)
	return render(h, at, list, height)
}
