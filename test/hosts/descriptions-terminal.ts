import assert from "node:assert/strict"
import { OpenTui } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Schema } from "effect"
import { Mount, UiSchema } from "effect/ui"
import { actionKeys, cursor, Focus, point, start } from "../../src/tui/Actions.ts"
import { DescriptionList, descriptionItems } from "../../src/tui/DescriptionList.ts"
import { Measure } from "../../src/tui/Measure.ts"

const State = Schema.Struct({ nav: Focus, width: Schema.Int, height: Schema.Int, writes: Schema.Array(Schema.String) })
const Msg = UiSchema.TaggedEnum({ Move: { nav: Focus }, Resize: { width: Schema.Int, height: Schema.Int }, Copy: { value: Schema.String } })
const move = (nav: Focus) => Msg.Move({ nav })
const list = (width: number) => descriptionItems<typeof Msg.Type>({}, {
	label: "Order", layout: "columns", width, onCopy: (value) => Msg.Copy({ value }), items: [
		{ term: "Number", value: "#10482", copy: "10482" }, { term: "Total", value: "$25", hint: "Paid" },
		{ id: "home", term: "City", value: "Kyoto" }, { id: "work", term: "City", value: "東京", copy: "東京 / JP" },
		{ term: "Last", value: "A very long tracking number that cannot fit", copy: "AB123" },
	],
})
const Pane = OpenTui.component({ name: "DescriptionPane", model: State, message: Msg }).make({
	init: () => ({ nav: point(start("facts"), "facts", "Number"), width: 80, height: 7, writes: [] }),
	update: {
		Move: ($, { nav }) => $.evolve({ nav }), Resize: ($, { width, height }) => $.evolve({ width, height }),
		Copy: ($, { value }) => $.evolve({ writes: [...$.model.writes, value] }),
	},
	subscriptions: ({ model }) => [actionKeys([{ id: "facts", x: 0, y: 0, items: list(model.width).items }], model.nav, move)],
	view: (h, model) => h.box.style({ width: "100%", height: "100%" }).onMount(Measure({}).pipe(Mount.map(Msg.Resize))).children(
		DescriptionList(h, cursor("facts", model.nav, move), list(model.width), model.height)),
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Pane, {}, { width: 80, height: 7 })
	yield* app.render
	yield* app.settle
	yield* app.pressArrow("right")
	assert.match(app.captureFrame(), /Total: \$25 · Paid/u)
	yield* app.pressEnter
	assert.deepEqual(app.root.model()?.writes, [])
	yield* app.pressArrow("down")
	yield* app.resize(25, 4)
	assert.equal(app.root.model()?.nav.last.facts, "work")
	assert.match(app.captureFrame(), /› City: 東京/u)
	yield* app.pressEnter
	yield* app.pressArrow("down")
	assert.match(app.captureFrame(), /› Last:/u)
	assert.match(app.captureFrame().replace(/\s/gu, ""), /Last:Averylongtrackingnumberthatcannotfit/u)
	yield* app.pressEnter
	yield* app.resize(80, 7)
	yield* app.click(4, 1)
	assert.equal(app.root.model()?.nav.last.facts, "Number")
	assert.deepEqual(app.root.model()?.writes, ["東京 / JP", "AB123"])
	yield* app.click(36, 1)
	assert.deepEqual(app.root.model()?.writes, ["東京 / JP", "AB123", "10482"])
	console.log("PASS OpenTUI descriptions, copy and resize")
}).pipe(Effect.scoped, Effect.runPromise)
