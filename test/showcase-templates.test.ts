import { TestDevice } from "@effect/ui-native/testing"
import { Effect, Layer } from "effect"
import { Locator, Play, TestHost } from "effect/ui/testing"
import { expect, it } from "vitest"
import { templates } from "../showcase/shared/templates.ts"

import { SampleLatency } from "../src/templates/shared/sample.ts"

const labels: Record<string, string> = { tables: "Companies", "saas-dashboard": "Monthly recurring revenue", "team-chat": "DMs", "issue-tracker": "Inbox", shop: "Search the shop", "ai-chat": "How can I help today?" }
for (const [id, screen] of Object.entries(templates)) {
	it(`mounts ${id} with its own history and returns at the root on Android Back`, () => Effect.gen(function* () {
		const device = yield* TestDevice.TestDevice
		const play = yield* Play.make(screen, {})
		yield* TestHost.settle
		expect(play.root.text()).toContain(labels[id])
		if (id === "shop") {
			yield* play.fire(Locator.testId("product-kestrel-mug"), "press", { x: 0, y: 0 })
			yield* play.expect(Locator.testId("shop-add")).toExist()
			device.pressBack()
			yield* TestHost.settle
			expect(play.root.emitted).toEqual([])
			yield* play.expect(Locator.testId("product-kestrel-mug")).toExist()
		}
		device.pressBack()
		yield* TestHost.settle
		expect(play.root.emitted).toEqual([{ _tag: "Close" }])
	}).pipe(Effect.scoped, Effect.provide(Layer.mergeAll(TestHost.layer(), TestDevice.layer("android"), Layer.succeed(SampleLatency, 0))), Effect.runPromise))
}
