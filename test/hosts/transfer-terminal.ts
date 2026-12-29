import assert from "node:assert/strict"
import { OpenTui } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { actionKeys, cursor, Focus, point, start } from "../../src/tui/Actions.ts"
import { TransferList, transferItems } from "../../src/tui/TransferList.ts"

const items = [{ id: "fixed", label: "Order", disabled: true }, { id: "a", label: "Date" }, { id: "b", label: "Status", description: "Progress" }]
const ids = Schema.Array(Schema.String)
const State = Schema.Struct({ nav: Focus, query: Schema.String, ticked: ids, chosen: ids })
const Msg = UiSchema.TaggedEnum({ Move: { nav: Focus }, Filter: { query: Schema.String }, Tick: { ticked: ids }, Change: { chosen: ids } })
type Message = typeof Msg.Type
const move = (nav: Focus): Message => Msg.Move({ nav })
const list = (m: typeof State.Type) => transferItems<Message>({ items, chosen: m.chosen }, "available", {
	query: m.query, ticked: m.ticked, onQuery: (query) => Msg.Filter({ query }), onTick: (ticked) => Msg.Tick({ ticked }), onChange: (chosen) => Msg.Change({ chosen }),
})
const Panel = OpenTui.component({ name: "TerminalTransfer", message: Msg, model: State }).make({
	init: () => ({ nav: point(start("fields"), "fields", "all"), query: "", ticked: [], chosen: [] }),
	update: {
		Move: ($, { nav }) => $.evolve({ nav }), Filter: ($, { query }) => $.evolve({ query }), Tick: ($, { ticked }) => $.evolve({ ticked }),
		Change: ($, { chosen }) => $.evolve({ chosen, ticked: $.model.ticked.filter((id) => !chosen.includes(id)) }),
	},
	subscriptions: ({ model }) => [actionKeys([{ id: "fields", x: 0, y: 0, items: list(model).items }], model.nav, move)],
	view: (h, m) => TransferList(h, cursor("fields", m.nav, move), list(m), 3),
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Panel, {}, { width: 42, height: 8, useMouse: true })
	yield* app.render
	yield* app.settle
	yield* app.pressEnter
	assert.deepEqual(app.root.model()?.ticked, ["a", "b"])
	yield* app.pressArrow("up")
	yield* app.pressEnter
	yield* app.typeText("prog")
	yield* app.resize(30, 7)
	assert.match(app.captureFrame(), /Status · Progress/u)
	yield* app.pressEscape
	for (let i = 0; i < 3; i++) yield* app.pressArrow("down")
	assert.match(app.captureFrame(), /› Move ticked to Selected/u)
	yield* app.pressEnter
	assert.deepEqual(app.root.model()?.chosen, ["b"])
	assert.deepEqual(app.root.model()?.ticked, ["a"])
	assert.match(app.captureFrame(), /No matches/u)
	console.log("PASS terminal transfer")
}).pipe(Effect.scoped, Effect.runPromise)
