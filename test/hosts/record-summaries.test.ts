import { execFileSync } from "node:child_process"
import * as Native from "@effect/ui-native/Native"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play, Scene } from "effect/ui/testing"
import { expect, it } from "vitest"
import { CopyButtonMessage, WriteClipboard } from "../../src/CopyButton.core.ts"
import { DesktopButton } from "../../src/native/desktop/Button.ts"
import { DesktopCopyButton } from "../../src/native/desktop/CopyButton.ts"
import { clipboardLayer, DesktopDescriptionList } from "../../src/native/desktop/DescriptionList.ts"
import { DesktopFactGrid } from "../../src/native/desktop/FactGrid.ts"
import { DesktopGroupHeader } from "../../src/native/desktop/GroupHeader.ts"
import { recordColumns } from "../../src/native/desktop/RecordColumns.ts"
import { navigate, point, start } from "../../src/tui/Actions.ts"
import { descriptionItems } from "../../src/tui/DescriptionList.ts"
import { role, run, styleOf } from "./native.ts"

const Msg = UiSchema.TaggedEnum({ Fold: {}, Select: { value: Schema.String } })
const select = (value: string) => Msg.Select({ value })
const Summary = Native.component({ name: "Summary", message: Msg, props: Schema.Struct({ width: Schema.Int, delegated: Schema.Boolean }),
	model: Schema.Struct({ open: Schema.Boolean, result: Schema.String }) }).make({
	init: () => ({ open: true, result: "" }),
	update: { Fold: ($) => $.evolve({ open: !$.model.open }), Select: ($, { value }) => $.evolve({ result: value }) },
	view: (h, model) => h.view.children(
		DesktopGroupHeader(h, { title: "Invoices", locale: "en-US", count: 1320, testID: "invoices", open: model.open, onToggle: Msg.Fold(),
			end: DesktopButton(h, { label: "Add", onPress: select("add") }) }),
		DesktopGroupHeader(h, { title: "Payments", count: 0 }),
		model.open && DesktopFactGrid(h, { label: "Account", width: h.props.width, facts: [
			{ label: "Seats", value: "48 of 50", tone: "warning", hint: "Two left" },
			{ label: "Plan", value: DesktopButton(h, { label: "Upgrade", onPress: select("plan") }) },
			{ label: "Region", value: "West" },
		] }),
		DesktopDescriptionList(h, { width: h.props.width, label: "Order", boxed: true, onCopy: h.props.delegated ? select : undefined,
			items: [{ term: "Number", value: "#10482", copy: "10482" }, { term: "Total", value: "$25", hint: "Paid" }] }),
		h.text.prop("testID", "result").children(model.result),
	),
})
const press = { x: 0, y: 0 }
const wide = { width: 640, delegated: true }
const button = (name: string) => role("button", { name })

it("keeps independent group actions and rich fact controls, including when folded", () => {
	const s = Scene.start(Summary, wide)
	const toggle = button("Invoices, 1,320")
	expect(styleOf(s.get(toggle))).toMatchObject({ focusable: true, cursor: "pointer", accessibilityState: { expanded: true } })
	expect(styleOf(s.get(role("heading", { name: "Payments, 0" })))).toMatchObject({ focusable: false })
	s.fire(button("Upgrade"), "press", press)
	expect(Locator.textOf(s.get(Locator.testId("result")))).toBe("plan")
	s.fire(toggle, "press", press)
	s.fire(button("Add"), "press", press)
	expect(Locator.textOf(s.get(Locator.testId("result")))).toBe("add")
	s.expect(button("Upgrade")).toBeAbsent()
	expect(styleOf(s.get(toggle)).accessibilityState).toMatchObject({ expanded: false })
})

it("stacks the terms and gives a narrow fact the whole pane on resize", () => {
	const s = Scene.start(Summary, wide)
	const pair = role("listitem", { name: "Total: $25, Paid" })
	const fact = role("listitem", { name: "Seats: 48 of 50, Two left" })
	expect(styleOf(s.get(pair)).flexDirection).toBe("row")
	expect(styleOf(s.get(fact)).width).toBeLessThan(214)
	s.props({ ...wide, width: 214 })
	expect(styleOf(s.get(pair)).flexDirection).toBe("column")
	expect(styleOf(s.get(fact)).width).toBe(214)
	expect(styleOf(s.get(Locator.text("#10482"))).selectable).toBe(true)
	s.fire(button("Copy number"), "press", press)
	expect(Locator.textOf(s.get(Locator.testId("result")))).toBe("10482")
})

it("leaves room for every gap at the exact wrapping boundary and caps plain tiles", () => {
	expect(recordColumns(375, 8, 120, 3)).toEqual({ count: 2, width: 183 })
	expect(recordColumns(376, 8, 120, 3)).toEqual({ count: 3, width: 120 })
	expect(recordColumns(800, 16, 120, 2)).toEqual({ count: 2, width: 392 })
	expect(recordColumns(0, 16, 0, 0)).toEqual({ count: 1, width: 0 })
})

it.each([true, false])("never reports the previous record's write (copied: %s) on a new value", (copied) => {
	const props = { label: "Copy number", value: "10482", iconOnly: true }
	const s = Scene.start(DesktopCopyButton, props)
	s.fire(button(props.label), "press", press)
	s.props({ ...props, value: "10483" })
	s.resolve(WriteClipboard, CopyButtonMessage.CompletedCopy({ attempt: 1, copied }))
	s.expect(button(props.label)).toExist()
	s.expect(role("alert")).toBeAbsent()
})

it("clears existing feedback on a value change, but not on a new label", () => {
	const props = { label: "Copy", value: "10482" }
	const s = Scene.start(DesktopCopyButton, props)
	s.fire(button(props.label), "press", press)
	s.resolve(WriteClipboard, CopyButtonMessage.CompletedCopy({ attempt: 1, copied: true }))
	s.props({ ...props, label: "Copy number" }).expect(button("Copied")).toExist()
	s.props({ ...props, value: "10483" }).expect(button("Copied")).toBeAbsent()
})

it("reports a refused write, then retries the original unformatted value", () => {
	const writes: string[] = []
	return run(Effect.gen(function* () {
		const app = yield* Play.make(Summary, { width: 256, delegated: false })
		yield* app.fire(button("Copy number"), "press", press)
		yield* app.expect(role("alert", { name: /Couldn't copy/u })).toExist()
		yield* app.expect(button("Copied")).toBeAbsent()
		yield* app.fire(button("Copy number"), "press", press)
		yield* app.expect(button("Copied")).toExist()
		yield* app.expect(role("alert")).toBeAbsent()
		app.root.setProps({ width: 640, delegated: false })
		yield* app.expect(button("Copied")).toExist()
		expect(writes).toEqual(["10482", "10482"])
	}).pipe(Effect.provide(clipboardLayer((text) => {
		writes.push(text)
		if (writes.length === 1) throw new Error("Denied")
	}))))
})

it("reconciles a removed term before Enter can act on its replacement", () => {
	const next = descriptionItems({}, { width: 64, items: [{ id: "new", term: "Key", value: "New", copy: "new" }], onCopy: select })
	const old = point(start("facts"), "facts", "old")
	expect(navigate([{ id: "facts", items: next.items, x: 0, y: 0 }], old, "return")).toMatchObject({ kind: "focus" })
})

it("drives description pairs with OpenTUI mouse, arrows, Enter and pane resize", () => {
	const report = execFileSync("bun", ["--no-install", "test/hosts/descriptions-terminal.ts"], { encoding: "utf8", timeout: 15_000 })
	expect(report).toContain("PASS OpenTUI")
})
