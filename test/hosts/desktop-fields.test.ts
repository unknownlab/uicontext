import * as Native from "@effect/ui-native/Native"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play } from "effect/ui/testing"
import { expect, it } from "vitest"
import { DesktopAutocomplete } from "../../src/native/desktop/Autocomplete.ts"
import { DesktopCombobox } from "../../src/native/desktop/Picker.ts"
import { DesktopMultiSelect } from "../../src/native/desktop/MultiSelect.ts"
import { DesktopNumberInput } from "../../src/native/desktop/NumberInput.ts"
import { DesktopPasswordInput } from "../../src/native/desktop/PasswordInput.ts"
import { timeItems } from "../../src/tui/TimePicker.ts"
import { DesktopTimePicker } from "../../src/native/desktop/TimePicker.ts"
import { DesktopTimeZonePicker } from "../../src/native/desktop/TimeZonePicker.ts"
import { role, run } from "./native.ts"

const press = { x: 0, y: 0 }
const options = [{ label: "José", value: "a" }, { label: "Reserved", value: "b", disabled: true }, { label: "Aki", value: "c" }]
const glyph = { _tag: "Text", text: "" } as const
const State = Schema.Struct({
	team: Schema.Array(Schema.String), status: Schema.String, city: Schema.String, zone: Schema.String, count: Schema.NullOr(Schema.Int),
	secret: Schema.String, revealed: Schema.Boolean, commits: Schema.Int, time: Schema.NullOr(Schema.String),
})
const Msg = UiSchema.TaggedEnum({
	Team: { team: Schema.Array(Schema.String) }, Status: { status: Schema.String }, City: { city: Schema.String }, Zone: { zone: Schema.String },
	Time: { time: Schema.NullOr(Schema.String) }, Count: { count: Schema.NullOr(Schema.Int) }, Commit: {}, Secret: { secret: Schema.String }, Reveal: {},
})
const Fields = Native.component({ name: "DesktopFields", props: Schema.Struct({ locked: Schema.Boolean }), model: State, message: Msg }).make({
	init: () => ({ team: [], status: "a", city: "", zone: "UTC", count: 10, secret: "", revealed: false, commits: 0, time: null }),
	update: {
		Time: ($, { time }) => $.evolve({ time }),
		Team: ($, { team }) => $.evolve({ team }), Status: ($, { status }) => $.evolve({ status }), City: ($, { city }) => $.evolve({ city }),
		Zone: ($, { zone }) => $.evolve({ zone }), Count: ($, { count }) => $.evolve({ count }), Commit: ($) => $.evolve({ commits: $.model.commits + 1 }),
		Secret: ($, { secret }) => $.evolve({ secret }), Reveal: ($) => $.evolve({ revealed: !$.model.revealed }),
	},
	view: (h, m) => h.view.children(
		DesktopMultiSelect(h, { props: { label: "Team", options, selected: m.team, max: 1 }, onEmit: { RequestedChange: ({ selected }) => Msg.Team({ team: selected }) } }),
		DesktopAutocomplete(h, { props: { label: "City", value: m.city, suggestions: [{ value: "m", label: "Montréal" }, { value: "b", label: "Boston" }] },
			onEmit: { RequestedChange: ({ value }) => Msg.City({ city: value }) } }),
		DesktopCombobox(h, { props: { name: "Assignee", empty: { value: "", label: "None", glyph }, options: options.map(({ value, label }) => ({ value, label, glyph })),
			selected: m.status, readOnly: h.props.locked }, onEmit: { RequestedChange: ({ value }) => Msg.Status({ status: value }) } }),
		DesktopTimePicker(h, { props: { label: "Arrival", value: m.time, step: 5, locale: "en-US", min: "08:00", max: "22:00", readOnly: h.props.locked },
			onEmit: { RequestedChange: ({ value }) => Msg.Time({ time: value }) } }),
		DesktopTimeZonePicker(h, { props: { now: "2026-03-08T01:00:00Z", label: "Zone", value: m.zone, localZone: "UTC" },
			onEmit: { RequestedChange: ({ value }) => Msg.Zone({ zone: value }) } }),
		DesktopNumberInput(h, { label: "Count", testID: "count", value: m.count, min: 0, max: 20, step: 2, largeStep: 10, readOnly: h.props.locked,
			onChange: (count) => Msg.Count({ count }), onCommit: () => Msg.Commit() }),
		DesktopPasswordInput(h, { label: "Passphrase", value: m.secret, shown: m.revealed, onToggleShown: Msg.Reveal(), onInput: (secret) => Msg.Secret({ secret }) }),
	),
})

it("navigates enabled rows in the focused editor, keeps a rejected list open and clears the query on Escape", () => run(Effect.gen(function* () {
	const p = yield* Play.make(Fields, { locked: false })
	const input = Locator.testId("multi-search")
	const key = (key: string) => p.fire(input, "keyPress", { key })
	yield* p.fire(input, "focus", {})
	yield* key("ArrowDown")
	yield* key("ArrowDown")
	yield* p.fire(input, "submit", {})
	expect(p.root.model()?.team).toEqual(["c"])
	yield* p.fire(input, "input", { value: "jose" })
	yield* p.fire(role("button", { name: "José" }), "press", press)
	yield* p.expect(Locator.text("You can pick 1 at most. Remove one first.")).toExist()
	expect(p.root.model()?.team).toEqual(["c"])
	yield* key("Escape")
	yield* p.expect(role("list", { name: "Team" })).toBeAbsent()
	yield* p.fire(role("button", { name: "Remove Aki" }), "press", press)
	expect(p.root.model()?.team).toEqual([])
	yield* p.fire(input, "focus", {})
	yield* p.expect(role("button", { name: "Aki" })).toExist()
})))

it("keeps free text separate from a highlighted suggestion, and accepts a filtered time zone", () => run(Effect.gen(function* () {
	const p = yield* Play.make(Fields, { locked: false })
	const editor = Locator.testId("autocomplete-field")
	yield* p.fire(editor, "input", { value: "montreal" })
	yield* p.fire(editor, "keyPress", { key: "ArrowDown" })
	expect(p.root.model()?.city).toBe("montreal")
	yield* p.fire(editor, "submit", {})
	expect(p.root.model()?.city).toBe("Montréal")
	yield* p.fire(Locator.testId("time-zone"), "press", press)
	const zone = Locator.testId("time-zone-search")
	yield* p.fire(zone, "input", { value: "berlin" })
	yield* p.fire(zone, "keyPress", { key: "ArrowUp" })
	yield* p.fire(zone, "submit", {})
	expect(p.root.model()?.zone).toBe("Europe/Berlin")
	yield* p.expect(Locator.tag("modal")).toBeAbsent()
})))

it.each([true, false])("respects read-only picks and number steps (read-only: %s)", (locked) => run(Effect.gen(function* () {
	const p = yield* Play.make(Fields, { locked })
	yield* p.fire(role("button", { name: "Assignee: José" }), "press", press)
	const picker = Locator.testId("picker-search")
	yield* p.fire(picker, "input", { value: "aki" })
	yield* p.fire(picker, "keyPress", { key: "ArrowDown" })
	yield* p.fire(picker, "submit", {})
	expect(p.root.model()?.status).toBe(locked ? "a" : "c")
	for (const key of ["PageUp", "ArrowUp", "ArrowDown"]) {
		yield* p.fire(Locator.testId("count"), "keyPress", { key })
		if (locked) yield* p.expectIgnored()
	}
	expect(p.root.model()).toMatchObject(locked ? { count: 10, commits: 0 } : { count: 18, commits: 2 })
})))

it("accepts off-grid times, refuses out-of-range drafts and navigates a long clock list", () => run(Effect.gen(function* () {
	const p = yield* Play.make(Fields, { locked: false })
	const input = Locator.testId("time-edit")
	yield* p.fire(Locator.testId("time"), "press", press)
	yield* p.fire(input, "keyPress", { key: "ArrowUp" })
	yield* p.fire(input, "submit", {})
	expect(p.root.model()?.time).toBe("22:00")
	yield* p.fire(Locator.testId("time"), "press", press)
	yield* p.fire(input, "input", { value: "7am" })
	yield* p.expect(Locator.text(/Pick a time from/u)).toExist()
	yield* p.fire(input, "keyPress", { key: "Escape" })
	expect(p.root.model()?.time).toBe("22:00")
	yield* p.fire(Locator.testId("time"), "press", press)
	yield* p.fire(input, "input", { value: "931p" })
	yield* p.fire(input, "submit", {})
	expect(p.root.model()?.time).toBe("21:31")
	yield* p.fire(role("button", { name: "Clear arrival" }), "press", press)
	expect(p.root.model()?.time).toBeNull()
})))

it("uses the same bounds and exact typed minutes for a terminal submission", () => {
	const items = (draft: string) => timeItems({ draft, label: "Time", value: "09:00", min: "08:00", max: "22:00", hour12: true,
		empty: "Nothing", clearLabel: "Clear", onChange: String, onDraft: String })
	expect(items("931p").field.onSubmit).toBe("21:31")
	expect(items("7am").field.onSubmit).toBeUndefined()
	expect(items("7am").field.error).toMatch(/Pick a time from/u)
	expect(items("noon").choices.map((item) => item.activate?.())).toEqual(["null", "12:00"])
})

it("reveals the existing Fabric password editor without rendering its value in another node", () => run(Effect.gen(function* () {
	const p = yield* Play.make(Fields, { locked: false })
	const field = Locator.testId("password")
	yield* p.fire(field, "input", { value: "sample" })
	expect(p.root.get(field).props?.secureTextEntry).toBe(true)
	yield* p.fire(role("button", { name: "Show password" }), "press", press)
	expect(p.root.get(field).props?.secureTextEntry).toBe(false)
	expect(p.root.model()?.secret).toBe("sample")
	yield* p.expect(Locator.text("sample")).toBeAbsent()
})))
