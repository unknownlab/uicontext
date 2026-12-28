import assert from "node:assert/strict"
import { OpenTui } from "@effect/ui-opentui"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect, Option, Schema } from "effect"
import { Mount, UiSchema } from "effect/ui"
import { actionKeys, cursor, Focus, point, start } from "../../src/tui/Actions.ts"
import { Form, formItems, make } from "../../src/tui/Form.ts"
import { Measure } from "../../src/tui/Measure.ts"

const Profile = make(Schema.Struct({
	name: Schema.String.check(Schema.isNonEmpty({ message: "Enter a name" })),
	handle: Schema.String.check(Schema.isNonEmpty({ message: "Pick a handle" })),
}))
const Msg = UiSchema.TaggedEnum({
	Edit: { path: Schema.String, value: Schema.String }, Move: { nav: Focus }, Submit: {}, Measured: { height: Schema.Int },
})
const move = (nav: Focus) => Msg.Move({ nav })
const fields = [{ path: "name", label: "Name" }, { path: "handle", label: "ID" }]
const controls = (state: typeof Profile.State.Type, pending = false) => formItems(Profile.validate(state), {
	fields, pending, onChange: (path, value): typeof Msg.Type => Msg.Edit({ path, value }), onSubmit: Msg.Submit(),
})
const block = "profile"
const Editor = OpenTui.component({ name: "ProfileEditor", message: Msg, model: Schema.Struct({
	state: Profile.State, nav: Focus, height: Schema.Int, attempts: Schema.Int,
}) }).make({
	init: () => ({ state: Profile.init({ name: "", handle: "" }), nav: point(start(block), block, "handle", true), height: 8, attempts: 0 }),
	update: {
		Measured: ($, { height }) => $.evolve({ height }),
		Move: ($, { nav }) => $.evolve({ nav }),
		Edit: ($, { path, value }) => $.evolve({ state: Profile.change($.model.state, path, value) }),
		Submit: ($) => {
			const submitted = Profile.submit($.model.state)
			const ready = Option.isSome(Profile.validate(submitted).value)
			const state = !ready ? submitted : $.model.attempts === 0
				? Profile.reject(submitted, { handle: "Already taken" }) : Profile.saved(submitted)
			return $.evolve({ state, attempts: $.model.attempts + Number(ready), nav: controls(state).focusError($.model.nav, block) })
		},
	},
	subscriptions: ({ model }) => [actionKeys([{ id: block, x: 0, y: 0, items: controls(model.state).items }], model.nav, move)],
	view: (h, m) => h.box.style({ width: "100%", height: "100%" }).onMount(Measure({}).pipe(Mount.map(Msg.Measured))).children(
		Form(h, cursor(block, m.nav, move), controls(m.state), m.height)),
})

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(Editor, {}, { width: 44, height: 8 })
	yield* app.render
	yield* app.settle
	yield* app.pressEnter
	assert.match(app.captureFrame(), /» Name \*/u)
	assert.match(app.captureFrame(), /Name: Enter a name/u)
	assert.match(app.captureFrame(), /ID: Pick a handle/u)
	yield* app.resize(24, 4)
	yield* app.settle
	yield* app.typeText("Ada")
	yield* app.pressEnter
	assert.match(app.captureFrame(), /» ID \*/u)
	assert.match(app.captureFrame(), /ID: Pick a handle/u)
	assert.equal(app.root.model()?.attempts, 0)
	yield* app.typeText("ada")
	yield* app.pressEscape
	yield* app.pressArrow("up")
	yield* app.pressEnter
	assert.match(app.captureFrame(), /» Name \*/u)
	yield* app.pressEnter
	assert.match(app.captureFrame(), /» ID \*/u)
	assert.match(app.captureFrame(), /ID: Already taken/u)
	const rejected = app.root.model()
	assert.ok(rejected)
	assert.equal(rejected.attempts, 1)
	assert.deepEqual(rejected.state.values, { name: "Ada", handle: "ada" })
	const busy = controls(rejected.state, true)
	assert.ok(busy.items.every((item) => item.disabled && !item.onSubmit))
	assert.equal(busy.focusError(rejected.nav, block), rejected.nav)
	yield* app.pressKey("END")
	yield* app.typeText("2")
	assert.doesNotMatch(app.captureFrame(), /Already taken/u)
	yield* app.pressEnter
	assert.equal(app.root.model()?.attempts, 2)
	assert.deepEqual(app.root.model()?.state.initial, { name: "Ada", handle: "ada2" })
}).pipe(Effect.scoped, Effect.runPromise)
console.log("PASS terminal form")
