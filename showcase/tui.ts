import { OpenTui, OpenTuiCommand, OpenTuiHost, OpenTuiSubscription } from "@effect/ui-opentui"
import { RGBA } from "@opentui/core"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { cursor } from "../src/tui/Actions.ts"
import { Button } from "../src/tui/Button.ts"
import { Checkbox } from "../src/tui/Checkbox.ts"
import { Switch } from "../src/tui/Switch.ts"
import { activate, catalog, filter, status } from "./shared/catalog.ts"

const items = catalog("tui", ["switch-tui", "checkbox-tui", "button-tui"])
const Msg = UiSchema.TaggedEnum({ Key: { key: Schema.String } })
const key = (key: string) => Msg.Key({ key })
const App = OpenTui.component({
	name: "Showcase",
	model: Schema.Struct({ query: Schema.String, editing: Schema.Boolean, index: Schema.Int, open: Schema.Boolean, value: Schema.Int, light: Schema.Boolean }),
	message: Msg,
}).make({
	init: () => ({ query: "", editing: false, index: 0, open: false, value: 0, light: false }),
	update: {
		Key: ($, { key }) => {
			const m = $.model
			const results = filter(items, m.query)
			const demo = results[m.index]
			if (m.editing) {
				if (key === "escape") return $.evolve({ query: "", editing: false, index: 0 })
				if (key === "return") return $.evolve({ editing: false })
				if (key === "backspace") return $.evolve({ query: m.query.slice(0, -1), index: 0 })
				return /^[a-z0-9 ]$/iu.test(key) ? $.evolve({ query: (m.query + key).slice(0, 40), index: 0 }) : m
			}
			if (key === "q") return $.run(OpenTuiCommand.quit())
			if (key === "t") return $.evolve({ light: !m.light })
			if (key === "escape") return m.open ? $.evolve({ open: false }) : $.evolve({ query: "", index: 0 })
			if (m.open && demo) {
				if (key === "r") return $.evolve({ value: 0 })
				return key === "space" || key === "return" ? $.evolve({ value: activate(demo, m.value) }) : m
			}
			if (key === "/") return $.evolve({ editing: true })
			if (key === "return" && demo) return $.evolve({ open: true, value: 0 })
			if (results.length && (key === "up" || key === "down")) return $.evolve({ index: (m.index + (key === "up" ? -1 : 1) + results.length) % results.length })
			return m
		},
	},
	subscriptions: ({ model }) => [OpenTuiSubscription.onKeyPress((e) => e.ctrl || e.meta ? undefined : key(model.editing && e.key === "space" ? " " : e.sequence === "/" ? "/" : e.key))],
	view: (h, m) => {
		const results = filter(items, m.query)
		const demo = results[m.index]
		const fg = RGBA.fromIndex(m.light ? 0 : 15)
		const backgroundColor = RGBA.fromIndex(m.light ? 15 : 0)
		const line = (text: string) => h.text.style({ fg }).children(text)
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
		return h.box.style({ flexDirection: "column", width: "100%", height: "100%", backgroundColor, paddingX: 1 }).children(
			line("UiContext Showcase"),
			m.open && demo ? [line(demo.title), control(), line(status(demo, m.value)), line("Space use · r reset · Esc back")] : [
				line(`Search: ${m.query}${m.editing ? "_" : ""}`),
				...results.map((item, index) => line(`${index === m.index ? ">" : " "} ${item.category} / ${item.title}`)),
				!results.length && line("No results"),
				line(m.editing ? "Enter apply · Esc clear" : "↑↓ move · Enter open · / find"),
			],
			!m.editing && line(`t ${m.light ? "dark" : "light"} · q quit`),
		)
	},
})

await Effect.runPromise(OpenTuiHost.run(App, {}))
process.exit(0)
