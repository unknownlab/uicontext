import { expect, it } from "vitest"
import { weekdayMornings } from "../../src/RecurrenceEditor.core.ts"
import { scheduleControls } from "../../src/RecurrenceControls.ts"
import { dateItems } from "../../src/tui/DatePicker.ts"
import { rangeItems } from "../../src/tui/DateRangePicker.ts"
import { dateTimeItems } from "../../src/tui/DateTimePicker.ts"

const today = "2026-03-01"
const props = { label: "Date", today, value: null, locale: "en-US" }
const actions = { month: null, draft: "", onMonth: String, onDraft: String, onChange: String }
it("honors blocked days in both pasted and browsed choices", () => {
	const list = dateItems({}, { ...props, unavailable: { dates: [today] } }, { ...actions, draft: today })
	expect(list.items.find((i) => i.id === `day:${today}`)?.disabled).toBe(true)
	expect(list.items.find((i) => i.id === "typed")?.onSubmit).toBeUndefined()
	expect(list.items.find((i) => i.id === "next")?.activate?.()).toBe("2026-04-01")
})
it("orders the range before deriving its comparison and blocks partial apply", () => {
	const list = (end: string) => rangeItems({}, { ...props, offerCompare: true }, { start: "2026-03-05", end, compare: true }, String,
		(event) => `${event.value.start}:${event.compare?.end}`, "cancel").items
	expect(list("").find((i) => i.id === "apply")?.disabled).toBe(true)
	expect(list(today).find((i) => i.id === "apply")?.activate?.()).toBe("2026-03-01:2026-02-05")
})
it("carries clock-gap warnings into the terminal without resetting another field's draft", () => {
	const list = dateTimeItems({}, { value: "2026-03-08T02:30", label: "When", now: "2026-03-01T10:00:00Z", timeZone: "America/New_York" },
		{ date: null, time: null, moved: null }, { ...actions, time: "03:", query: "", onTime: String, onQuery: String, send: (msg) => msg._tag })
	expect(list.time.field.value).toBe("03:")
	expect(list.notes.some((note) => note.warn)).toBe(true)
})
it("preserves invalid cron text alongside the last valid preview", () => {
	const schedule = scheduleControls({}, { label: "Weekly", value: weekdayMornings(today), from: `${today}T08:00`, preview: 2, weekStart: 0 },
		{ cronDraft: "bad", cronProblem: "Invalid" })
	expect(schedule.cron).toMatchObject({ value: "bad", error: "Invalid" })
	expect(schedule.runs).toHaveLength(2)
	expect(schedule.groups.find((g) => g.id === "weekdays")?.choices[0]?.message).toMatchObject({ day: 0 })
})
