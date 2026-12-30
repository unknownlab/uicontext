import assert from "node:assert/strict"
import { OpenTui } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Schema } from "effect"
import { Mount, UiSchema } from "effect/ui"
import { actionKeys, cursor, Focus, point, start } from "../../src/tui/Actions.ts"
import { FieldRows, fieldItems } from "../../src/tui/Fields.ts"
import { Measure } from "../../src/tui/Measure.ts"

const State = Schema.Struct({ nav: Focus, height: Schema.Int, attempts: Schema.Int })
const Msg = UiSchema.TaggedEnum({ Move: { nav: Focus }, Resize: { height: Schema.Int }, Run: { item: Schema.String, action: Schema.String } })
const move = (nav: Focus) => Msg.Move({ nav })
const rows = fieldItems<typeof Msg.Type>({}, { fields: [
	{ key: "city", label: "City", kind: "text" }, { key: "progress", label: "Progress", kind: "number" },
], item: { id: "A", title: "Issue", values: { city: "東京", progress: 5 }, cells: { progress: { status: "error", note: "Offline", action: { id: "retry", label: "Retry" } } } },
	onAction: ({ item, action }) => Msg.Run({ item, action }) })
const Pane = OpenTui.component({ name: "FieldsPane", model: State, message: Msg }).make({
	init: () => ({ nav: point(start("fields"), "fields", rows.items[0]?.id), height: 7, attempts: 0 }),
	update: {
		Move: ($, { nav }) => $.evolve({ nav }), Resize: ($, { height }) => $.evolve({ height }),
		Run: ($, { item, action }) => item === "A" && action === "retry" ? $.evolve({ attempts: $.model.attempts + 1 }) : $.model,
	},
	subscriptions: ({ model }) => [actionKeys([{ id: "fields", x: 0, y: 0, items: rows.items }], model.nav, move)],
	view: (h, model) => h.box.style({ width: "100%", height: "100%" }).onMount(Measure({}).pipe(Mount.map(({ height }) => Msg.Resize({ height })))).children(
		FieldRows(h, cursor("fields", model.nav, move), rows, model.height)),
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Pane, {}, { width: 40, height: 7, useMouse: true })
	yield* app.render
	yield* app.settle
	assert.match(app.captureFrame(), /› City: 東京/u)
	yield* app.click(5, 2)
	yield* app.pressEnter
	assert.equal(app.root.model()?.attempts, 0)
	assert.match(app.captureFrame(), /Offline/u)
	yield* app.resize(20, 3)
	yield* app.pressArrow("down")
	assert.match(app.captureFrame(), /Retry/u)
	yield* app.pressEnter
	yield* app.resize(40, 7)
	yield* app.click(5, 3)
	assert.equal(app.root.model()?.attempts, 2)
	console.log("PASS OpenTUI field actions, pointer and resize")
}).pipe(Effect.scoped, Effect.runPromise)
