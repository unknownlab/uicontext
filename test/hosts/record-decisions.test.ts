import { execFileSync } from "node:child_process"
import { Effect } from "effect"
import { Locator, Play } from "effect/ui/testing"
import { expect, it } from "vitest"
import { refused } from "../../src/domain/Outcome.ts"
import { NONE } from "../../src/InlineCreate.core.ts"
import { idleChord, pageStep } from "../../src/PageKeys.core.ts"
import { DesktopInlineCreate } from "../../src/native/desktop/InlineCreate.ts"
import { DesktopTriageActions } from "../../src/native/desktop/TriageActions.ts"
import { createStep, initialCreate, inlineCreateItems, InlineCreateMessage as Add, type InlineCreateProps } from "../../src/tui/InlineCreate.ts"
import { initialTriage, triageBindings, triageItems, triageStep, TriageActionsMessage as Choose, type TriageActionsProps } from "../../src/tui/TriageActions.ts"
import { similarItems } from "../../src/tui/SimilarList.ts"
import { navigate, point, start } from "../../src/tui/Actions.ts"
import { role, run } from "./native.ts"

const create: InlineCreateProps = { id: "P", label: "New task", describe: true, fields: [
	{ key: "status", label: "Stage", kind: "select", options: [{ value: "draft", label: "Draft" }, { value: "active", label: "Active" }] },
	{ key: "owner", label: "Owner", kind: "person", empty: "None", options: [{ value: "me", label: "Ada" }] },
], values: { owner: "me", team: "kit" } }
const triage: TriageActionsProps = { subject: "Sync fails", fields: create.fields, values: create.values, now: "2026-03-01T10:00" }
const press = { x: 0, y: 0 }

it.each(["recovery", "decisions"])("drives the %s pane with real OpenTUI keys, mouse and resize", (pane) => {
	const report = execFileSync("bun", ["--no-install", `test/hosts/${pane}-terminal.ts`], { encoding: "utf8", timeout: 15_000 })
	expect(report).toContain("PASS OpenTUI")
})

it("retains chips for the next title, rejects late choices and restores one refused request by ID", () => {
	const first = { ...initialCreate(), open: true, title: " First ", description: " Details " }
	const rows = inlineCreateItems({}, create, first, (msg) => msg)
	const clear = rows.items.find((i) => i.label.endsWith("Owner: None"))?.activate?.()
	expect(clear).toEqual(Add.PickedValue({ key: "owner", value: NONE }))
	if (!clear) throw new Error("Missing choice")
	const picked = createStep(create, first, clear).model
	expect(createStep({ ...create, fields: [] }, first, clear).model.picked).toEqual({})
	const sent = createStep(create, picked, Add.Submitted({ close: false }))
	expect(sent.event).toMatchObject({ title: "First", description: "Details", values: { status: "draft", owner: null, team: "kit" } })
	const second = createStep(create, { ...sent.model, title: "Second" }, Add.Submitted({ close: true }))
	expect(second.event).toMatchObject({ request: "P:create:2", values: { owner: null } })
	const failed = { ...create, outcomes: [refused("P:create:1", "Offline")] }
	const retry = inlineCreateItems({}, failed, second.model, (msg) => msg)
	expect(retry.preview).toBe("Offline")
	const edit = retry.items.find((i) => i.id === "retry:P:create:1")?.activate?.()
	if (!edit) throw new Error("Missing retry")
	expect(createStep(create, second.model, edit).model).toBe(second.model)
	const restored = createStep(failed, second.model, edit).model
	expect(restored).toMatchObject({ open: true, title: "First", description: "Details" })
	expect(inlineCreateItems({}, failed, restored, (msg) => msg).preview).toBe("")
})

it("keeps triage shortcuts scoped to an idle, eligible pane", () => {
	const bindings = triageBindings(triage, (action) => action)
	expect(pageStep(bindings, idleChord, { key: "@", shift: true }, 0).message).toBe("decline")
	expect(pageStep(bindings, idleChord, { key: "1", shift: true }, 0).message).toBe("accept")
	expect(pageStep(bindings, idleChord, { key: "h", editable: true }, 0).message).toBeUndefined()
	for (const options of [{ busy: true }, { shortcuts: false }, { open: "decline" as const }]) {
		expect(triageBindings({ ...triage, ...options }, (action) => action)).toEqual([])
	}
})

it("confirms only the current original and keeps a cancel path when eligibility is lost", () => {
	const props: TriageActionsProps = { ...triage, open: "duplicate", duplicateOf: { id: "old", subject: "Sync stalls", meta: "Team A" } }
	const panel = (p: TriageActionsProps) => triageItems({}, p, initialTriage(), (msg) => msg)
	const confirm = panel(props).items.find((i) => i.id === "duplicate:old")
	expect(confirm?.label).toContain("Team A")
	const moved = panel({ ...props, duplicateOf: { id: "new", subject: "Sync broken" } })
	expect(navigate([{ id: "issue", items: moved.items, x: 0, y: 0 }], point(start("issue"), "issue", "duplicate:old"), "return")).toMatchObject({ kind: "focus" })
	for (const next of [{ noDuplicate: true }, { busy: true }, { duplicateOf: null }]) {
		const stale = { ...props, ...next }
		expect(triageStep(stale, initialTriage(), Choose.PressedConfirm()).events).toEqual([])
		expect(panel(stale).items.some((i) => i.id === "cancel" && !i.disabled)).toBe(true)
	}
	expect(triageStep(props, initialTriage(), Choose.PressedConfirm()).events).toEqual([{ _tag: "MarkedDuplicate", of: "old" }, { _tag: "RequestedPanel", panel: null }])
})

it("never treats an unrecognized phrase as a preset, or a stale snooze as a new decision", () => {
	const props: TriageActionsProps = { ...triage, open: "snooze", snoozedUntil: "2026-03-03T08:00" }
	const model = { ...initialTriage(), snoozeText: "nonsense" }
	const choices = triageItems({}, props, model, (msg) => msg)
	expect(choices.items[0]?.onSubmit).toBeUndefined()
	const unsnooze = choices.items.find((i) => i.id === "unsnooze")?.activate?.()
	if (!unsnooze) throw new Error("Missing unsnooze")
	expect(triageStep(props, model, unsnooze).events.map((e) => e._tag)).toEqual(["Unsnoozed", "RequestedPanel"])
	expect(triageStep({ ...props, open: null }, model, unsnooze).events).toEqual([])
	expect(triageStep(props, model, Choose.PickedSnooze({ until: "2026-03-01T09:00" })).events).toEqual([])
})

it("keeps opening a ranked match separate from marking a duplicate", () => {
	const items = [{ id: "old", key: "X-7", title: "Sync", closed: true, score: 0.928 }]
	const options = { items, onOpen: (id: string) => `open:${id}` }
	expect(similarItems({}, options).items.map((i) => i.activate())).toEqual(["open:old"])
	const matches = similarItems({}, { ...options, onMark: (id) => `mark:${id}` })
	expect(matches.rows[0]?.detail).toBe("93% alike, closed")
	expect(matches.items[1]?.activate()).toBe("mark:old")
	expect(similarItems({}, { ...options, items: [] }).items).toEqual([])
})

it("creates again on desktop after Escape, with the same description and chosen stage", () => run(Effect.gen(function* () {
	const app = yield* Play.make(DesktopInlineCreate, create)
	const title = Locator.testId("inline-create-P-title")
	yield* app.fire(Locator.testId("inline-create-P"), "press", press)
	yield* app.fire(title, "input", { value: " Fix " })
	yield* app.fire(Locator.testId("inline-create-P-description"), "input", { value: " Why " })
	yield* app.fire(role("button", { name: "Stage: Draft" }), "press", press)
	yield* app.fire(role("radio", { name: "Active" }), "press", press)
	yield* app.fire(title, "keyPress", { key: "Escape" })
	yield* app.fire(Locator.testId("inline-create-P"), "press", press)
	yield* app.fire(title, "submit", { value: " Fix " })
	yield* app.fire(title, "input", { value: "Next" })
	yield* app.fire(role("button", { name: "Create" }), "press", press)
	yield* app.expect(Locator.testId("inline-create-P")).toExist()
	expect(app.root.emitted).toMatchObject([{ title: "Fix", description: "Why", values: { status: "active" } }, { title: "Next", description: "", values: { status: "active" } }])
})))

it("emits the desktop decision with only the landing fields, then asks to close", () => run(Effect.gen(function* () {
	const app = yield* Play.make(DesktopTriageActions, { ...triage, open: "accept" })
	yield* app.fire(Locator.testId("triage-note"), "input", { value: " Yes " })
	yield* app.fire(role("checkbox", { name: "Follow updates" }), "press", press)
	yield* app.fire(Locator.testId("triage-confirm"), "press", press)
	expect(app.root.emitted).toEqual([{ _tag: "Accepted", note: "Yes", subscribe: false, values: { owner: "me", status: "draft" } }, { _tag: "RequestedPanel", panel: null }])
})))
