import { OpenTui, OpenTuiCommand, OpenTuiHost, OpenTuiSubscription } from "@effect/ui-opentui"
import { RGBA } from "@opentui/core"
import { Effect, Schema } from "effect"
import { Mount } from "effect/ui"
import { Measure } from "../src/tui/Measure.ts"
import { choose, create, remove, restore, fresh, key, Msg, submit, updateField, Workspace, workKey, workKeys, workView } from "./work-tui.ts"
import { RadioGroup, radioItems } from "../src/tui/RadioGroup.ts"
import { Rating, ratingItems } from "../src/tui/Rating.ts"
import { SegmentedControl, segmentItems } from "../src/tui/SegmentedControl.ts"
import { actionKeys, cursor, Focus, point, start } from "../src/tui/Actions.ts"
import { Button } from "../src/tui/Button.ts"
import { Checkbox } from "../src/tui/Checkbox.ts"
import { Switch } from "../src/tui/Switch.ts"
import { task, Task } from "./work-tui.ts"
import { pane } from "./tasks-tui.ts"
import { App as Inbox } from "../examples/terminal/App.ts"
import { TablesTerminal } from "../src/templates/tables/tui/App.ts"
import { DashboardTerminal } from "../src/templates/saas-dashboard/tui/App.ts"
import { activate, catalog, categories, choices, filter, install, options, status, support, type Demo } from "./shared/catalog.ts"

const items = catalog("tui")
const groups = categories(items)
const embedded = (id: string) => ["tables", "inbox", "saas-dashboard"].includes(id)
const first: Partial<Record<Demo["id"], string>> = { "split-view": "A1", tabs: "All", menu: "row:Title", slider: "0:-1", autocomplete: "query", dialog: "remove", "data-grid": "filter", "date-picker": "typed", "repeating-fields": "edit:1" }
const initial = (id?: Demo["id"]) => ({ task: task(), value: 0, choice: "", score: null, workspace: fresh(),
	nav: point(start("demo"), "demo", id === "radio-group" || id === "segmented-control" ? choices[id][0] : (id && first[id]) || "1") })
const move = (nav: Focus) => Msg.Move({ nav })
function selection(id: Demo["id"], m: { choice: string, score: number | null }) {
	if (id === "rating") return { id, items: ratingItems({ value: m.score, clearable: true, onChange: (score) => Msg.Rate({ score }) }), summary: `Score: ${m.score ?? "—"}` }
	if (id !== "radio-group" && id !== "segmented-control") return
	const value = m.choice || choices[id][0]
	const props = { options: options(id), value, onChange: (choice: string) => Msg.Choose({ choice }) }
	return { id, items: id === "radio-group" ? radioItems(props) : segmentItems(props), summary: `Selected: ${value}` }
}
const App = OpenTui.component({
	name: "Showcase",
	model: Schema.Struct({ task: Task, category: Schema.Int, info: Schema.Boolean, session: Schema.Int, workspace: Workspace, nav: Focus, choice: Schema.String, score: Schema.NullOr(Schema.Int), width: Schema.Int, height: Schema.Int, query: Schema.String, editing: Schema.Boolean, index: Schema.Int, open: Schema.Boolean, value: Schema.Int, light: Schema.Boolean }),
	message: Msg,
}).make({
	init: () => ({ ...initial(), category: 0, info: false, session: 0, width: 32, height: 16, query: "", editing: false, index: 0, open: false, light: false }),
	update: {
		Task: ($, { task, nav }) => $.evolve({ task, nav }),
		Resize: ($, { height, width }) => $.evolve({ height, width }),
		Rate: ($, { score }) => $.evolve({ score }),
		Choose: ($, { choice }) => $.evolve({ choice }),
		Move: ($, { nav }) => nav.block === "demo" ? $.evolve({ nav }) : $.evolve({ workspace: { ...$.model.workspace, nav } }),
		NewRecord: ($) => $.evolve({ workspace: create($.model.workspace) }),
		DeleteRecord: ($) => $.evolve({ workspace: remove($.model.workspace) }),
		UndoRecord: ($) => $.evolve({ workspace: restore($.model.workspace) }),
		Preview: ($) => $.evolve({ workspace: { ...$.model.workspace, preview: !$.model.workspace.preview } }),
		Select: ($, { id }) => $.evolve({ workspace: choose($.model.workspace, id) }),
		Edit: ($, msg) => $.evolve({ workspace: updateField($.model.workspace, msg) }),
		Pick: ($, msg) => $.evolve({ workspace: updateField($.model.workspace, msg) }),
		Save: ($) => $.evolve({ workspace: submit($.model.workspace) }),
		Key: ($, { key }) => {
			const m = $.model
			const results = filter(items, m.query, groups[m.category], "tui")
			const demo = results[m.index]
			if (m.info) return key === "escape" || key === "i" ? $.evolve({ info: false }) : m
			if (m.editing) {
				if (key === "escape") return $.evolve({ query: "", editing: false, index: 0 })
				if (key === "return") return $.evolve({ editing: false })
				if (key === "backspace") return $.evolve({ query: m.query.slice(0, -1), index: 0 })
				return /^[a-z0-9 ]$/iu.test(key) ? $.evolve({ query: (m.query + key).slice(0, 40), index: 0 }) : m
			}
			if (m.open && demo?.id === "record-list") {
				const workspace = workKey(m.workspace, key)
				if (workspace) return $.evolve({ workspace })
				if (key === "inspect") return $.evolve({ workspace: { ...m.workspace, inspecting: true, nav: point(m.workspace.nav, "work", `open:${m.workspace.work.draft?.id}`) } })
			}
			if (key === "q") return $.run(OpenTuiCommand.quit())
			if (key === "t") return $.evolve({ light: !m.light })
			if (key === "escape") return m.open ? $.evolve({ open: false }) : $.evolve({ query: "", index: 0 })
			if (m.open && demo) {
				if (key === "r") return $.evolve({ ...initial(demo.id), session: m.session + 1 })
				return key === "space" || key === "return" ? $.evolve({ value: activate(demo, m.value) }) : m
			}
			if (key === "i" && demo) return $.evolve({ info: true })
			if (key === "left" || key === "right") return $.evolve({ category: (m.category + (key === "left" ? -1 : 1) + groups.length) % groups.length, index: 0 })
			if (key === "/") return $.evolve({ editing: true })
			if (key === "return" && demo) return $.evolve({ open: true, ...initial(demo.id) })
			if (results.length && (key === "up" || key === "down")) return $.evolve({ index: (m.index + (key === "up" ? -1 : 1) + results.length) % results.length })
			return m
		},
	},
	subscriptions: ({ model }) => {
		const demo = model.open && filter(items, model.query, groups[model.category], "tui")[model.index]
		if (demo && embedded(demo.id)) return [OpenTuiSubscription.onKeyPress((e) => e.ctrl && e.key === "b" ? key("escape") : e.ctrl && e.key === "r" ? key("r") : undefined)]
		const scene = demo && pane(demo.id, model)
		if (scene) return [scene.keys]
		if (demo && demo.id === "record-list") return [workKeys(model.workspace)]
		const selected = demo && selection(demo.id, model)
		if (selected) return [actionKeys<typeof Msg.Type>([{ id: "demo", x: 0, y: 0, items: selected.items }], model.nav, move, undefined,
			(e) => !e.ctrl && !e.meta && ["r", "q", "t", "escape"].includes(e.key) ? key(e.key) : undefined)]
		return [OpenTuiSubscription.onKeyPress((e) => e.ctrl || e.meta ? undefined : key(model.editing && e.key === "space" ? " " : e.sequence === "/" ? "/" : e.key))]
	},
	view: (h, m) => {
		const results = filter(items, m.query, groups[m.category], "tui")
		const demo = results[m.index]
		const scene = m.open && demo && pane(demo.id, m)
		const size = Math.max(1, m.height - 6)
		const offset = Math.max(0, Math.min(m.index - Math.floor(size / 2), results.length - size))
		const fg = RGBA.fromIndex(m.light ? 0 : 15)
		const backgroundColor = RGBA.fromIndex(m.light ? 15 : 0)
		const line = (text: string) => h.text.style({ fg }).children(text)
		const selected = demo && selection(demo.id, m)
		const atChoice = cursor<typeof Msg.Type>("demo", m.nav, move)
		const control = () => {
			if (!demo) return line("No results")
			const at = cursor("demo", { block: "demo", level: "item", last: { demo: demo.id } }, () => key("space"))
			const item = { id: demo.id, label: demo.label, x: 0, y: 0, checked: !!m.value, onPress: key("space") }
			switch (demo.id) {
				case "button": return Button(h, at, item)
				case "checkbox": return Checkbox(h, at, item)
				case "switch": return Switch(h, at, item)
			}
		}
		return h.box.style({ flexDirection: "column", width: "100%", height: "100%", backgroundColor, paddingX: 1 }).onMount(Measure({}).pipe(Mount.map(Msg.Resize))).children(
			line("UiContext Showcase"),
			m.info && demo ? [line(demo.title), line(demo.description), line(support(demo)), line(install(demo, "tui")), line("Esc back")]
			: m.open && demo && embedded(demo.id) ? [line("Ctrl+B back · Ctrl+R reset"), h.box.key(`${demo.id}-${m.session}`).style({ flexGrow: 1, flexBasis: 0, minHeight: 0, overflow: "hidden" }).children(
				demo.id === "inbox" ? Inbox(h, {}) : demo.id === "tables" ? TablesTerminal(h, {}) : DashboardTerminal(h, {}))]
			: scene && demo ? [line(demo.title), h.box.style({ flexDirection: "column" }).children(scene.view(h)), line(scene.help), line("Esc back")]
			: m.open && demo?.id === "record-list" ? [line(demo.title), workView(h, m.workspace, m.height - 4),
				line(m.workspace.finding ? "Enter apply · Esc clear" : m.workspace.inspecting ? "Esc back" : m.workspace.work.draft ? "Enter edit · Esc back" : "/ find · r reset · Esc back")]
				: m.open && demo && selected ? [line(demo.label),
					selected.id === "rating" ? Rating(h, atChoice, selected.items) : selected.id === "radio-group" ? RadioGroup(h, atChoice, selected.items) : SegmentedControl(h, atChoice, selected.items),
					line(selected.summary), line("Arrows · Enter · r · Esc back")]
				: m.open && demo ? [line(demo.title), control(), line(status(demo, m.value)), line("Space use · r reset · Esc back")] : [
				line(`Search: ${m.query}${m.editing ? "_" : ""}`),
				line(`← ${groups[m.category]} → · i install`),
				...results.slice(offset, offset + size).map((item, index) => h.text.style({ fg, height: 1, truncate: true, wrapMode: "none" }).children(`${offset + index === m.index ? ">" : " "} ${item.category} / ${item.title}`)),
				!results.length && line("No results"),
				line(m.editing ? "Enter apply · Esc clear" : "↑↓ move · Enter open · / find"),
			],
			!m.info && !(m.open && demo && embedded(demo.id)) && m.nav.level !== "control" && !m.editing && !m.workspace.finding && m.workspace.nav.level !== "control" && line(`t ${m.light ? "dark" : "light"} · q quit`),
		)
	},
})

await Effect.runPromise(OpenTuiHost.run(App, {}))
process.exit(0)
