import { execFileSync } from "node:child_process"
import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Scene } from "effect/ui/testing"
import { expect, it } from "vitest"
import type { Item, Property } from "../../src/domain/Record.ts"
import { DesktopFieldRows } from "../../src/native/desktop/Fields.ts"
import { currentFieldAction, fieldItems, type FieldAction } from "../../src/tui/Fields.ts"
import { navigate, point, start } from "../../src/tui/Actions.ts"
import { role, styleOf } from "./native.ts"

it("drives field inspection and Retry independently in a short terminal", () => {
	const report = execFileSync("bun", ["--no-install", "test/hosts/fields-terminal.ts"], { encoding: "utf8", timeout: 15_000 })
	expect(report).toContain("PASS OpenTUI")
})

const fields: readonly Property[] = [
	{ key: "title", kind: "text", label: "Title" }, { key: "size", kind: "number", label: "Size" },
	{ key: "tags", kind: "multiSelect", label: "Tags", options: [{ value: "a", label: "東京" }] },
	{ key: "score", kind: "rating", label: "Score", max: 4 }, { key: "done", kind: "checkbox", label: "Done" },
]
const item: Item = { id: "A", title: "Issue", values: { tags: ["a", "b"], size: 1300, score: 2, done: false }, cells: {
	size: { status: "error", note: "Offline", setBy: { agent: true, label: "Agent" }, action: { id: "retry", label: "Retry" } },
} }
const options = { item, fields, locale: "en-US" }
const Msg = UiSchema.TaggedEnum({ Run: { id: Schema.String } })
const Pane = Native.component({ name: "FieldPane", message: Msg, props: Schema.Struct({ width: Schema.Int }), model: Schema.String }).make({
	init: () => "",
	update: { Run: ($, { id }) => $.set(id) },
	view: (h, model) => h.view.children(DesktopFieldRows(h, { ...options, width: h.props.width, onAction: (request) => Msg.Run({ id: request.item }) }),
		h.text.prop("testID", "result").children(model)),
})

it("keeps desktop cell actions independent of the value at compact and wide widths", () => {
	const scene = Scene.start(Pane, { width: 720 })
	const retry = role("button", { name: "Retry: Size" })
	expect(styleOf(scene.get(retry))).toMatchObject({ focusable: true, cursor: "pointer" })
	scene.props({ width: 260 })
	scene.fire(retry, "press", { x: 0, y: 0 })
	expect(Locator.textOf(scene.get(Locator.testId("result")))).toBe("A")
})

it("formats each kind and never retargets a stale command after a refresh", () => {
	const list = fieldItems({}, { ...options, onAction: (request: FieldAction) => request })
	expect(list.items.map((row) => row.label)).toEqual(["Size: 1,300", "  Retry · Size", "Tags: 東京, b", "Score: ★★☆☆", "Done: [ ] No"])
	const [value, retry] = list.items
	expect(value!.detail).toContain("Offline · Filled by Agent")
	expect(value!.activate).toBeUndefined()
	const request = retry!.activate!()
	expect(currentFieldAction(item, request)).toBe(true)
	expect(currentFieldAction({ ...item, values: { size: 2 } }, request)).toBe(false)
	expect(currentFieldAction({ ...item, id: "B" }, request)).toBe(false)
	const nav = point(start("fields"), "fields", retry!.id)
	const busy = { ...item, cells: { size: { ...item.cells!.size, status: "generating" as const } } }
	expect(currentFieldAction(busy, request)).toBe(false)
	const fresh = fieldItems({}, { ...options, item: busy, onAction: (request: FieldAction) => request })
	expect(navigate([{ id: "fields", x: 0, y: 0, items: fresh.items }], nav, "return")?.kind).not.toBe("activate")
})
