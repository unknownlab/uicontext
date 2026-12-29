import { execFileSync } from "node:child_process"
import { Effect } from "effect"
import { Component } from "effect/ui"
import { Locator, Play, TestHost } from "effect/ui/testing"
import { expect, it } from "vitest"
import { SampleLatency } from "../../src/templates/shared/sample.ts"
import { DesktopAccounts } from "../../src/templates/saas-dashboard/desktop/App.ts"
import { services } from "../../src/templates/saas-dashboard/keyboard/Console.ts"
import { role, run } from "./native.ts"

const Accounts = DesktopAccounts.pipe(Component.provide(services))
const button = (name: string | RegExp) => role("button", { name })
const press = { x: 0, y: 0 }
it("cancels a payment retry, opens a customer and appends a note through Dashboard", () => run(Effect.gen(function* () {
	const p = yield* Play.make(Accounts, {})
	yield* TestHost.settle
	yield* p.fire(button("Retry failed payments"), "press", press)
	expect(p.root.model()?.confirm?._tag).toBe("Payments")
	yield* p.fire(button("Cancel"), "press", press)
	expect(p.root.model()?.confirm).toBeNull()
	yield* p.fire(button("Customers"), "press", press)
	yield* p.fire(Locator.testId("search"), "input", { value: "bluefin" })
	yield* p.fire(button(/^Bluefin Analytics/u), "press", press)
	yield* TestHost.settle
	expect(p.root.model()?.account).toBe("bluefin-analytics")
	yield* p.fire(Locator.testId("note"), "input", { value: "Schedule renewal review" })
	yield* p.fire(button("Save note"), "press", press)
	yield* TestHost.settle
	expect(p.root.model()?.note).toBe("")
	yield* p.expect(Locator.text(/Schedule renewal review/u)).toExist()
	yield* p.fire(button("Billing"), "press", press)
	yield* p.fire(button("Cancel plan"), "press", press)
	expect(p.root.model()?.confirm).toMatchObject({ _tag: "Plan", id: "bluefin-analytics" })
}).pipe(Effect.provideService(SampleLatency, 0))))
it("opens an account on a resized OpenTUI dashboard", () => {
	const report = execFileSync("bun", ["--no-install", "test/hosts/dashboard-terminal.ts"], { encoding: "utf8", timeout: 15_000 })
	expect(report).toContain("PASS terminal dashboard")
})
