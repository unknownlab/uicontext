import { Effect } from "effect"
import { Locator, Play, Story } from "effect/ui/testing"
import { expect, it } from "vitest"
import { dateEntry, dateText } from "../../src/DateField.core.ts"
import { DateField } from "../../src/native/DateField.ts"
import { DesktopDateField } from "../../src/native/desktop/DateField.ts"
import { DesktopDatePicker } from "../../src/native/desktop/DatePicker.ts"
import { DesktopDateRangePicker } from "../../src/native/desktop/DateRangePicker.ts"
import { DesktopDateTimePicker } from "../../src/native/desktop/DateTimePicker.ts"
import { dateItem } from "../../src/tui/DateField.ts"
import { run } from "./native.ts"

const props = { label: "Due", today: "2028-02-28", value: null, locale: "en-GB", unavailable: { dates: ["2028-03-01"] } }
const typed = (text: string) => ({ _tag: "Typed", text } as const)
const commit = { _tag: "Commit" } as const

it.each([DateField, DesktopDateField])("keeps invalid drafts local and only commits a permitted leap day", (component) => {
	const s = Story.start(component, props)
	s.send(typed("29/02/2027")).send(commit)
	expect(s.current.model.problem).toBeTruthy()
	s.send(typed("2028-03-01")).send(commit)
	expect(s.current.emitted).toEqual([])
	s.send(typed("29/02/2028")).send(commit).emitted({ _tag: "Committed", value: "2028-02-29" })
	s.send(commit)
	expect(s.current.emitted).toEqual([])
	s.send(typed("tomorrow")).send({ _tag: "Cancel" }).send(commit)
	expect(s.current.emitted).toEqual([])
	s.props({ ...props, readOnly: true }).send(typed("2028-02-29")).send(commit)
	expect(s.current.emitted).toEqual([])
})

it("uses the same locale order for the saved day and paste, and distinct clear and invalid terminal actions", () => {
	for (const locale of ["de-DE", "en-US", "ja-JP", "fr-FR"]) {
		expect(dateEntry(dateText("2028-03-04", locale), { ...props, locale })).toEqual({ value: "2028-03-04", problem: null })
	}
	const item = (draft: string) => dateItem({ ...props, draft, onDraft: String, onCommit: (day) => day ?? "clear" })
	expect(item("").onSubmit).toBe("clear")
	expect(item("tomorrow").onSubmit).toBe("2028-02-29")
	expect(item("31/02/2028").onSubmit).toBeUndefined()
})

it("keeps the calendar open on a blocked day and Escape drops typed words", () => run(Effect.gen(function* () {
	const p = yield* Play.make(DesktopDatePicker, props)
	yield* p.fire(Locator.testId("date-picker"), "press", { x: 0, y: 0 })
	const field = Locator.testId("date-picker-edit")
	yield* p.fire(field, "keyPress", { key: "ArrowRight" })
	expect(p.root.model()?.day).toBe("2028-02-29")
	yield* p.fire(field, "input", { value: "2028-03-01" })
	expect(p.root.model()?.open).toBe(true)
	yield* p.fire(field, "keyPress", { key: "Escape" })
	expect(p.root.model()).toMatchObject({ open: false, text: "" })
})))

it("applies a reversed period once and derives an equal-length comparison", () => run(Effect.gen(function* () {
	const p = yield* Play.make(DesktopDateRangePicker, { ...props, offerCompare: true })
	yield* p.fire(Locator.testId("period"), "press", { x: 0, y: 0 })
	yield* p.fire(Locator.testId("period-start"), "input", { value: "29/02/2028" })
	yield* p.fire(Locator.testId("period-end"), "input", { value: "28/02/2028" })
	yield* p.fire(Locator.text("Compare with the period before"), "press", { x: 0, y: 0 })
	yield* p.fire(Locator.testId("period-end"), "submit", { value: "28/02/2028" })
	expect(p.root.emitted).toEqual([{ _tag: "RequestedChange", preset: null, value: { start: "2028-02-28", end: "2028-02-29" }, compare: { start: "2028-02-26", end: "2028-02-27" } }])
})))

it("renders the warning when a desktop wall time repeats", () => run(Effect.gen(function* () {
	const p = yield* Play.make(DesktopDateTimePicker, { label: "When", value: "2026-11-01T01:30", now: "2026-10-01T00:00:00Z", timeZone: "America/New_York", localZone: "America/New_York" })
	yield* p.expect(Locator.text(/happens twice/u)).toExist()
})))
