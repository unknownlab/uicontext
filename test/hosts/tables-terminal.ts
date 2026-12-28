import assert from "node:assert/strict"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect } from "effect"
import { SampleLatency } from "../../src/templates/shared/sample.ts"
import { TablesTerminal } from "../../src/templates/tables/tui/App.ts"

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(TablesTerminal, {}, { width: 82, height: 18, useMouse: true })
	const state = () => { const m = app.root.model(); assert.ok(m); return m }
	assert.match(yield* app.render, /Companies +1\//u)
	yield* app.pressArrow("down")
	const id = state().focus
	assert.ok(id)
	yield* app.pressKey("s")
	assert.equal(state().focus, id)
	assert.equal(state().sort.direction, "desc")
	yield* app.pressKey("/")
	yield* app.typeText("northline")
	yield* app.pressEnter
	assert.match(app.captureFrame(), /1\/1/u)
	assert.equal(state().editor, null)
	yield* app.pressArrow("right")
	yield* app.pressEnter
	assert.equal(state().editor?.key, "stage")
	yield* app.pressEscape
	yield* app.pressKey("n")
	yield* app.pressEnter
	assert.match(app.captureFrame(), /Enter a name/u)
	yield* app.typeText("Quill")
	yield* app.resize(30, 12)
	assert.equal(state().editor?.text, "Quill")
	yield* app.pressEnter
	yield* app.settle
	assert.equal(state().editor, null)
	assert.match(app.captureFrame(), /Quill/u)
	yield* app.pressKey("DELETE")
	assert.match(app.captureFrame(), /Delete Quill/u)
	yield* app.pressEscape
	assert.equal(state().deleting, null)
	yield* app.pressKey("DELETE")
	yield* app.pressKey("y")
	yield* app.settle
	assert.doesNotMatch(app.captureFrame(), /Quill/u)
	yield* app.pressKey("TAB")
	assert.match(yield* app.render, /Contacts/u)
	assert.equal(state().key, "title")
	yield* app.resize(92, 22)
	yield* app.pressKey("o")
	assert.equal(state().table, "Companies")
	assert.equal(state().focus, "c0")
	assert.match(yield* app.render, /Morrow Studio/u)
	yield* app.pressKey("v")
	yield* app.pressKey("v")
	assert.match(yield* app.render, /Pipeline/u)
	assert.equal(state().sort.key, "arr")
	yield* app.pressKey("v")
	yield* app.pressKey("v")
	assert.match(yield* app.render, /Over \$100k/u)
	assert.doesNotMatch(app.captureFrame(), /Morrow Studio/u)
	yield* app.pressKey("x")
	yield* app.pressArrow("down")
	yield* app.pressKey("r")
	const selected = state().selected
	assert.equal(selected.length, 2)
	yield* app.pressKey("s")
	assert.deepEqual(state().selected, selected)
	yield* app.pressKey("DELETE")
	assert.match(app.captureFrame(), /Delete 2 records/u)
	yield* app.pressEscape
	assert.deepEqual(state().selected, selected)
	yield* app.pressKey("DELETE")
	yield* app.pressKey("y")
	yield* app.settle
	assert.deepEqual(state().selected, [])
	assert.equal(state().deleting, null)
}).pipe(Effect.scoped, Effect.provideService(SampleLatency, 0), Effect.runPromise)
console.log("PASS terminal records")
