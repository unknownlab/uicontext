import assert from "node:assert/strict"
import { OpenTui } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { type ActionBlock, actionKeys, cursor, Frame, Focus, point, start } from "../../src/tui/Actions.ts"
import { ActionToolbar, toolbarItems } from "../../src/tui/ActionToolbar.ts"
import { Autocomplete, autocompleteItems } from "../../src/tui/Autocomplete.ts"
import { Gauge, dialTrack } from "../../src/tui/Gauge.ts"
import { Badge } from "../../src/tui/Badge.ts"
import { Button, buttonItem } from "../../src/tui/Button.ts"
import { Checkbox, checkboxItem } from "../../src/tui/Checkbox.ts"
import { DateDivider } from "../../src/tui/DateDivider.ts"
import { InlineNotice } from "../../src/tui/InlineNotice.ts"
import { Meter } from "../../src/tui/Meter.ts"
import { MultiSelect, multiItems } from "../../src/tui/MultiSelect.ts"
import { Progress, track } from "../../src/tui/Progress.ts"
import { promptItems, PromptSuggestions, promptOf } from "../../src/tui/PromptSuggestions.ts"
import { RadioGroup, radioItems } from "../../src/tui/RadioGroup.ts"
import { Rating, ratingItems } from "../../src/tui/Rating.ts"
import { Separator } from "../../src/tui/Separator.ts"
import { ShowMore, moreItem } from "../../src/tui/ShowMore.ts"
import { SparkBars } from "../../src/tui/SparkBars.ts"
import { Switch, switchItem } from "../../src/tui/Switch.ts"
import { Tabs, tabItems } from "../../src/tui/Tabs.ts"
import { Breadcrumbs, breadcrumbActions } from "../../src/tui/Breadcrumbs.ts"
import { pageActions, Pagination } from "../../src/tui/Pagination.ts"
import { Table } from "../../src/tui/Table.ts"
import { TimePicker, timeItems } from "../../src/tui/TimePicker.ts"
import { Menu, menuItems } from "../../src/tui/Menu.ts"
import { TextField, type TextFieldOptions } from "../../src/tui/TextField.ts"
import { tone } from "../../src/tui/tone.ts"

const State = Schema.Struct({ nav: Focus, result: Schema.String, selected: Schema.Array(Schema.String), query: Schema.String, note: Schema.String, error: Schema.String })
const Msg = UiSchema.TaggedEnum({ Move: { nav: Focus }, Result: { value: Schema.String }, Pick: { list: Schema.Array(Schema.String) }, Query: { text: Schema.String }, Edit: { text: Schema.String }, Refused: { reason: Schema.String } })
type Message = typeof Msg.Type
const move = (nav: Focus): Message => Msg.Move({ nav })
const result = (value: string): Message => Msg.Result({ value })
const form = (m: typeof State.Type) => {
	const check = checkboxItem<Message>({ id: "send", x: 0, y: 0, checked: m.result === "send", label: "Email", onToggle: (on) => result(on ? "send" : "off") })
	const busy = buttonItem<Message>({ id: "busy", x: 0, y: 1, label: "Saving", busy: true, onPress: result("wrong") })
	const toggle = switchItem<Message>({ id: "sound", x: 0, y: 2, checked: m.result === "sound", label: "Sound", onToggle: (on) => result(on ? "sound" : "silent") })
	const field: TextFieldOptions<Message> = { id: "note", x: 0, y: 3, label: "Note", value: m.note, placeholder: "Type here", control: true, onChange: (text) => Msg.Edit({ text }), onSubmit: result(m.note) }
	const list = multiItems<Message>({ label: "Members", query: m.query, placeholder: "Find people", selected: m.selected, max: 1,
		options: [{ value: "a", label: "José" }, { value: "b", label: "Locked", disabled: true }, { value: "c", label: "Aki", description: "Kyoto" }],
		onQuery: (text) => Msg.Query({ text }), onChange: (list) => Msg.Pick({ list }), onRefuse: (reason) => Msg.Refused({ reason }),
		onSubmit: move(point(m.nav, "people", "filter")), error: m.error || undefined })
	const blocks: ActionBlock<Message>[] = [
		{ id: "settings", x: 0, y: 0, items: [check, busy, toggle, field] },
		{ id: "people", x: 0, y: 1, items: list.items },
	]
	return { blocks, check, busy, toggle, field, list }
}
const Form = OpenTui.component({ name: "TerminalSettings", model: State, message: Msg }).make({
	init: () => ({ nav: start("settings"), result: "", query: "", note: "", error: "", selected: [] }),
	update: {
		Move: ($, { nav }) => $.evolve({ nav }), Result: ($, { value }) => $.evolve({ result: value }),
		Query: ($, { text }) => $.evolve({ query: text, error: "" }), Pick: ($, { list }) => $.evolve({ selected: list, error: "" }),
		Edit: ($, { text }) => $.evolve({ note: text }), Refused: ($, { reason }) => $.evolve({ error: reason }),
	},
	subscriptions: ({ model }) => [actionKeys(form(model).blocks, model.nav, move)],
	view: (h, m) => {
		const { check, busy, toggle, field, list } = form(m)
		const at = cursor("settings", m.nav, move), people = cursor("people", m.nav, move)
		return h.box.style({ flexDirection: "column" }).children(
			Frame(h, at, "Settings", [Checkbox(h, at, check), Button(h, at, busy), Switch(h, at, toggle), TextField(h, at, field)]),
			Frame(h, people, "Team", MultiSelect(h, people, list, 3)),
			Badge(h, { label: `Result: ${m.result}` }),
		)
	},
})

const sections = (value: string) => {
	const tabs = tabItems({ items: [{ value: "one", label: "First" }, { value: "two", label: "Second", count: 2 }], value, onChange: result })
	const radio = radioItems({ options: ["North", "West", "South"].map((value) => ({ value, label: value })), value, onChange: result })
	const rating = ratingItems({ value: Number(value) || null, onChange: (n) => result(String(n)), clearable: true })
	const prompts = promptItems([{ id: "ask", title: "Explain", detail: "this", prompt: "full prompt" }], (item) => result(promptOf(item)))
	const more = moreItem({}, { id: "next", y: 0, step: 5, total: 14, shown: value === "more" ? 14 : 10, noun: "row", onMore: result("more") })
	const blocks = [tabs, radio, rating, prompts, [more]].map((items, y) => ({ id: String(y), x: 0, y, items }))
	return { tabs, radio, rating, prompts, more, blocks }
}
const Gallery = OpenTui.component({ name: "TerminalChoices", model: Schema.Struct({ nav: Focus, value: Schema.String }), message: Msg }).make({
	init: () => ({ nav: start("0"), value: "one" }),
	update: ($, msg) => msg._tag === "Move" ? $.evolve({ nav: msg.nav }) : msg._tag === "Result" ? $.evolve({ value: msg.value }) : $.model,
	subscriptions: ({ model }) => [actionKeys(sections(model.value).blocks, model.nav, move)],
	view: (h, m) => {
		const { tabs, radio, rating, prompts, more } = sections(m.value)
		const at = (index: number) => cursor(String(index), m.nav, move)
		return h.box.style({ flexDirection: "column" }).children(
			Frame(h, at(0), "Tabs", Tabs(h, at(0), tabs, (id) => h.text.children(`Page ${id}`))),
			Frame(h, at(1), "Region", RadioGroup(h, at(1), radio, 2)),
			Frame(h, at(2), "Rating", Rating(h, at(2), rating)),
			Frame(h, at(3), "Examples", PromptSuggestions(h, at(3), prompts)),
			Frame(h, at(4), "Rows", ShowMore(h, at(4), more)),
			DateDivider(h, { label: "Yesterday" }), Separator(h),
			Progress(h, { label: "Sync", value: 30, cells: 10 }), Meter(h, { label: "Disk", value: 119, advice: "Free space" }),
			SparkBars(h, { label: "Sales", values: [0, null, 2, 4, -2], columns: 5 }),
			InlineNotice(h, { text: `Picked ${m.value}`, tone: "info" }),
		)
	},
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Form, {}, { width: 58, height: 23, useMouse: true })
	const state = () => { const m = app.root.model(); assert.ok(m); return m }
	const paint = () => app.setup.captureSpans().lines.flatMap((line) => line.spans).filter((span) => span.bg.equals(tone.accent)).map((span) => span.text).join("").trim()
	const click = (text: string) => {
		const lines = app.captureFrame().split("\n")
		const y = lines.findIndex((line) => line.includes(text))
		const line = lines[y]
		assert.ok(line, `${text}\n${app.captureFrame()}`)
		return app.click(line.indexOf(text) + 1, y)
	}
	yield* app.render
	assert.equal(paint(), "")
	yield* app.pressEnter
	assert.match(paint(), /Email/u)
	yield* app.pressArrow("down")
	assert.match(paint(), /Sound/u)
	assert.equal(state().result, "")
	yield* app.pressEnter
	assert.equal(state().result, "sound")
	yield* app.pressEscape
	assert.equal(paint(), "")
	yield* click("Saving")
	assert.equal(state().result, "sound")
	yield* click("Email")
	assert.equal(state().result, "send")
	yield* click("Type here")
	const node = app.setup.renderer.currentFocusedRenderable
	assert.ok(node)
	for (const char of "Café42") {
		yield* app.pressKey(char)
		assert.ok(node === app.setup.renderer.currentFocusedRenderable)
		assert.equal(state().nav.level, "control")
	}
	yield* app.pressArrow("left")
	yield* app.resize(32, 23)
	yield* app.pressKey("!")
	assert.equal(state().note, "Café4!2")
	yield* app.pressEnter
	assert.equal(state().result, "Café4!2")
	yield* app.pressEscape
	yield* app.pressEscape
	yield* app.pressArrow("down")
	assert.equal(state().nav.block, "people")
	assert.equal(paint(), "")
	// Leave the picker without applying a choice, then resume the same editor by keyboard.
	yield* app.pressEnter
	yield* app.pressArrow("down")
	yield* app.pressEscape
	yield* app.pressArrow("up")
	yield* app.pressEnter
	assert.match(app.captureFrame(), /› Note/u)
	yield* app.pressEnter
	yield* app.pressKey("?")
	assert.equal(state().note, "Café4!?2")
	assert.deepEqual(state().selected, [])
	yield* app.pressEscape
	yield* app.pressEscape
	yield* app.pressArrow("down")
	yield* app.pressEnter
	assert.match(paint(), /José/u)
	yield* app.pressEnter
	assert.deepEqual(state().selected, ["a"])
	yield* app.pressArrow("down")
	assert.match(paint(), /Aki/u)
	yield* app.pressEnter
	assert.match(state().error, /at most/u)
	assert.deepEqual(state().selected, ["a"])
	yield* click("José")
	assert.deepEqual(state().selected, [])
	yield* click("Find people")
	yield* app.typeText("kyoto")
	assert.doesNotMatch(app.captureFrame(), /José/u)
	yield* app.pressEnter
	yield* app.pressArrow("down")
	yield* app.pressEnter
	assert.deepEqual(state().selected, ["c"])
	assert.equal(state().error, "")
	yield* app.pressEscape
	yield* app.pressArrow("up")
	yield* app.pressEnter
	yield* app.pressEnter
	yield* app.pressEnter
	assert.equal(state().result, "Café4!?2")
}).pipe(Effect.scoped, Effect.runPromise)

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Gallery, {}, { width: 48, height: 34, useMouse: true })
	const next = Effect.gen(function* () { yield* app.pressEscape; yield* app.pressArrow("down"); yield* app.pressEnter })
	const frame = yield* app.render
	for (const text of ["Page one", "Show 4 more", "Yesterday", "███░░░░░░░", "Disk: 100%, over", "Free space", "─·▄█"]) assert.ok(frame.includes(text), text + "\n" + frame)
	assert.equal(track(null, 3), "╌╌╌")
	yield* app.pressEnter
	yield* app.pressArrow("right")
	assert.match(app.captureFrame(), /Page one/u)
	yield* app.pressEnter
	assert.match(app.captureFrame(), /Page two/u)
	yield* next
	yield* app.pressArrow("down")
	yield* app.pressArrow("down")
	assert.doesNotMatch(app.captureFrame(), /North/u)
	yield* app.pressEnter
	assert.equal(app.root.model()?.value, "South")
	yield* next
	yield* app.pressArrow("right")
	yield* app.pressEnter
	assert.equal(app.root.model()?.value, "2")
	yield* app.pressEnter
	assert.equal(app.root.model()?.value, "null")
	yield* next
	yield* app.pressEnter
	assert.equal(app.root.model()?.value, "full prompt")
	yield* next
	yield* app.pressEnter
	assert.match(app.captureFrame(), /All 14 rows shown/u)
}).pipe(Effect.scoped, Effect.runPromise)
const commands = (value: string) => {
	const toolbar = toolbarItems({ items: [{ value: "bold", label: "Bold", pressed: true }, { kind: "separator" }, { value: "hidden", label: "Off", disabled: true }, { value: "clear", label: "Reset" }],
		onPress: (id, pressed) => result(`${id}:${pressed}`) })
	const city = autocompleteItems({ label: "City", value, suggestions: [{ value: "m", label: "Montréal" }, { value: "b", label: "Boston" }], onChange: result })
	const blocks = [{ id: "bar", x: 0, y: 0, items: toolbar.items }, { id: "city", x: 0, y: 1, items: city.items }]
	return { blocks, toolbar, city }
}
const Editor = OpenTui.component({ name: "TerminalTools", model: Schema.Struct({ nav: Focus, value: Schema.String }), message: Msg }).make({
	init: () => ({ nav: start("bar"), value: "" }),
	update: ($, msg) => msg._tag === "Move" ? $.evolve({ nav: msg.nav }) : msg._tag === "Result" ? $.evolve({ value: msg.value }) : $.model,
	subscriptions: ({ model }) => [actionKeys(commands(model.value).blocks, model.nav, move)],
	view: (h, m) => {
		const { toolbar, city } = commands(m.value)
		const bar = cursor("bar", m.nav, move), field = cursor("city", m.nav, move)
		return h.box.style({ flexDirection: "column" }).children(
			Frame(h, bar, "Format", ActionToolbar(h, bar, toolbar)), Frame(h, field, "Location", Autocomplete(h, field, city, 2)),
			Gauge(h, { label: "Queue", value: 30, target: 60, max: 100, cells: 6, bands: [{ label: "OK", upTo: 100, tone: "good" }] }))
	},
})
await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Editor, {}, { width: 44, height: 15, useMouse: true })
	assert.match(yield* app.render, /██░│░░.*30 \/ 60 · OK/u)
	assert.equal(dialTrack({ label: "CPU", value: 95, max: 100, target: 100 }, 5), "████│")
	yield* app.pressEnter
	yield* app.pressArrow("right")
	assert.equal(app.root.model()?.nav.last.bar, "clear")
	assert.equal(app.root.model()?.value, "")
	yield* app.pressArrow("left")
	yield* app.pressEnter
	assert.equal(app.root.model()?.value, "bold:false")
	yield* app.pressEscape
	yield* app.pressArrow("down")
	yield* app.pressEnter
	yield* app.pressEnter
	yield* app.pressKey("END")
	for (let i = 0; i < "bold:false".length; i++) yield* app.pressKey("BACKSPACE")
	assert.equal(app.root.model()?.value, "")
	yield* app.typeText("montre")
	assert.doesNotMatch(app.captureFrame(), /Boston/u)
	yield* app.pressEscape
	yield* app.pressArrow("down")
	yield* app.pressEnter
	assert.equal(app.root.model()?.value, "Montréal")
}).pipe(Effect.scoped, Effect.runPromise)
const pages = { page: 1, total: 250, pageSize: 10, onPage: (page: number) => result(`page:${page}`) }
const trail = { trail: ["Home", "Work", "Issues"].map((label) => ({ label, id: label })), onOpen: result }
const menu = menuItems({ entries: [{ _tag: "Label", label: "Jobs" }, { _tag: "Item", label: "Delete", value: "delete", disabled: true },
	{ _tag: "Checkbox", value: "archived", label: "Archived", checked: false }, { _tag: "Item", label: "Rerun", value: "run" }],
	submenu: null, back: "Back", onSubmenu: () => result("submenu"), onSelect: (e) => result(e._tag === "RequestedToggle" ? String(e.checked) : e.value) })
const grid = [{ id: "trail", x: 0, y: 0, items: breadcrumbActions(trail) }, { id: "pages", x: 0, y: 1, items: pageActions(pages) },
	{ id: "menu", x: 0, y: 2, items: menu }]
const Queue = OpenTui.component({ name: "TerminalQueue", model: Schema.Struct({ nav: Focus, value: Schema.String }), message: Msg }).make({
	init: () => ({ nav: start("trail"), value: "" }),
	update: ($, msg) => msg._tag === "Move" ? $.evolve({ nav: msg.nav }) : msg._tag === "Result" ? $.evolve({ value: msg.value }) : $.model,
	subscriptions: ({ model }) => [actionKeys(grid, model.nav, move)],
	view: (h, m) => h.box.style({ flexDirection: "column" }).children(
		Breadcrumbs(h, cursor("trail", m.nav, move), trail),
		Table(h, { caption: "Queue", rows: ["First", "Second", "Third"], rowKey: String, empty: "Empty", offset: 1, visible: 2,
			columns: [{ key: "title", heading: "Job", cell: String, width: 10 }, { key: "count", heading: "Size", numeric: true, width: 6, cell: (s) => String(s.length) }] }),
		Pagination(h, cursor("pages", m.nav, move), pages),
		Menu(h, cursor("menu", m.nav, move), menu, "Empty"),
	),
})
await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Queue, {}, { width: 70, height: 12, useMouse: true })
	const frame = yield* app.render
	assert.match(frame, /Second\s+6/u)
	assert.doesNotMatch(frame, /First/u)
	yield* app.pressEnter
	yield* app.pressArrow("right")
	yield* app.pressEnter
	assert.equal(app.root.model()?.value, "Work")
	const lines = app.captureFrame().split("\n")
	const y = lines.findIndex((line) => line.includes("Next"))
	const line = lines[y]
	assert.ok(line, frame)
	yield* app.click(line.indexOf("Next") + 1, y)
	assert.equal(app.root.model()?.value, "page:2")
	yield* app.pressEscape
	yield* app.pressArrow("down")
	yield* app.pressArrow("down")
	yield* app.pressEnter
	yield* app.pressEnter
	assert.equal(app.root.model()?.value, "true")
	const row = lines.findIndex((line) => line.includes("Rerun"))
	const rerun = lines[row]
	assert.ok(rerun, frame)
	yield* app.click(rerun.indexOf("Rerun") + 1, row)
	assert.equal(app.root.model()?.value, "run")
}).pipe(Effect.scoped, Effect.runPromise)

const times = (draft: string) => timeItems({ draft, label: "Arrival", value: null, hour12: false, min: "08:00", max: "22:00",
	step: 5, empty: "Nothing", clearLabel: "Clear", onChange: (time) => result(String(time)), onDraft: (text) => Msg.Query({ text }) })
const Clock = OpenTui.component({ name: "TerminalClock", model: Schema.Struct({ nav: Focus, draft: Schema.String, value: Schema.String }), message: Msg }).make({
	init: () => ({ nav: start("clock"), draft: "", value: "" }),
	update: ($, msg) => msg._tag === "Move" ? $.evolve({ nav: msg.nav }) : msg._tag === "Result" ? $.evolve({ value: msg.value })
		: msg._tag === "Query" ? $.evolve({ draft: msg.text }) : $.model,
	subscriptions: ({ model }) => [actionKeys([{ id: "clock", x: 0, y: 0, items: times(model.draft).items }], model.nav, move)],
	view: (h, m) => TimePicker(h, cursor("clock", m.nav, move), times(m.draft), 3),
})
await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Clock, {}, { width: 40, height: 9, useMouse: true })
	const frame = yield* app.render
	assert.match(frame, /08:10/u)
	assert.doesNotMatch(frame, /08:15/u)
	yield* app.pressEnter
	yield* app.pressEnter
	yield* app.typeText("931p")
	yield* app.pressEnter
	assert.equal(app.root.model()?.value, "21:31")
}).pipe(Effect.scoped, Effect.runPromise)
console.log("PASS terminal controls: block and row focus, pointer, editing, resize, selection, refusal, paging and readings")
