import { TestDevice } from "@effect/ui-native/testing"
import { Effect, Layer } from "effect"
import { RouterStack } from "effect/ui"
import { Locator, Play, TestHost } from "effect/ui/testing"
import { describe, expect, it } from "vitest"
import { ShopNative } from "../../src/templates/shop/native/App.ts"
import { ShopRoute } from "../../src/templates/shop/routes.ts"
import { ShopFixture } from "../../src/templates/shop/services/Shop.ts"
import { SampleLatency, SampleOutage } from "../../src/templates/shared/sample.ts"
import { role } from "./native.ts"

const press = { x: 0, y: 0 }
const button = (name: string | RegExp) => role("button", { name })
const id = Locator.testId
const layers = (os: "ios" | "android", url = "/") => Layer.mergeAll(TestHost.layer(), TestDevice.layer(os), RouterStack.layer({ routes: ShopRoute, url }), Layer.succeed(SampleLatency, 0))

for (const os of ["ios", "android"] as const) describe(`Shop on ${os}`, () => {
	it("searches, configures a variant, changes quantity, validates and places an order", () => Effect.gen(function* () {
		const p = yield* Play.make(ShopNative, RouterStack.props(ShopRoute))
		yield* p.expect(id("product-kestrel-mug")).toExist()
		yield* p.fire(id("shop-search"), "input", { value: "no such product" })
		yield* p.fire(button("Search"), "press", press)
		yield* p.expect(Locator.text("No matching products")).toExist()
		yield* p.fire(id("shop-search"), "input", { value: "kestrel" })
		yield* p.fire(button("Search"), "press", press)
		yield* p.fire(id("product-kestrel-mug"), "press", press)
		yield* p.fire(role("radio", { name: "Clay" }), "press", press)
		yield* p.expect(role("radio", { name: "Clay", checked: true })).toExist()
		yield* p.fire(id("shop-add"), "press", press)
		yield* p.expect(button("Basket (1)")).toExist()
		yield* p.fire(id("shop-basket"), "press", press)
		yield* p.expect(Locator.text("Clay")).toExist()
		yield* p.fire(button("One more Kestrel mug"), "press", press)
		yield* p.expect(button("Basket (2)")).toExist()
		expect(Locator.textOf(p.root.get(id("shop-total")))).toContain("$41.00")
		yield* p.fire(button("Checkout"), "press", press)
		yield* p.fire(id("shop-order"), "press", press)
		yield* p.expect(Locator.text("Enter an email like name@example.com")).toExist()
		for (const [field, value] of Object.entries({ name: "  Ada  ", email: "ada@example.org", line1: "42 Main", city: "Boston", postcode: "02108" })) {
			yield* p.fire(id(`checkout-${field}`), "input", { value })
		}
		yield* p.fire(role("radio", { name: "Express, next working day" }), "press", press)
		expect(Locator.textOf(p.root.get(id("shop-total")))).toContain("$48.00")
		yield* p.fire(button("Back"), "press", press)
		yield* p.fire(button("Checkout"), "press", press)
		expect(p.root.get(id("checkout-city")).props?.value).toBe("Boston")
		yield* p.fire(id("shop-order"), "press", press)
		yield* p.expect(Locator.text("Order Q-10482")).toExist()
		yield* p.expect(Locator.text("Ada")).toExist()
		yield* p.expect(button("Basket (0)")).toExist()
		expect(Locator.textOf(p.root.get(id("shop-total")))).toContain("$48.00")
		yield* p.fire(button("Shop"), "press", press)
		yield* p.fire(id("product-kestrel-mug"), "press", press)
		yield* p.fire(id("shop-add"), "press", press)
		yield* p.fire(id("shop-basket"), "press", press)
		yield* p.fire(button(/Remove Kestrel mug/u), "press", press)
		yield* p.expect(Locator.text("Your basket is empty")).toExist()
	}).pipe(Effect.scoped, Effect.provide(layers(os)), Effect.runPromise))

	it("handles an optimistic refusal and reads back the new stock on a deep link", () => Effect.gen(function* () {
		const p = yield* Play.make(ShopNative, RouterStack.props(ShopRoute))
		yield* p.fire(button("Increase quantity"), "press", press)
		yield* p.fire(id("shop-add"), "press", press)
		yield* p.expect(role("alert", { name: /Only 1 left/u })).toExist()
		yield* p.expect(button("Basket (0)")).toExist()
		yield* p.fire(button("Dismiss"), "press", press)
		yield* p.expect(Locator.text("Only 1 left")).toExist()
		yield* p.fire(button("Decrease quantity"), "press", press)
		yield* p.fire(id("shop-add"), "press", press)
		yield* p.expect(button("Basket (1)")).toExist()
	}).pipe(Effect.scoped, Effect.provide(layers(os, "/products/kestrel-mug?color=slate")), Effect.runPromise))

	it("paginates and filters without losing the URL on Back", () => Effect.gen(function* () {
		const p = yield* Play.make(ShopNative, RouterStack.props(ShopRoute))
		const cards = () => p.root.all(role("button")).filter((node) => String(node.props?.testID).startsWith("product-")).length
		expect(cards()).toBe(12)
		yield* p.fire(button(/^Show \d+ more/u), "press", press)
		expect(cards()).toBeGreaterThan(12)
		yield* p.fire(button("Kitchen"), "press", press)
		yield* p.fire(id("product-kestrel-mug"), "press", press)
		yield* p.fire(button("Back"), "press", press)
		yield* p.expect(role("heading", { name: "Kitchen" })).toExist()
	}).pipe(Effect.scoped, Effect.provide(layers(os)), Effect.runPromise))

	it("distinguishes an empty shop from a failed read", () => Effect.gen(function* () {
		const p = yield* Play.make(ShopNative, RouterStack.props(ShopRoute))
		yield* p.expect(Locator.text("The shelves are empty")).toExist()
	}).pipe(Effect.scoped, Effect.provideService(ShopFixture, "empty"), Effect.provide(layers(os)), Effect.runPromise))
	it("offers to retry on a failed read", () => Effect.gen(function* () {
		const p = yield* Play.make(ShopNative, RouterStack.props(ShopRoute))
		yield* p.expect(button("Try again")).toExist()
	}).pipe(Effect.scoped, Effect.provideService(SampleOutage, true), Effect.provide(layers(os)), Effect.runPromise))
})
