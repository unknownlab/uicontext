import * as Native from "@effect/ui-native/Native"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play } from "effect/ui/testing"
import { expect, it } from "vitest"
import { TreeSelect } from "../../src/native/TreeSelect.ts"
import { DesktopTreeSelect } from "../../src/native/desktop/TreeSelect.ts"
import { treeSelectItems } from "../../src/tui/TreeSelect.ts"
import { treeItems } from "../../src/tui/TreeView.ts"
import { role, run } from "./native.ts"

const nodes = [{ id: "a", label: "Team", parent: null }, { id: "b", label: "Web", parent: "a" }, { id: "c", label: "App", parent: "a" }]
const Msg = UiSchema.TaggedEnum({ Pick: { value: Schema.Array(Schema.String) } })
for (const [name, Picker] of [["touch", TreeSelect], ["desktop", DesktopTreeSelect]] as const) {
	it(`${name}: opening a branch does not select it and a filtered tick settles hidden siblings`, () => run(Effect.gen(function* () {
		const Owner = Native.component({ name: "Teams", message: Msg, model: Schema.Struct({ value: Schema.Array(Schema.String) }) }).make({
			init: () => ({ value: [] }), update: { Pick: ($, { value }) => $.evolve({ value }) },
			view: (h, m) => h.view.children(Picker(h, { props: { nodes, value: m.value, multiple: true, label: "Access" }, onEmit: { RequestedChange: Msg.Pick } })),
		})
		const p = yield* Play.make(Owner, {})
		const press = (name: RegExp, kind = "button") => p.fire(role(kind, { name }), "press", { x: 0, y: 0 })
		yield* press(/Access:/u)
		yield* press(/\+ Team/u)
		expect(p.root.model()?.value).toEqual([])
		const kind = name === "touch" ? "checkbox" : "button"
		yield* press(/Web/u, kind)
		expect(p.root.model()?.value).toEqual(["b"])
		const search = Locator.testId("tree-search")
		yield* p.fire(search, "input", { value: "app" })
		yield* press(/App/u, kind)
		expect(p.root.model()?.value).toEqual(["a", "b", "c"])
		yield* p.fire(search, "input", { value: "" })
		yield* p.expect(role(kind, { name: /Web/u })).toExist()
		yield* press(/^Clear$/u)
		expect(p.root.model()?.value).toEqual([])
	})))
}

it("exposes filtered leaves without modifying terminal expansion and preserves lazy tree requests", () => {
	const list = treeSelectItems<readonly string[]>({ nodes, label: "Team", leavesOnly: true, value: [] }, {
		query: "app", expanded: [], onQuery: (q) => [q], onExpand: (ids) => ids, onChange: (ids) => ids, done: [],
	})
	expect(list.rows[0]?.disabled).toBe(true)
	expect(list.rows[1]?.activate?.()).toEqual(["c"])
	const tree = treeItems({ nodes: [{ id: "root", label: "Root", hasChildren: true, parent: null }], selected: null, expanded: [], label: "Files" }, (events) => events)
	expect(tree.items[0]?.activate?.()).toEqual([{ _tag: "RequestedSelect", id: "root" }, { _tag: "RequestedExpanded", expanded: ["root"] }])
})
