import * as Native from "@effect/ui-native/Native"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play } from "effect/ui/testing"
import { expect, it } from "vitest"
import { DesktopSearchList } from "../../src/native/desktop/SearchList.ts"
import { comboboxItems } from "../../src/tui/Combobox.ts"
import { searchItems } from "../../src/tui/SearchList.ts"
import { timeZoneItems } from "../../src/tui/TimeZonePicker.ts"
import { role, run } from "./native.ts"

const items = [{ value: "a", label: "Old", disabled: true }, { value: "b", label: "New", key: "ENG-7", detail: "Release" }]
const Msg = UiSchema.TaggedEnum({ Pick: { value: Schema.String } })
it("recovers after an empty search and skips disabled results on desktop", () => run(Effect.gen(function* () {
	const Owner = Native.component({ name: "Tickets", message: Msg, model: Schema.Struct({ selected: Schema.String }) }).make({
		init: () => ({ selected: "" }), update: { Pick: ($, { value }) => $.evolve({ selected: value }) },
		view: (h, m) => h.view.children(DesktopSearchList(h, { props: { label: "Ticket", items, selected: m.selected },
			onEmit: { Searched: () => undefined, Picked: ({ value }) => Msg.Pick({ value }) } })),
	})
	const p = yield* Play.make(Owner, {})
	const editor = Locator.testId("search-list")
	yield* p.fire(editor, "input", { value: "missing" })
	yield* p.expect(role("status")).toExist()
	yield* p.fire(editor, "input", { value: "" })
	yield* p.fire(editor, "keyPress", { key: "ArrowDown" })
	yield* p.fire(editor, "submit", {})
	expect(p.root.model()?.selected).toBe("b")
})))

const actions = { query: "release", onQuery: (q: string) => q, onSelect: (value: string) => value }
it("separates server filtering, local detail matches and read-only terminal inspection", () => {
	const props = { label: "Ticket", items }
	expect(searchItems(props, actions).rows.map((r) => r.activate?.())).toEqual(["b"])
	expect(searchItems({ ...props, filter: "none" }, actions).rows[0]?.disabled).toBe(true)
	const empty = { value: "", label: "None", glyph: { _tag: "Text", text: "" } } as const
	const picker = { name: "Team", selected: null, empty, options: [{ ...empty, label: "Release", value: "team" }] }
	expect(comboboxItems(picker, actions).rows[0]?.activate?.()).toBe("team")
	expect(comboboxItems({ ...picker, readOnly: true }, actions).rows[0]?.activate).toBeUndefined()
})
it("returns the IANA ID rather than the offset or translated city", () => {
	const zones = timeZoneItems({ label: "Zone", now: "2026-03-01T00:00:00Z", value: "UTC", localZone: "Europe/Paris" }, { ...actions, query: "paris" })
	expect(zones.rows[0]?.activate?.()).toBe("Europe/Paris")
})
