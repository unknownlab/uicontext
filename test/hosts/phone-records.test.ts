import * as Native from "@effect/ui-native/Native"
import { TestDevice } from "@effect/ui-native/testing"
import { Effect } from "effect"
import { Locator, Play } from "effect/ui/testing"
import { it } from "vitest"
import { phoneOf } from "../../scripts/phones/demo.ts"
import copy from "../../scripts/phones/demos/copy-actions.ts"
import drafts from "../../scripts/phones/demos/draft-list.ts"
import trash from "../../scripts/phones/demos/trash-list.ts"
import { role, run } from "./native.ts"

const press = { x: 0, y: 0 }
const button = (name: string | RegExp) => role("button", { name })
const light = { scheme: "light", name: "default" } as const

it("opens, renames, cancels and confirms discarding a draft in the phone preview", () => run(Effect.gen(function* () {
	const app = yield* Play.make(phoneOf(drafts), light)
	yield* app.fire(button("Open Tax on returns Reproduce with a partial refund."), "press", press)
	yield* app.fire(Locator.testId("title"), "input", { value: "Refunds" })
	yield* app.fire(button("Save draft"), "press", press)
	yield* app.expect(button("Open Refunds Tax on returns Reproduce with a partial refund.")).toExist()
	yield* app.fire(button("Discard Refunds"), "press", press)
	yield* app.fire(button("Cancel"), "press", press)
	yield* app.fire(button("Discard Refunds"), "press", press)
	yield* app.fire(button("Discard draft"), "press", press)
	yield* app.expect(button(/^Open Refunds/u)).toBeAbsent()
	yield* app.expect(button("Open Round each line Use the same precision as the invoice.")).toExist()
})))

it("keeps the last recoverable day and lets the reader undo a restore", () => run(Effect.gen(function* () {
	const app = yield* Play.make(phoneOf(trash), { ...light, scheme: "dark" })
	yield* app.expect(Locator.text("ENG-12 · 1 day left")).toExist()
	yield* app.fire(button("Restore Export invoices"), "press", press)
	yield* app.expect(Locator.text("Restored Export invoices")).toExist()
	yield* app.expect(button("Restore Export invoices")).toBeAbsent()
	yield* app.fire(button("Undo"), "press", press)
	yield* app.expect(button("Restore Export invoices")).toExist()
})))

it("leaves the selected value available when the clipboard refuses it", () => {
	const device = TestDevice.make("ios")
	const clipboard = { setString: () => { throw new Error("Access denied") } }
	return run(Effect.gen(function* () {
		const app = yield* Play.make(phoneOf(copy), light)
		yield* app.fire(button("Copy branch name"), "press", press)
		yield* app.expect(Locator.text("Copy manually: eng-42-round-each-line")).toExist()
	}).pipe(Effect.provideService(Native.Device, { ...device, module: (name) => name === "Clipboard" ? clipboard : device.module(name) })))
})
