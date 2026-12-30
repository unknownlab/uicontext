import * as Native from "@effect/ui-native/Native"
import * as NativeApp from "@effect/ui-native/NativeApp"
import * as BackHandler from "@effect/ui-native/kit/BackHandler"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import type { Button } from "../../src/native/Button.ts"
import type { Checkbox } from "../../src/native/Checkbox.ts"
import type { Switch } from "../../src/native/Switch.ts"
import type { TextField } from "../../src/native/TextField.ts"
import type { DesktopField } from "../../src/native/desktop/TextField.ts"
import { ThemeProvider } from "../../src/native/Theme.ts"
import { activate, filter, status, type Demo } from "./catalog.ts"

const Msg = UiSchema.TaggedEnum({
	Find: { query: Schema.String }, Open: { id: Schema.String }, Back: {}, Use: {}, Reset: {}, Theme: {},
})
type Message = typeof Msg.Type
interface Views {
	button: typeof Button
	checkbox: typeof Checkbox
	toggle: typeof Switch
	search: (h: Native.H<Message>, props: { id: string, label: string, placeholder: string, value: string, onChange: (value: string) => Message }) => ReturnType<typeof TextField<Message> | typeof DesktopField<Message>>
}

export function register(items: Demo[], { button, checkbox, toggle, search }: Views, android = false) {
	const App = Native.component({
		name: "Showcase", props: Schema.Struct({}), message: Msg,
		model: Schema.Struct({ query: Schema.String, id: Schema.String, value: Schema.Int, dark: Schema.Boolean }),
	}).make({
		init: () => ({ query: "", id: "", value: 0, dark: false }),
		update: {
			Find: ($, { query }) => $.evolve({ query }),
			Open: ($, { id }) => $.evolve({ id, value: 0 }),
			Back: ($) => $.evolve({ id: "" }),
			Use: ($) => {
				const demo = items.find(({ id }) => id === $.model.id)
				return demo ? $.evolve({ value: activate(demo, $.model.value) }) : $.model
			},
			Reset: ($) => $.evolve({ value: 0 }),
			Theme: ($) => $.evolve({ dark: !$.model.dark }),
		},
		subscriptions: ({ model }) => [android && !!model.id && BackHandler.onPress(Msg.Back())],
		view: (h, m) => ThemeProvider(h, { props: { scheme: m.dark ? "dark" : "light" }, view: (t) => {
			const demo = items.find(({ id }) => id === m.id)
			const results = filter(items, m.query)
			const text = (value: string) => h.text.style({ ...t.type.body, color: t.color.fg }).children(value)
			const fixture = (item: Demo) => {
				const props = { testID: item.id, label: item.label, checked: !!m.value, onToggle: () => Msg.Use() }
				switch (item.id) {
					case "switch": return toggle(h, props)
					case "checkbox": return checkbox(h, props)
					case "button": return button(h, { label: item.label, onPress: Msg.Use() })
				}
			}
			return h.scroll.keyboardShouldPersistTaps("handled").style({ flex: 1, backgroundColor: t.color.panel }).children(
				h.view.style({ padding: t.space.lg, paddingTop: android ? 48 : t.space.lg, gap: t.space.md }).children(
					text("UiContext Showcase"),
					button(h, { label: m.dark ? "Light theme" : "Dark theme", onPress: Msg.Theme() }),
					demo ? [text(demo.title), fixture(demo), text(status(demo, m.value)),
						button(h, { label: "Reset", onPress: Msg.Reset() }), button(h, { label: "Back", onPress: Msg.Back() })] : [
						search(h, { id: "search", label: "Search", placeholder: "Find a component", value: m.query, onChange: (query) => Msg.Find({ query }) }),
						!results.length && text("No results"),
						...results.map(({ id, title, category }) => button(h, { label: `${category}: ${title}`, onPress: Msg.Open({ id }) }).key(id)),
					],
				),
			)
		} }),
	})
	NativeApp.register(NativeApp.mount(App, {}))
}
