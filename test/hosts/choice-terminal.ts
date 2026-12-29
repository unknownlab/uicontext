import assert from "node:assert/strict"
import { OpenTui } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Schema } from "effect"
import { Mount, UiSchema } from "effect/ui"
import { Thumb } from "../../src/domain/Thumb.ts"
import { actionKeys, type ActionBlock, cursor, Focus, point, start } from "../../src/tui/Actions.ts"
import { Banner, bannerItems } from "../../src/tui/Banner.ts"
import { ButtonGroup, buttonItems } from "../../src/tui/ButtonGroup.ts"
import { CheckboxGroup, checkboxItems } from "../../src/tui/CheckboxGroup.ts"
import { FavoriteButton, type FavoriteItem } from "../../src/tui/FavoriteButton.ts"
import { Kbd } from "../../src/tui/Kbd.ts"
import { KeyHints } from "../../src/tui/KeyHints.ts"
import { Measure } from "../../src/tui/Measure.ts"
import { SegmentedControl, segmentItems } from "../../src/tui/SegmentedControl.ts"
import { Thumbs, thumbItems } from "../../src/tui/Thumbs.ts"
import { Toggle, type ToggleItem } from "../../src/tui/Toggle.ts"
import { ToggleGroup, toggleItems } from "../../src/tui/ToggleGroup.ts"

const State = Schema.Struct({ nav: Focus, width: Schema.Int, result: Schema.String, mode: Schema.String, changes: Schema.Int,
	marks: Schema.Array(Schema.String), topics: Schema.Array(Schema.String), pinned: Schema.Boolean, starred: Schema.Boolean,
	rating: Schema.NullOr(Thumb), banner: Schema.Boolean })
const Msg = UiSchema.TaggedEnum({ Move: { nav: Focus }, Measure: { width: Schema.Int }, Result: { value: Schema.String },
	Mode: { value: Schema.String }, Marks: { value: Schema.Array(Schema.String) }, Topics: { value: Schema.Array(Schema.String) },
	Pin: {}, Star: {}, Rate: { rating: Schema.NullOr(Thumb) }, Dismiss: {} })
type Message = typeof Msg.Type
const move = (nav: Focus): Message => Msg.Move({ nav })
const result = (value: string): Message => Msg.Result({ value })
const controls = (m: typeof State.Type) => {
	const orientation = m.width < 48 ? "vertical" : "horizontal"
	const buttons = buttonItems<Message>({ orientation, buttons: [
		{ id: "save", label: "Save", onPress: result("save") }, { id: "sync", label: "Sync", busy: true, onPress: result("wrong") },
		{ id: "send", label: "Send", onPress: result("send") },
	] })
	const pin: ToggleItem<Message> = { id: "pin", x: 0, y: 0, label: "Pin", pressed: m.pinned, onPress: Msg.Pin() }
	const marks = toggleItems<Message>({ orientation, multiple: true, value: m.marks, onChange: (value) => Msg.Marks({ value }),
		items: [{ value: "b", label: "Bold" }, { value: "u", label: "Underline", disabled: true }, { value: "i", label: "Italic" }] })
	const modes = segmentItems<Message, string>({ orientation, locale: "de", value: m.mode, onChange: (value) => Msg.Mode({ value }),
		options: [{ value: "a", label: "Inbox", count: 1234 }, { value: "b", label: "Archive" }] })
	const topics = checkboxItems<Message>({ all: "All", value: m.topics, max: 2, min: 2, showErrors: true,
		options: [{ value: "fixed", label: "Fixed", disabled: true }, { value: "all", label: "News" }, { value: "tips", label: "Tips" }],
		onChange: (value) => Msg.Topics({ value }) })
	const star: FavoriteItem<Message> = { id: "star", x: 0, y: 0, label: "Inbox", on: m.starred, onPress: Msg.Star() }
	const thumbs = thumbItems<Message>({ orientation, rating: m.rating, onRate: (rating) => Msg.Rate({ rating }) })
	const banner = bannerItems<Message>({ title: "Save failed", tone: "danger", orientation,
		action: { label: "Retry", onPress: result("retry") }, onDismiss: Msg.Dismiss() })
	const blocks: ActionBlock<Message>[] = [buttons, [pin], marks, modes, topics.items, [star], thumbs, m.banner ? banner.items : []]
		.map((items, y) => ({ id: String(y), x: 0, y, items }))
	return { blocks, buttons, pin, marks, modes, topics, star, thumbs, banner }
}
const Panel = OpenTui.component({ name: "TerminalChoicesPanel", message: Msg, model: State }).make({
	init: () => ({ nav: point(start("0"), "0", "save"), width: 64, result: "", mode: "a", changes: 0, marks: ["b"], topics: ["fixed"],
		pinned: false, starred: false, rating: null, banner: true }),
	update: {
		Move: ($, { nav }) => $.evolve({ nav }), Measure: ($, { width }) => $.evolve({ width }), Result: ($, { value }) => $.evolve({ result: value }),
		Mode: ($, { value }) => $.evolve({ mode: value, changes: $.model.changes + 1 }), Marks: ($, { value }) => $.evolve({ marks: value }),
		Topics: ($, { value }) => $.evolve({ topics: value }), Pin: ($) => $.evolve({ pinned: !$.model.pinned }),
		Star: ($) => $.evolve({ starred: !$.model.starred }), Rate: ($, { rating }) => $.evolve({ rating }),
		Dismiss: ($) => $.evolve({ banner: false, nav: point($.model.nav, "0", "save") }),
	},
	subscriptions: ({ model }) => [actionKeys(controls(model).blocks, model.nav, move)],
	view: (h, m) => {
		const c = controls(m)
		const at = (index: number) => cursor(String(index), m.nav, move)
		return h.box.style({ width: "100%", height: "100%", flexDirection: "column" }).onMount(Measure({}).pipe(Mount.map(Msg.Measure))).children(
			ButtonGroup(h, at(0), c.buttons), Toggle(h, at(1), c.pin), ToggleGroup(h, at(2), c.marks, m.width < 48 ? 1 : 3),
			SegmentedControl(h, at(3), c.modes), CheckboxGroup(h, at(4), c.topics), FavoriteButton(h, at(5), c.star),
			Thumbs(h, at(6), c.thumbs), m.banner && Banner(h, at(7), c.banner),
			Kbd(h, "mod+shift+p"),
			KeyHints(h, { hints: [{ keys: m.width < 48 ? ["up", "down"] : ["left", "right"], label: "Move" }, { keys: "enter", label: "Apply" }] }),
		)
	},
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Panel, {}, { width: 64, height: 24, useMouse: true })
	const state = () => { const m = app.root.model(); assert.ok(m); return m }
	const click = (text: string) => {
		const lines = app.captureFrame().split("\n")
		const y = lines.findIndex((line) => line.includes(text))
		const line = lines[y]
		assert.ok(line, `${text}\n${app.captureFrame()}`)
		return app.click(line.indexOf(text) + 1, y)
	}
	const next = Effect.gen(function* () { yield* app.pressEscape; yield* app.pressArrow("down"); yield* app.pressEnter })
	yield* app.render
	yield* app.settle
	assert.match(app.captureFrame(), /● Inbox 1\.234/u)
	assert.match(app.captureFrame(), /Ctrl\+Shift\+P/u)
	assert.match(app.captureFrame(), /←\/→ Move   Enter Apply/u)
	yield* click("Sync")
	assert.equal(state().result, "")
	yield* app.pressArrow("right")
	yield* app.pressEnter
	assert.equal(state().result, "send")
	yield* next
	yield* app.pressEnter
	assert.match(app.captureFrame(), /\[●\] Pin/u)
	yield* next
	yield* app.pressArrow("right")
	yield* app.pressEnter
	assert.deepEqual(state().marks, ["b", "i"])
	yield* app.resize(36, 24)
	yield* app.settle
	assert.match(app.captureFrame(), /› \[●\] Italic/u)
	assert.doesNotMatch(app.captureFrame(), /Bold/u)
	assert.match(app.captureFrame(), /↑\/↓ Move   Enter Apply/u)
	yield* app.pressArrow("up")
	yield* app.pressEnter
	assert.deepEqual(state().marks, ["i"])
	yield* next
	yield* app.pressEnter
	assert.equal(state().changes, 0)
	yield* app.pressArrow("down")
	yield* app.pressEnter
	assert.equal(state().mode, "b")
	assert.equal(state().changes, 1)
	assert.match(app.captureFrame(), /Choose at least 2/u)
	yield* click("All 1/3")
	assert.deepEqual(state().topics, ["fixed"])
	yield* next
	yield* app.pressEnter
	assert.deepEqual(state().topics, ["fixed", "all"])
	yield* click("Tips")
	assert.deepEqual(state().topics, ["fixed", "all"])
	yield* app.pressEnter
	yield* click("Tips")
	assert.deepEqual(state().topics, ["fixed", "tips"])
	yield* click("Add to favorites")
	assert.match(app.captureFrame(), /Remove from favorites: Inbox/u)
	yield* click("Helpful")
	assert.equal(state().rating, "up")
	yield* click("Not helpful")
	assert.equal(state().rating, "down")
	yield* click("Not helpful")
	assert.equal(state().rating, null)
	yield* click("Retry")
	assert.equal(state().result, "retry")
	yield* click("Dismiss")
	assert.doesNotMatch(app.captureFrame(), /Save failed/u)
	assert.match(app.captureFrame(), /› \[ Save \]/u)
}).pipe(Effect.scoped, Effect.runPromise)
console.log("PASS terminal choices")
