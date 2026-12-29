import assert from "node:assert/strict"
import { OpenTui } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Redacted, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { actionKeys, cursor, Focus, point, start } from "../../src/tui/Actions.ts"
import { PasswordInput, type PasswordInputOptions, passwordItems, passwordKeys } from "../../src/tui/PasswordInput.ts"

const secret = { value: Schema.Redacted(Schema.String), anchor: Schema.Int, cursor: Schema.Int }
const State = Schema.Struct({ ...secret, nav: Focus, shown: Schema.Boolean })
const Msg = UiSchema.TaggedEnum({ Move: { nav: Focus }, Input: secret, Toggle: {} })
type Message = typeof Msg.Type
const move = (nav: Focus): Message => Msg.Move({ nav })
const options = (m: typeof State.Type): PasswordInputOptions<Message> => ({ ...m, label: "Password", onInput: Msg.Input, onToggleShown: Msg.Toggle() })
const Panel = OpenTui.component({ name: "TerminalPassword", message: Msg, model: State }).make({
	init: () => ({ nav: point(start("fields"), "fields", "secret"), value: Redacted.make(""), cursor: 0, anchor: 0, shown: false }),
	update: { Move: ($, { nav }) => $.evolve({ nav }), Input: ($, { value, anchor, cursor }) => $.evolve({ value, anchor, cursor }), Toggle: ($) => $.evolve({ shown: !$.model.shown }) },
	subscriptions: ({ model }) => [actionKeys([{ id: "fields", x: 0, y: 0, items: passwordItems({}, options(model)) }], model.nav, move),
		...passwordKeys(cursor("fields", model.nav, move), options(model))],
	view: (h, m) => PasswordInput(h, cursor("fields", m.nav, move), options(m)),
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Panel, {}, { width: 40, height: 7 })
	yield* app.render
	yield* app.settle
	yield* app.pressEnter
	yield* app.typeText("fern")
	assert.doesNotMatch(app.captureFrame(), /fern/u)
	assert.match(app.captureFrame(), /••••/u)
	yield* app.pressArrow("left")
	yield* app.typeText("a")
	yield* app.resize(25, 6)
	assert.doesNotMatch(app.captureFrame(), /feran/u)
	yield* app.pressEscape
	yield* app.pressArrow("down")
	yield* app.pressEnter
	assert.match(app.captureFrame(), /feran/u)
	yield* app.pressEnter
	assert.doesNotMatch(app.captureFrame(), /feran/u)
	console.log("PASS terminal password")
}).pipe(Effect.scoped, Effect.runPromise)
