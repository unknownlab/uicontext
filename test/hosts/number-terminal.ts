import assert from "node:assert/strict"
import { OpenTui } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { actionKeys, cursor, Focus, point, start } from "../../src/tui/Actions.ts"
import { NumberInput, numberItems } from "../../src/tui/NumberInput.ts"

const State = Schema.Struct({ nav: Focus, draft: Schema.NullOr(Schema.String), value: Schema.NullOr(Schema.Finite) })
const Msg = UiSchema.TaggedEnum({ Move: { nav: Focus }, Draft: { draft: Schema.String }, Commit: { value: Schema.NullOr(Schema.Finite) } })
type Message = typeof Msg.Type
const move = (nav: Focus): Message => Msg.Move({ nav })
const list = (m: typeof State.Type) => numberItems<Message>({ label: "Rate", draft: m.draft, value: m.value, max: 1.5, step: 0.1, locale: "de-DE",
	onDraft: (draft) => Msg.Draft({ draft }), onCommit: (value) => Msg.Commit({ value }) })
const Panel = OpenTui.component({ name: "TerminalNumber", message: Msg, model: State }).make({
	init: () => ({ nav: point(start("fields"), "fields", "value"), draft: null, value: null }),
	update: { Move: ($, { nav }) => $.evolve({ nav }), Draft: ($, { draft }) => $.evolve({ draft }), Commit: ($, { value }) => $.evolve({ value, draft: null }) },
	subscriptions: ({ model }) => [actionKeys([{ id: "fields", x: 0, y: 0, items: list(model).items }], model.nav, move)],
	view: (h, m) => NumberInput(h, cursor("fields", m.nav, move), list(m)),
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Panel, {}, { width: 42, height: 7 })
	yield* app.render
	yield* app.settle
	yield* app.pressEnter
	yield* app.typeText("1,")
	yield* app.resize(24, 4)
	assert.equal(app.root.model()?.draft, "1,")
	yield* app.typeText("8")
	yield* app.pressEnter
	assert.equal(app.root.model()?.value, 1.5)
	yield* app.pressEscape
	yield* app.pressArrow("down")
	yield* app.pressEnter
	assert.equal(app.root.model()?.value, 1.4)
	assert.match(app.captureFrame(), /1,4/u)
	console.log("PASS terminal number")
}).pipe(Effect.scoped, Effect.runPromise)
