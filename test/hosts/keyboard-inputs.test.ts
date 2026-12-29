import { execFileSync } from "node:child_process"
import * as Native from "@effect/ui-native/Native"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play } from "effect/ui/testing"
import { expect, it } from "vitest"
import { DesktopSnoozePicker } from "../../src/native/desktop/SnoozePicker.ts"
import { accordionItems } from "../../src/tui/Accordion.ts"
import { reviewItems } from "../../src/tui/ReviewSummary.ts"
import { sliderItems } from "../../src/tui/Slider.ts"
import { snoozeItems } from "../../src/tui/SnoozePicker.ts"
import { run } from "./native.ts"

it("retains partial decimal input through a terminal resize and steps from the clamped value", () => {
	expect(execFileSync("bun", ["--no-install", "test/hosts/number-terminal.ts"], { encoding: "utf8", timeout: 15_000 })).toContain("PASS terminal number")
})

it("separates range thumb previews from the apply command", () => {
	const slider = sliderItems<string>({ value: [1, 3], step: 1, minStepsBetween: 2, label: "Range", onMove: String, commit: { label: "Apply", onPress: "save" } })
	expect(slider.controls[0]?.[1]?.disabled).toBe(true)
	expect(slider.controls[1]?.[0]?.disabled).toBe(true)
	expect(slider.controls[1]?.[1]?.activate?.()).toBe("1,4")
	expect(slider.commit?.onPress).toBe("save")
})

it("requests exclusive or independent panels and keeps a locked header inert", () => {
	const items = [{ title: "First", value: "a" }, { title: "Second", value: "b" }, { title: "Third", value: "c", disabled: true }]
	const options = { items, open: ["a"], onOpenChange: (open: readonly string[]) => open }
	expect(accordionItems(options).items[1]?.activate()).toEqual(["b"])
	expect(accordionItems({ ...options, multiple: true }).items[1]?.activate()).toEqual(["a", "b"])
	expect(accordionItems(options).items[2]?.disabled).toBe(true)
})

it("keeps empty buckets visible and unlocks a selected filter after its last review disappears", () => {
	const list = reviewItems({ reviews: [], counts: [0, 0, 0, 1, 0], stars: 2, onStarsChange: (value) => String(value), onRead: String })
	expect(list.buckets).toHaveLength(5)
	expect(list.items[0]?.disabled).toBe(true)
	expect(list.items[3]?.disabled).toBe(false)
	expect(list.items[3]?.activate?.()).toBe("null")
})

const now = "2026-12-09T22:10"
const Msg = UiSchema.TaggedEnum({ Text: { text: Schema.String }, Pick: { until: Schema.String } })
it("does not submit a preset for an invalid reminder and accepts relative input on both hosts", () => run(Effect.gen(function* () {
	const Owner = Native.component({ name: "Reminder", model: Schema.Struct({ text: Schema.String, until: Schema.String }), message: Msg }).make({
		init: () => ({ text: "", until: "" }), update: { Text: ($, { text }) => $.evolve({ text }), Pick: ($, { until }) => $.evolve({ until }) },
		view: (h, m) => h.view.children(DesktopSnoozePicker(h, { id: "when", now, text: m.text, locale: "en-US", onText: (text) => Msg.Text({ text }), onChange: (until) => Msg.Pick({ until }) })),
	})
	const p = yield* Play.make(Owner, {})
	const editor = Locator.testId("when")
	for (const text of ["bad time", "in 2 hours"]) {
		yield* p.fire(editor, "input", { value: text })
		const list = snoozeItems({}, { now, text, locale: "en-US", onText: String, onChange: String })
		if (text === "bad time") {
			expect(list.editor.onSubmit).toBeUndefined()
			yield* p.expect(Locator.text("Not a time yet")).toExist()
		} else {
			yield* p.fire(editor, "submit", {})
			expect(p.root.model()?.until).toBe("2026-12-10T00:10")
			expect(list.editor.onSubmit).toBe(p.root.model()?.until)
		}
	}
})))
