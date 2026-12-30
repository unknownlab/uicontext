import { execFileSync } from "node:child_process"
import { expect, it } from "vitest"
import type { DetailProps } from "../../src/Detail.core.ts"
import { detailPane, detailShortcut, detailState, detailStep, type DetailState } from "../../src/keyboard/DetailControls.ts"
import { pickerPane, propertyState, propertyStep, scoped, type PropertyCommand } from "../../src/keyboard/PropertyControls.ts"
import type { PropertyPickersProps } from "../../src/PropertyPickers.core.ts"
import { detailItems } from "../../src/tui/Detail.ts"
import { propertyItems } from "../../src/tui/PropertyPickers.ts"

it("drives the terminal editor across resize with real OpenTUI input", () => {
	const report = execFileSync("bun", ["--no-install", "test/hosts/detail-terminal.ts"], { encoding: "utf8", timeout: 15_000 })
	expect(report).toContain("PASS OpenTUI")
})

const pickers: PropertyPickersProps = { label: "Properties", today: "2028-02-01", values: { score: 2, tags: ["a"] }, fields: [
	{ key: "score", label: "Score", kind: "rating" }, { key: "day", label: "Due", kind: "date" },
	{ key: "tags", label: "Tags", kind: "multiSelect", create: "Add", options: [{ value: "a", label: "Alpha" }, { value: "b", label: "東京" }] },
] }
const props: DetailProps = { today: pickers.today, fields: [...pickers.fields, { key: "hours", label: "Hours", kind: "number" }],
	record: { id: "A", title: "First", values: { ...pickers.values, hours: 2 } }, titleEditable: true, shortcuts: [{ key: "h", field: "hours" }],
	position: { index: 0, count: 2, next: "B", previous: null }, banner: { text: "Archived", tone: "warning", action: { id: "restore", label: "Restore" } },
	more: [{ _tag: "Item", label: "Remove", value: "remove", tone: "danger" }] }
const initial = detailState("A", "test")
const open = (key: string) => detailStep(props, initial, detailItems({}, props, initial, (i) => i).items.find((row) => row.id === `field:${key}`)!.activate!()).state
const send = (state: DetailState, action: PropertyCommand, p = props) => detailStep(p, state, scoped(state, action))
const type = (state: DetailState, text: string) => send(state, { type: "type", text }).state
const start = propertyState("create")
const pick = (key: string) => propertyStep(pickers, start, propertyItems({}, pickers, start, (i) => i).items.find((row) => row.id === `field:${key}`)!.activate!()).state

it("retains invalid and conflicting text, but never sends it to a new record or a replacement editor", () => {
	const bad = type(open("hours"), "not a number")
	expect(detailPane(props, bad).input?.error).toBeTruthy()
	expect(send(bad, { type: "save" })).toEqual({ state: bad })
	const ready = type(bad, "42")
	const save = scoped(ready, { type: "save" } as const)
	for (const p of [{ ...props, loading: true }, { ...props, panel: [] }, { ...props, readOnly: "Closed" },
		{ ...props, record: { ...props.record, id: "B" } }, { ...props, record: { ...props.record, values: { hours: 10 } } }]) {
		expect(detailStep(p, ready, save)).toEqual({ state: ready })
	}
	const closed = send(ready, { type: "cancel" }).state
	const reopened = detailStep(props, closed, detailShortcut(props, closed, "h")!).state
	expect(detailStep(props, reopened, save)).toEqual({ state: reopened })
	expect(send(ready, { type: "save" }).event).toMatchObject({ item: "A", before: 2, value: 42 })
})

it("retries exactly the refused value, ignores late refusals and undoes only a matching accepted edit", () => {
	const first = send(type(open("title"), " Second "), { type: "save" }).state
	const request = first.last!.request
	const refused: DetailProps = { ...props, outcomes: [{ _tag: "Refused", request, reason: "Offline" }] }
	const retry = scoped(first, { type: "retry" as const, request })
	expect(detailStep(props, first, retry).event).toBeUndefined()
	expect(detailStep({ ...refused, record: { ...props.record, title: "Other" } }, first, retry).event).toBeUndefined()
	const next = detailStep(refused, first, retry)
	expect(next.event).toMatchObject({ value: "Second", before: "First" })
	expect(next.state.last?.request).not.toBe(request)
	expect(detailPane(refused, next.state).rows[0]?.label).toContain("Saving")
	const accepted = { ...refused, record: { ...props.record, title: "Second" } }
	const undo = detailShortcut(accepted, next.state, "Mod+Z")!
	expect(detailStep(accepted, next.state, undo).event).toMatchObject({ value: "First", before: "Second" })
	expect(detailShortcut({ ...accepted, undoKeys: false }, next.state, "Mod+Z")).toBeUndefined()
})

it("revalidates banner, menu, position and choice creation against current props", () => {
	for (const id of ["restore", "remove"]) {
		const action = scoped(initial, { type: "action" as const, id })
		expect(detailStep(props, initial, action).event).toMatchObject({ items: ["A"], action: id })
		expect(detailStep({ ...props, banner: null, more: [] }, initial, action).event).toBeUndefined()
	}
	const visit = detailShortcut(props, initial, "j")!
	expect(detailStep(props, initial, visit).event).toMatchObject({ item: "B" })
	expect(detailStep({ ...props, position: { ...props.position!, next: "C" } }, initial, visit).event).toBeUndefined()
	const tags = type(open("tags"), "New")
	expect(send(tags, { type: "create", label: "New" }).event).toEqual({ _tag: "RequestedNewChoice", key: "tags", label: "New", items: ["A"] })
})

it("uses numeric ratings, controlled multi-select, Unicode search and real leap days", () => {
	const score = pick("score")
	expect(propertyStep(pickers, score, scoped(score, { type: "type" as const, text: "4" })).event?.value).toBe(3) // No rating is the first option
	const tags = pick("tags")
	const filtered = propertyStep(pickers, tags, scoped(tags, { type: "type" as const, text: "東" })).state
	expect(pickerPane(pickers, filtered).rows.map((r) => r.id)).toEqual(["choice:b", "cancel"])
	const choice = scoped(filtered, { type: "choice" as const, value: "b" })
	for (const p of [{ ...pickers, disabled: true }, { ...pickers, fields: [] }, { ...pickers, values: {} }]) expect(propertyStep(p, filtered, choice).event).toBeUndefined()
	const next = propertyStep(pickers, filtered, choice)
	expect(next.event?.value).toEqual(["a", "b"])
	expect(next.state.draft?.text).toBe("")
	const date = pick("day")
	const leap = propertyItems({}, pickers, date, (i) => i).items.find((r) => r.id === "day:2028-02-29")!.activate!()
	expect(propertyStep(pickers, date, leap).event?.value).toBe("2028-02-29")
	expect(propertyStep(pickers, date, { ...leap, owner: "other" }).event).toBeUndefined()
})
