import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Scene } from "effect/ui/testing"
import { expect, it } from "vitest"
import { DesktopSaveBar } from "../../src/native/desktop/FormLayout.ts"
import { DesktopRepeatingFields } from "../../src/native/desktop/RepeatingFields.ts"
import { DesktopShowMore } from "../../src/native/desktop/ShowMore.ts"
import { DesktopFormWizard } from "../../src/native/desktop/Wizard.ts"
import { point, start } from "../../src/tui/Actions.ts"
import { formLayoutItems } from "../../src/tui/FormLayout.ts"
import { repeatingItems, recoverRow } from "../../src/tui/RepeatingFields.ts"
import { wizardItems } from "../../src/tui/Wizard.ts"
import { role } from "./native.ts"

const Msg = UiSchema.TaggedEnum({ Action: { id: Schema.String } })
const act = (id: string) => Msg.Action({ id })
const rows = [{ id: "one" }, { id: "t:wo" }]
const repeat = { id: "group", legend: "People", noun: "person", rows, min: 1, max: 2, onAdd: act("add"), onRemove: act, onMove: (id: string, to: number) => act(`${id}:${to}`) }
const steps = [{ id: "first", title: "Name" }, { id: "extra", title: "Team", optional: true }, { id: "last", title: "Review" }]
const wizard = { steps, at: { step: "extra", done: ["first"], skipped: [] }, errors: ["extra"], onStep: act, onSubmit: act("save"), onBack: act("back"), onSkip: act("skip") }
const save = { state: "failed", error: "Offline", onSave: act("retry"), onDiscard: act("discard") } as const
const Sample = Native.component({ name: "Draft", model: Schema.String, props: Schema.Struct({ busy: Schema.Boolean }), message: Msg }).make({
	init: () => "", update: { Action: (_, { id }) => id },
	view: (h, result) => h.view.children(
		h.text.prop("testID", "result").children(result),
		DesktopFormWizard(h, { ...wizard, id: "flow", busy: h.props.busy, children: DesktopRepeatingFields(h, { ...repeat, disabled: h.props.busy, row: (row) => h.text.children(row.id) }) }),
		DesktopSaveBar(h, { ...save, state: h.props.busy ? "saving" : "failed" }),
		DesktopShowMore(h, { noun: "row", total: 14, shown: 10, step: 10, onMore: act("more"), loading: h.props.busy }),
	),
})

it("keeps desktop drafts editable on errors and locks structural changes during save", () => {
	const s = Scene.start(Sample, { busy: false })
	for (const [name, id] of [["Move person 1 down", "one:1"], ["Try again", "retry"], ["Skip for now", "skip"], ["Show 4 more", "more"]] as const) {
		s.fire(role("button", { name }), "press", { x: 0, y: 0 })
		expect(Locator.textOf(s.get(Locator.testId("result")))).toBe(id)
	}
	s.props({ busy: true })
	for (const name of ["Move person 1 down", "Add person", "Discard", "Skip for now"]) expect(s.get(role("button", { name })).props?.accessibilityState).toMatchObject({ disabled: true })
})

it("recovers a terminal row by ID, then its nearest survivor", () => {
	const group = repeatingItems({ ...repeat, summary: (row) => row.id, onEdit: act })
	expect(group.items.at(-1)?.disabled).toBe(true)
	expect(group.items.find((item) => item.id === "up:t:wo")?.activate?.()).toEqual(act("t:wo:0"))
	const focus = point(start("group"), "group", "up:t:wo")
	expect(recoverRow(focus, "group", rows, [...rows].reverse()).last.group).toBe("edit:t:wo")
	expect(recoverRow(focus, "group", rows, rows.slice(0, 1)).last.group).toBe("edit:one")
})

it("excludes future steps, blocks duplicate submits and isolates pending navigation", () => {
	expect(wizardItems(wizard).items.map((item) => item.id)).toEqual(["step:first", "back", "skip", "next"])
	expect(wizardItems({ ...wizard, busy: true }).items.every((item) => item.disabled)).toBe(true)
	const leave = { open: true, onStay: act("stay"), onLeave: act("leave") }
	const list = formLayoutItems({ ...save, errors: [], onField: act, leave })
	expect(list.items.map((item) => item.id)).toEqual(["stay", "leave"])
	expect(list.back).toEqual(leave.onStay)
})
