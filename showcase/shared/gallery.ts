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
import { LayoutProvider } from "../../src/native/Layout.ts"
import { ThemeProvider, themeSource } from "../../src/native/Theme.ts"
import { activate, categories, choices, filter, install, options, status, support, type Demo } from "./catalog.ts"
import { render, scene, Scene, type Scenes } from "./scenes.ts"

import type { Rating } from "../../src/native/Rating.ts"
import type { RadioGroup } from "../../src/native/RadioGroup.ts"
import type { DesktopSegmentedControl } from "../../src/native/desktop/SegmentedControl.ts"
import type { SegmentedControl } from "../../src/native/SegmentedControl.ts"
import { commands, edit, Editor, editor, pick, save, select } from "./editors.ts"
import { attachment, changeWork, deleteWork, listProps, newWork, undoWork } from "./work.ts"

export const Msg = UiSchema.TaggedEnum({
	Scene: { scene: Scene }, Category: { category: Schema.String },
	Rate: { score: Schema.NullOr(Schema.Int) }, Choose: { choice: Schema.String },
	...commands, Query: { query: Schema.String }, Change: { key: Schema.String, value: Schema.String },
	Find: { query: Schema.String }, Open: { id: Schema.String }, Back: {}, Use: {}, Reset: {}, Theme: {},
})
type Message = typeof Msg.Type
export interface Views extends Scenes {
	files: (h: Native.H<Message>, props: ReturnType<typeof attachment>["props"]) => Native.NoTextInput<Message>
	list: (h: Native.H<Message>, m: Editor) => Native.NoTextInput<Message>
	form: (h: Native.H<Message>, m: Editor) => Native.NoTextInput<Message>
	rating: typeof Rating
	radio: typeof RadioGroup
	segments: typeof SegmentedControl | typeof DesktopSegmentedControl
	button: typeof Button
	checkbox: typeof Checkbox
	toggle: typeof Switch
	search: (h: Native.H<Message>, props: { id: string, label: string, placeholder: string, value: string, onChange: (value: string) => Message }) => ReturnType<typeof TextField<Message> | typeof DesktopField<Message>>
}

export function register(items: Demo[], views: Views, android = false) {
	NativeApp.register(NativeApp.mount(gallery(items, views, android), {}))
}

export function gallery(items: Demo[], views: Views, android = false) {
	const { button, checkbox, toggle, search, list, form, radio, rating, segments } = views
	const groups = categories(items)
	const fresh = () => ({ value: 0, workspace: editor(), score: null, choice: "", scene: scene() })
	const App = Native.component({
		name: "Showcase", reads: { theme: themeSource }, props: Schema.Struct({ embeddedDark: Schema.optional(Schema.Boolean) }), message: Msg,
		model: Schema.Struct({ scene: Scene, category: Schema.String, session: Schema.Int, workspace: Editor, score: Schema.NullOr(Schema.Int), choice: Schema.String, query: Schema.String, id: Schema.String, value: Schema.Int, dark: Schema.Boolean }),
	}).make({
		init: () => ({ ...fresh(), category: "All", session: 0, query: "", id: "", dark: false }),
		update: {
			Find: ($, { query }) => $.evolve({ query }),
			Open: ($, { id }) => $.evolve({ id, ...fresh() }),
			Category: ($, { category }) => $.evolve({ category }),
			Scene: ($, { scene }) => $.evolve({ scene }),
			Rate: ($, { score }) => $.evolve({ score }),
			Choose: ($, { choice }) => $.evolve({ choice, scene: { ...$.model.scene, page: 1 } }),
			Query: ($, { query }) => $.evolve({ workspace: { ...$.model.workspace, work: { ...$.model.workspace.work, query } } }),
			NewRecord: ($) => $.evolve({ workspace: editor(newWork($.model.workspace.work), $.model.workspace.session + 1), choice: "" }),
			DeleteRecord: ($) => $.evolve({ workspace: editor(deleteWork($.model.workspace.work), $.model.workspace.session + 1), scene: scene() }),
			UndoRecord: ($) => $.evolve({ workspace: editor(undoWork($.model.workspace.work), $.model.workspace.session + 1) }),
			Preview: ($) => $.evolve({ choice: $.model.choice ? "" : "preview" }),
			Select: ($, { id }) => $.evolve({ workspace: select($.model.workspace, id), choice: "" }),
			Change: ($, { key, value }) => $.evolve({ workspace: { ...$.model.workspace, work: changeWork($.model.workspace.work, key, value) } }),
			Edit: ($, { intent }) => $.evolve({ workspace: edit($.model.workspace, intent) }),
			Pick: ($, { intent }) => $.evolve({ workspace: pick($.model.workspace, intent) }),
			Save: ($) => $.evolve({ workspace: save($.model.workspace) }),
			Back: ($) => {
				if ($.model.id === "split-view" && $.model.choice) return $.evolve({ choice: "" })
				const s = $.model.scene
				if (s.overlay || s.context.open) return $.evolve({ scene: { ...s, overlay: false, context: scene().context } })
				const { work, session, detail, picker } = $.model.workspace
				if (detail.draft || picker.draft) return $.evolve({ workspace: editor(work, session + 1) })
				return work.draft ? $.evolve({ workspace: editor({ ...work, draft: null, error: "" }, session) }) : $.evolve({ id: "" })
			},
			Use: ($) => {
				const demo = items.find(({ id }) => id === $.model.id)
				return demo ? $.evolve({ value: activate(demo, $.model.value) }) : $.model
			},
			Reset: ($) => $.evolve({ ...fresh(), session: $.model.session + 1 }),
			Theme: ($) => $.evolve({ dark: !$.model.dark }),
		},
		subscriptions: ({ model }) => [android && !!model.id && !items.some((item) => item.id === model.id && item.category === "Templates") && BackHandler.onPress(Msg.Back())],
		view: (h, m) => LayoutProvider(h, { view: () => ThemeProvider(h, { props: { scheme: (h.props.embeddedDark ?? m.dark) ? "dark" : "light" }, view: (t) => {
			const demo = items.find(({ id }) => id === m.id)
			const results = filter(items, m.query, m.category, android ? "native" : "desktop")
			const text = (value: string) => h.text.style({ ...t.type.body, color: t.color.fg }).children(value)
			const fixture = (item: Demo) => {
				const props = { testID: item.id, label: item.label, checked: !!m.value, onToggle: () => Msg.Use() }
				switch (item.id) {
					case "rating": return rating(h, { label: item.label, value: m.score, clearable: true, onChange: (score) => Msg.Rate({ score }) })
					case "radio-group": case "segmented-control": {
						const render = item.id === "radio-group" ? radio : segments
						return render(h, { label: item.label, options: options(item.id), value: m.choice || choices[item.id][0], onChange: (choice) => Msg.Choose({ choice }) })
					}
					case "record-list": {
						const { work, detail, picker } = m.workspace
						if (work.draft) return h.view.style({ gap: t.space.md }).children(form(h, m.workspace),
							!!work.error && text(work.error).prop("role", "alert"),
							!detail.draft && !picker.draft && [button(h, { label: work.failed ? "Retry" : "Save record", onPress: Msg.Save() }),
								h.view.style({ gap: t.space.sm }).children(text("Draft export"), views.files(h, attachment(work.draft).props), m.choice === "preview" && text(attachment(work.draft).body)),
								work.rows.some((row) => row.id === work.draft?.id) && h.view.style({ minHeight: m.scene.overlay ? 280 : 44 }).children(
									views.trigger(h, { id: "delete-work", label: "Delete record", open: m.scene.overlay }, Msg.Scene({ scene: { ...m.scene, overlay: true } })),
									views.confirm(h, { key: "delete-work", open: m.scene.overlay, title: "Delete record?", description: `Remove ${work.draft.id} and discard edits.`, confirmLabel: "Delete", onCancel: Msg.Back(), onConfirm: Msg.DeleteRecord() }))])
						return h.view.style({ gap: t.space.md }).children(search(h, { id: "records", label: "Find records", placeholder: "Title or status", value: work.query, onChange: (query) => Msg.Query({ query }) }),
							listProps(work).records.length ? list(h, m.workspace) : text("No results"), button(h, { label: "New record", onPress: Msg.NewRecord() }),
							!!work.previous && button(h, { label: "Undo change", onPress: Msg.UndoRecord() }))
					}
					case "switch": return toggle(h, props)
					case "checkbox": return checkbox(h, props)
					case "button": return button(h, { label: item.label, onPress: Msg.Use() })
					default: return render(Msg, h, item.id, m.scene, m.choice, views, items, text)
				}
			}
			const metadata = demo && [text(demo.description), text(`Demo: ${support(demo)}`), text(install(demo, android ? "native" : "desktop")).prop("selectable", true)]
			const controls = [button(h, { label: "Reset", onPress: Msg.Reset() }), button(h, { label: "Back", onPress: Msg.Back() })]
			if (demo?.category === "Templates" && views.app) return h.view.style({ flex: 1, backgroundColor: t.color.panel }).children(
				h.view.style({ flexDirection: "row", paddingTop: android ? 40 : 0, flexWrap: "wrap" }).children(...controls, button(h, { label: m.dark ? "Light theme" : "Dark theme", onPress: Msg.Theme() })),
				h.view.key(String(m.session)).style({ flex: 1 }).children(views.app(h, demo.id)), h.scroll.style({ maxHeight: 90 }).children(metadata))
			return h.scroll.keyboardShouldPersistTaps("handled").style({ flex: 1, backgroundColor: t.color.panel }).children(
				h.view.style({ padding: t.space.lg, paddingTop: android ? 48 : t.space.lg, gap: t.space.md }).children(
					text(h.props.embeddedDark === undefined ? "UiContext Showcase" : "Components"),
					h.props.embeddedDark === undefined && button(h, { label: m.dark ? "Light theme" : "Dark theme", onPress: Msg.Theme() }),
					demo ? [text(demo.title), h.view.key(`${demo.id}-${m.session}`).style({ gap: t.space.md, ...(demo.id === "dialog" ? { minHeight: 300 } : {}) }).children(fixture(demo)), ["button", "checkbox", "switch", "rating", "radio-group", "segmented-control"].includes(demo.id) && text(demo.id === "rating" ? `Score: ${m.score ?? "—"}` : demo.id === "radio-group" || demo.id === "segmented-control" ? `Selected: ${m.choice || choices[demo.id][0]}` : status(demo, m.value)),
						...controls, ...metadata ?? []] : [
						search(h, { id: "search", label: "Search", placeholder: "Find a component", value: m.query, onChange: (query) => Msg.Find({ query }) }),
						button(h, { label: `Category: ${m.category}`, onPress: Msg.Category({ category: groups[(groups.indexOf(m.category) + 1) % groups.length] ?? "All" }) }),
						!results.length && text("No results"),
						...results.map(({ id, title, category }) => button(h, { label: `${category}: ${title}`, onPress: Msg.Open({ id }) }).key(id)),
					],
				),
			)
		} }) }),
	})
	return App
}
