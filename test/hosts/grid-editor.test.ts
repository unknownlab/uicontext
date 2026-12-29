import * as Native from "@effect/ui-native/Native"
import { TestDevice } from "@effect/ui-native/testing"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play, TestHost } from "effect/ui/testing"
import { expect, it } from "vitest"
import { recordState, recordStep } from "../../src/RecordControls.ts"
import { DesktopDataGrid } from "../../src/native/desktop/DataGrid.ts"
import { themeSource } from "../../src/native/Theme.ts"
import { role, run } from "./native.ts"

const source = { kind: "grid", props: { label: "Jobs", records: [{ id: "J", title: "Job", values: { n: 0 } }],
	fields: [{ key: "n", label: "Count", kind: "number" }] } } as const
const cell = { item: "J", key: "n" }
const Msg = UiSchema.TaggedEnum({ Open: {}, Typed: { text: Schema.String }, Save: {}, Cancel: {}, Ignore: {} })
const Pane = Native.component({ name: "CellFocusPane", reads: { theme: themeSource }, message: Msg,
	model: Schema.Struct({ draft: Schema.NullOr(Schema.String), submitted: Schema.Boolean }),
}).make({
	init: () => ({ draft: null, submitted: false }),
	update: {
		Open: ($) => $.evolve({ draft: "0" }), Typed: ($, { text }) => $.evolve({ draft: text }),
		Cancel: ($) => $.evolve({ draft: null }), Save: ($) => $.evolve({ submitted: true }), Ignore: ($) => $.model,
	},
	view: (h, model) => {
		const editing = recordStep(source, recordState(), { type: "edit", ...cell }, "jobs").state
		const state = model.draft === null ? recordState() : recordStep(source, editing, { type: "type", ...cell, text: model.draft }, "jobs").state
		return DesktopDataGrid(h, source.props, { state, send: (action) => {
			switch (action.type) {
				case "edit": return Msg.Open()
				case "type": return Msg.Typed({ text: action.text })
				case "commit": return Msg.Save()
				case "cancel": return Msg.Cancel()
				default: return Msg.Ignore()
			}
		} })
	},
})

it("focuses each newly mounted desktop cell once, and Escape discards without submitting", () => run(Effect.gen(function* () {
	const app = yield* Play.make(Pane, {})
	const device = yield* TestDevice.TestDevice
	const focused = () => device.log().filter((entry) => entry._tag === "Command" && entry.name === "focus").length
	const open = () => app.fire(role("button", { name: "J: Count: 0" }), "press", { x: 0, y: 0 })
	const draft = Locator.testId("draft")
	yield* open()
	yield* TestHost.settle
	expect(focused()).toBe(1)
	yield* app.fire(draft, "input", { value: "7" })
	yield* app.fire(draft, "input", { value: "74" })
	yield* TestHost.settle
	expect(focused()).toBe(1)
	expect(app.root.model()?.draft).toBe("74")
	yield* app.fire(draft, "keyPress", { key: "Escape" })
	expect(app.root.model()).toEqual({ draft: null, submitted: false })
	yield* open()
	yield* TestHost.settle
	expect(focused()).toBe(2)
	yield* app.fire(draft, "submit", { value: "0" })
	expect(app.root.model()?.submitted).toBe(true)
})))
