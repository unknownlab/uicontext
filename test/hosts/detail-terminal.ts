import assert from "node:assert/strict"
import { OpenTui } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Schema } from "effect"
import { Mount, UiSchema } from "effect/ui"
import { actionKeys, cursor, Focus, point, start } from "../../src/tui/Actions.ts"
import { Detail, detailItems, DetailIntent, DetailState, detailState, detailStep } from "../../src/tui/Detail.ts"
import { Measure } from "../../src/tui/Measure.ts"

const record = { id: "A", title: "東京", values: {} }
const fields = [{ key: "hours", kind: "number", label: "Hours" }, { key: "city", kind: "select", label: "City", options: [{ value: "tokyo", label: "東京" }] }] as const
const State = Schema.Struct({ nav: Focus, detail: DetailState, height: Schema.Int, saved: Schema.Array(Schema.String) })
const Msg = UiSchema.TaggedEnum({ Move: { nav: Focus }, Resize: { height: Schema.Int }, Edit: { intent: DetailIntent } })
const move = (nav: Focus) => Msg.Move({ nav })
const props = { record, fields, look: "compact" as const }
const list = (state: DetailState) => detailItems<typeof Msg.Type>({}, props, state, (intent) => Msg.Edit({ intent }))
const Pane = OpenTui.component({ name: "DetailPane", model: State, message: Msg }).make({
	init: () => ({ nav: point(start("record"), "record", "field:hours"), detail: detailState("A", "test"), height: 7, saved: [] }),
	update: {
		Move: ($, { nav }) => $.evolve({ nav }), Resize: ($, { height }) => $.evolve({ height }),
		Edit: ($, { intent }) => {
			const { detail, nav, saved } = $.model
			const { state, event } = detailStep(props, detail, intent)
			const next = state.draft && !detail.draft ? point(nav, "record", "input", true)
				: !state.draft && detail.draft ? point(nav, "record", `field:${detail.draft.key}`) : nav
			return $.evolve({ nav: next, detail: state, saved: event?._tag === "RequestedEdit" ? [...saved, String(event.value)] : saved })
		},
	},
	subscriptions: ({ model }) => [actionKeys([{ id: "record", x: 0, y: 0, items: list(model.detail).items }], model.nav, move)],
	view: (h, model) => h.box.style({ width: "100%", height: "100%" }).onMount(Measure({}).pipe(Mount.map(({ height }) => Msg.Resize({ height })))).children(
		Detail(h, cursor("record", model.nav, move), list(model.detail), model.height)),
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Pane, {}, { width: 44, height: 7, useMouse: true })
	yield* app.render
	yield* app.settle
	assert.match(app.captureFrame(), /東京/u)
	yield* app.pressEnter
	yield* app.pressKey("4")
	yield* app.resize(24, 5)
	yield* app.pressKey("2")
	assert.equal(app.root.model()?.detail.draft?.text, "42")
	assert.match(app.captureFrame(), /42/u)
	yield* app.pressEnter
	assert.deepEqual(app.root.model()?.saved, ["42"])
	yield* app.pressArrow("down")
	yield* app.pressEnter
	yield* app.resize(44, 8)
	assert.match(app.captureFrame(), /1 東京/u)
	yield* app.pressKey("1")
	assert.deepEqual(app.root.model()?.saved, ["42", "tokyo"])
	assert.equal(app.root.model()?.nav.last.record, "field:city")
	console.log("PASS OpenTUI detail edit, resize, digit pick and focus return")
}).pipe(Effect.scoped, Effect.runPromise)
