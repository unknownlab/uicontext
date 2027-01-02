import { execFileSync } from "node:child_process"
import { Effect } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Component } from "effect/ui"
import { Locator, Play, TestHost } from "effect/ui/testing"
import { expect, it } from "vitest"
import { SampleLatency } from "../../src/templates/shared/sample.ts"
import { DesktopRecords } from "../../src/templates/tables/desktop/App.ts"
import { workbenchServices, workspace } from "../../src/templates/tables/keyboard/Workbench.ts"
import { role, run } from "./native.ts"

const Records = DesktopRecords.pipe(Component.provide(workbenchServices))
const search = Locator.testId("records-search")
const field = Locator.testId("records-value")
const button = (name: string | RegExp) => role("button", { name })
const press = { x: 0, y: 0 }

it("opens on the grid, filters the visible selection and switches from a board to linked contacts", () => run(Effect.gen(function* () {
	const p = yield* Play.make(Records, {})
	yield* TestHost.settle
	expect(p.root.model()?.open).toBe(false)
	yield* p.fire(button("Filter"), "press", press)
	yield* p.fire(button("Qualified"), "press", press)
	yield* p.fire(role("checkbox", { name: "Select all records" }), "press", press)
	expect(p.root.model()?.selected).toHaveLength(2)
	yield* p.fire(role("checkbox", { name: "Select Northline" }), "press", press)
	expect(p.root.model()?.selected).toHaveLength(1)
	yield* p.fire(button("Fields"), "press", press)
	yield* p.fire(button("Hide Industry"), "press", press)
	expect(p.root.model()?.hidden).toContain("industry")
	yield* p.fire(button("Pipeline"), "press", press)
	expect(p.root.model()).toMatchObject({ viewId: "pipeline", selected: [], filter: null, hidden: [] })
	yield* p.fire(button("Northline"), "press", press)
	yield* p.fire(button("Open Lucas Meyer"), "press", press)
	yield* TestHost.settle
	expect(p.root.model()).toMatchObject({ table: "Contacts", open: true })
	yield* p.fire(button("Close"), "press", press)
	expect(p.root.model()?.open).toBe(false)
}).pipe(Effect.provideService(SampleLatency, 0))))

it("validates a cell locally, keeps a refused stage change and retries through the base", () => run(Effect.gen(function* () {
	const p = yield* Play.make(Records, {})
	yield* TestHost.settle
	yield* p.fire(search, "input", { value: "Northline" })
	yield* p.fire(button("Northline"), "press", press)
	yield* p.fire(button(/^Edit Stage:/u), "press", press)
	yield* p.fire(field, "input", { value: "Unknown" })
	yield* p.fire(button("Save"), "press", press)
	expect(p.root.model()?.error).toMatch(/isn't a choice/u)
	yield* p.fire(field, "input", { value: "Won" })
	yield* p.fire(button("Save"), "press", press)
	yield* TestHost.settle
	expect(p.root.model()?.error).toMatch(/signed contract/u)
	expect(p.root.model()?.editor?.text).toBe("Won")
	yield* p.fire(field, "input", { value: "Proposal" })
	yield* p.fire(field, "submit", { value: "Proposal" })
	yield* TestHost.settle
	yield* p.expect(button("Edit Stage: Proposal")).toExist()
	expect(p.root.model()?.search).toBe("Northline")
}).pipe(Effect.provideService(SampleLatency, 0))))

it("keeps drafts associated with their original ID and edits ratings and checkboxes through Base", () => run(Effect.gen(function* () {
	const p = yield* Play.make(Records, {})
	yield* TestHost.settle
	yield* p.fire(search, "input", { value: "Northline" })
	yield* p.fire(button("Northline"), "press", press)
	yield* p.fire(button(/^Edit Health:/u), "press", press)
	yield* p.fire(field, "input", { value: "6" })
	yield* p.fire(button("Save"), "press", press)
	expect(p.root.model()?.error).toMatch(/whole number/u)
	const draft = p.root.model()
	if (!draft) throw new Error("Missing draft")
	const refreshed = workspace({ records: AsyncResult.success([{ id: "new", title: "Northline 2", values: {} }]), fields: AsyncResult.success([]), views: AsyncResult.success([]) }, draft)
	expect(refreshed.current).toBeUndefined()
	expect(draft.editor?.text).toBe("6")
	yield* p.fire(field, "input", { value: "4" })
	yield* p.fire(button("Save"), "press", press)
	yield* TestHost.settle
	yield* p.fire(button(/^Edit Champion:/u), "press", press)
	expect(p.root.model()?.editor?.text).toBe("false")
	yield* p.fire(field, "input", { value: "true" })
	yield* p.fire(button("Save"), "press", press)
	yield* TestHost.settle
	yield* p.fire(button(/^Edit Champion:/u), "press", press)
	expect(p.root.model()?.editor?.before).toBe(true)
}).pipe(Effect.provideService(SampleLatency, 0))))

it("navigates, resizes, creates and confirms deletes on OpenTUI", () => {
	const report = execFileSync("bun", ["--no-install", "test/hosts/tables-terminal.ts"], { encoding: "utf8", timeout: 15_000 })
	expect(report).toContain("PASS terminal records")
})
