import * as Native from "@effect/ui-native/Native"
import { TestDevice } from "@effect/ui-native/testing"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play, TestHost } from "effect/ui/testing"
import { expect, it } from "vitest"
import { DesktopDetail, DetailIntent, DetailState, detailState, detailStep } from "../../src/native/desktop/Detail.ts"
import { DesktopPropertyPickers, PropertyIntent, PropertyState, propertyState, propertyStep } from "../../src/native/desktop/PropertyPickers.ts"
import { themeSource } from "../../src/native/Theme.ts"
import { run } from "./native.ts"

const record = { id: "A", title: "First", values: {} }
const detail = { record, fields: [{ key: "hours", kind: "number", label: "Hours" }] } as const
const pickers = { label: "Properties", fields: [{ key: "city", label: "City", kind: "select", options: [{ value: "tokyo", label: "東京" }] }], values: {} } as const
const Msg = UiSchema.TaggedEnum({ Edit: { intent: DetailIntent }, Pick: { intent: PropertyIntent } })
const Pane = Native.component({ name: "DetailPane", message: Msg, reads: { theme: themeSource },
	model: Schema.Struct({ detail: DetailState, pickers: PropertyState, value: Schema.String }),
}).make({
	init: () => ({ detail: detailState("A", "test"), pickers: propertyState("form"), value: "" }),
	update: {
		Edit: ($, { intent }) => {
			const { state, event } = detailStep(detail, $.model.detail, intent)
			return $.evolve({ detail: state, value: event?._tag === "RequestedEdit" ? String(event.value) : $.model.value })
		},
		Pick: ($, { intent }) => {
			const { state, event } = propertyStep(pickers, $.model.pickers, intent)
			return $.evolve({ pickers: state, value: event ? String(event.value) : $.model.value })
		},
	},
	view: (h, model) => h.view.children(DesktopDetail(h, detail, model.detail, (intent) => Msg.Edit({ intent })),
		DesktopPropertyPickers(h, pickers, model.pickers, (intent) => Msg.Pick({ intent }))),
})

it("focuses each mounted draft once and handles Escape, submit and choice navigation", () => run(Effect.gen(function* () {
	const app = yield* Play.make(Pane, {})
	const device = yield* TestDevice.TestDevice
	const focused = () => device.log().filter((entry) => entry._tag === "Command" && entry.name === "focus").length
	const press = (id: string) => app.fire(Locator.testId(id), "press", { x: 0, y: 0 })
	yield* press("field:hours")
	yield* TestHost.settle
	const draft = Locator.testId("editor:A:1")
	yield* app.fire(draft, "input", { value: "7" })
	yield* app.fire(draft, "input", { value: "74" })
	yield* TestHost.settle
	expect(focused()).toBe(1)
	yield* app.fire(draft, "keyPress", { key: "Escape" })
	expect(app.root.model()?.value).toBe("")
	yield* press("field:hours")
	const next = Locator.testId("editor:A:3")
	yield* app.fire(next, "input", { value: "42" })
	yield* app.fire(next, "submit", { value: "42" })
	expect(app.root.model()?.value).toBe("42")
	yield* press("field:city")
	yield* TestHost.settle
	expect(focused()).toBe(3)
	const query = Locator.testId("editor:form:1")
	yield* app.fire(query, "keyPress", { key: "ArrowDown" })
	yield* app.fire(query, "submit", { value: "" })
	expect(app.root.model()?.value).toBe("tokyo")
})))
