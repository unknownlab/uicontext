import * as Native from "@effect/ui-native/Native"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play } from "effect/ui/testing"
import { expect, it } from "vitest"
import { TransferList } from "../../src/native/TransferList.ts"
import { DesktopTransferList } from "../../src/native/desktop/TransferList.ts"
import { role, run } from "./native.ts"

const items = [{ id: "fixed", label: "Order", disabled: true }, { id: "a", label: "Date" }, { id: "b", label: "Status", description: "Progress" }]
const Msg = UiSchema.TaggedEnum({ Request: { chosen: Schema.Array(Schema.String) } })
for (const [name, List] of [["touch", TransferList], ["desktop", DesktopTransferList]] as const) {
	it(`${name}: retains rejected ticks and narrows moves without dropping hidden ticks`, () => run(Effect.gen(function* () {
		const Owner = Native.component({ name: "Columns", message: Msg, model: Schema.Struct({ chosen: Schema.Array(Schema.String), attempts: Schema.Int }) }).make({
			init: () => ({ chosen: ["fixed"], attempts: 0 }),
			update: { Request: ($, { chosen }) => $.evolve({ attempts: $.model.attempts + 1, chosen: $.model.attempts ? chosen : $.model.chosen }) },
			view: (h, m) => h.view.children(List(h, { props: { items, chosen: m.chosen, titles: ["Fields", "Report"] }, onEmit: { RequestedChange: Msg.Request } })),
		})
		const p = yield* Play.make(Owner, {})
		const press = (name: string, kind = "button") => p.fire(role(kind, { name }), "press", { x: 0, y: 0 })
		yield* press("Tick all in Fields", "checkbox")
		const search = Locator.testId("transfer-available")
		yield* p.fire(search, "input", { value: "progress" })
		yield* press("Move ticked to Report")
		expect(p.root.model()).toEqual({ attempts: 1, chosen: ["fixed"] })
		yield* p.expect(role("checkbox", { name: /Status/u, checked: true })).toExist()
		yield* press("Move ticked to Report")
		expect(p.root.model()?.chosen).toEqual(["fixed", "b"])
		yield* p.fire(search, "input", { value: "" })
		yield* p.expect(role("checkbox", { name: "Date", checked: true })).toExist()
		yield* press("Move all to Fields")
		expect(p.root.model()?.chosen).toEqual(["fixed"])
		yield* p.expect(role("checkbox", { name: /Status/u, checked: false })).toExist()
	})))
}
