import assert from "node:assert/strict"
import { OpenTui, OpenTuiSubscription } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Schema } from "effect"
import { Mount, UiSchema } from "effect/ui"
import { logIndex, LogViewer, moveLog } from "../../src/tui/LogViewer.ts"
import { Measure } from "../../src/tui/Measure.ts"

const index = logIndex(Array.from({ length: 10_000 }, (_, i) => ({
	id: `${i}`, time: "2026-12-05T09:14:03.218Z", source: "worker", level: "warn" as const, message: `行 ${i}\ntrace`,
})))
const Msg = UiSchema.TaggedEnum({ Picked: { cursor: Schema.NullOr(Schema.String) }, Measured: { width: Schema.Int, height: Schema.Int } })
const Pane = OpenTui.component({ name: "LogPane", message: Msg, model: Schema.Struct({ width: Schema.Int, height: Schema.Int, cursor: Schema.NullOr(Schema.String) }) }).make({
	init: () => ({ width: 20, height: 3, cursor: null }),
	update: {
		Picked: ($, { cursor }) => $.evolve({ cursor }),
		Measured: ($, { width, height }) => $.evolve({ width, height }),
	},
	subscriptions: ({ model }) => [OpenTuiSubscription.onKeyPress<typeof Msg.Type>((e) => {
		const cursor = moveLog(index, model.cursor, e.key, model.height)
		return cursor === model.cursor ? undefined : Msg.Picked({ cursor })
	})],
	view: (h, model) => h.box.style({ width: "100%", height: "100%" }).onMount(Measure({}).pipe(Mount.map(Msg.Measured))).children(
		LogViewer(h, { ...model, index, empty: "Nothing here", timeZone: "UTC", onSelect: (cursor) => Msg.Picked({ cursor }) })),
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Pane, {}, { width: 76, height: 6, useMouse: true })
	yield* app.render
	yield* app.settle
	assert.match(app.captureFrame(), /09:14:03.218 WRN worker 行 9999 ↵ trace/u)
	yield* app.click(3, 1)
	assert.equal(app.root.model()?.cursor, "9995")
	yield* app.pressArrow("up")
	assert.equal(app.root.model()?.cursor, "9994")
	yield* app.resize(20, 3)
	yield* app.settle
	assert.match(app.captureFrame(), /WRN 行 9994/u)
	assert.doesNotMatch(app.captureFrame(), /worker|9999/u)
	yield* app.pressKey("END")
	assert.equal(app.root.model()?.cursor, null)
	assert.match(app.captureFrame(), /行 9999/u)
}).pipe(Effect.scoped, Effect.runPromise)
console.log("PASS terminal log")
