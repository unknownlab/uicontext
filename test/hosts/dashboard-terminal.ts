import assert from "node:assert/strict"
import { OpenTuiTest } from "@effect/ui-opentui/testing"
import { Effect } from "effect"
import { SampleLatency } from "../../src/templates/shared/sample.ts"
import { DashboardTerminal } from "../../src/templates/saas-dashboard/tui/App.ts"

await Effect.gen(function* () {
	const app = yield* OpenTuiTest.mount(DashboardTerminal, {}, { width: 90, height: 24, useMouse: true })
	const state = () => { const m = app.root.model(); assert.ok(m); return m }
	assert.match(yield* app.render, /MRR/u)
	yield* app.pressArrow("down")
	yield* app.pressEnter
	assert.equal(state().page, "Customers")
	for (let i = 0; i < 4; i++) yield* app.pressArrow("down")
	yield* app.pressEnter
	yield* app.typeText("bluefin")
	assert.equal(state().query, "bluefin")
	yield* app.resize(46, 16)
	assert.match(yield* app.render, /Bluefin Analytics/u)
	yield* app.pressEscape
	for (let i = 0; i < 3; i++) yield* app.pressArrow("down")
	yield* app.pressEnter
	yield* app.settle
	assert.equal(state().page, "Customer")
	assert.equal(state().account, "bluefin-analytics")
	assert.match(yield* app.render, /bluefin.example/u)
}).pipe(Effect.scoped, Effect.provideService(SampleLatency, 0), Effect.runPromise)
console.log("PASS terminal dashboard")
