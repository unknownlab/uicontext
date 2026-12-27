import * as Native from "@effect/ui-native/Native"
import { TestDevice } from "@effect/ui-native/testing"
import { Effect, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Locator, Play, Scene, Story, TestHost } from "effect/ui/testing"
import { describe, expect, it } from "vitest"
import { Autocomplete, AutocompleteEvents } from "../../src/native/Autocomplete.ts"
import { AutocompleteMessage as Auto } from "../../src/Autocomplete.core.ts"
import { ActionToolbar, type ActionToolbarItem, type ActionToolbarOptions } from "../../src/native/ActionToolbar.ts"
import type { ActionToolbarItem as WebItem, ActionToolbarOptions as WebToolbar } from "../../src/ActionToolbar.ts"
import { ButtonGroup, SplitButton, type ButtonGroupOptions, type SplitButtonOptions } from "../../src/native/ButtonGroup.ts"
import type { ButtonGroupOptions as WebGroup, SplitButtonOptions as WebSplit } from "../../src/ButtonGroup.ts"
import { Funnel, type FunnelOptions } from "../../src/native/Funnel.ts"
import type { FunnelOptions as WebFunnel } from "../../src/charts/Funnel.ts"
import { Gauge, type GaugeOptions, gaugeShare } from "../../src/native/Gauge.ts"
import type { GaugeOptions as WebGauge } from "../../src/charts/Gauge.ts"
import { ProgressRing, RadialChart, type ProgressRingOptions, type RadialChartOptions } from "../../src/native/Radial.ts"
import type { ProgressRing as WebRing, RadialChart as WebRadial } from "../../src/charts/Radial.ts"
import { SplitView, type SplitViewOptions } from "../../src/native/SplitView.ts"
import type { SplitViewOptions as WebPanes } from "../../src/SplitView.ts"
import { DesktopSplitView, SplitHandle } from "../../src/native/desktop/SplitView.ts"
import { layoutFor, LayoutKey } from "../../src/layout/key.ts"
import { DirectionKey } from "../../src/direction/key.ts"
import { LayoutProvider } from "../../src/native/Layout.ts"
import { type Accepts, parity, role, run } from "./native.ts"

// View slots take Fabric nodes rather than HTML. There is no implicit HTML submit on a phone,
// and widths are points, not CSS. Toolbar actions share the same fields except their icon slot.
parity<Accepts<Omit<ButtonGroupOptions<never>, "buttons">, Omit<WebGroup<never>, "style" | "buttons">>>(true)
parity<Accepts<Omit<SplitButtonOptions<never>, "onPress">, Omit<WebSplit<never>, "style" | "onPress">>>(true)
parity<Accepts<Omit<ActionToolbarOptions<never>, "items">, Omit<WebToolbar<never>, "style" | "items">>>(true)
type Item<A> = Omit<Extract<A, { value: string }>, "icon">
parity<Accepts<Item<ActionToolbarItem<never>>, Item<WebItem<never>>>>(true)
parity<Accepts<Omit<SplitViewOptions<never>, "list" | "detail" | "listWidth">, Omit<WebPanes<never>, "style" | "list" | "detail" | "listWidth">>>(true)
parity<Accepts<FunnelOptions<never>, Omit<WebFunnel<never>, "style">>>(true)
parity<Accepts<GaugeOptions, Omit<WebGauge, "style">>>(true)
parity<Accepts<ProgressRingOptions, Omit<Parameters<typeof WebRing<never>>[1], "style">>>(true)
parity<Accepts<RadialChartOptions, Omit<Parameters<typeof WebRadial<never>>[1], "style">>>(true)

const press = { x: 0, y: 0 }
const button = (name: string | RegExp) => role("button", { name })
const Msg = UiSchema.TaggedEnum({ Pick: { value: Schema.String } })
const pick = (value: string) => Msg.Pick({ value })
const Controls = Native.component({ name: "CatalogControls", props: Schema.Struct({ disabled: Schema.Boolean }), message: Msg, model: Schema.String }).make({
	init: () => "", update: { Pick: (_, { value }) => value },
	view: (h, result) => h.view.children(
		h.text.prop("testID", "result").children(result),
		ButtonGroup(h, { label: "Zoom", buttons: [{ label: "In", onPress: pick("zoom") }, { label: "Out", disabled: true, onPress: pick("out") }] }),
		SplitButton(h, { label: "Export", menuLabel: "Other formats", disabled: h.props.disabled, tone: "accent", onPress: pick("export"), onSelect: pick,
			entries: [{ _tag: "Item", label: "PDF", value: "pdf" }, { _tag: "Item", label: "Private", value: "private", disabled: true }] }),
		ActionToolbar(h, { label: "Edit", framed: true, disabled: h.props.disabled, items: [{ value: "bold", label: "Bold", pressed: true }, { kind: "separator" }, { value: "undo", label: "Undo" }],
			onPress: (value, pressed) => pick(`${value}:${pressed}`) }),
		Gauge(h, { label: "Latency", min: 10, max: 110, value: 130, target: 90, bands: [{ upTo: 110, label: "Slow", tone: "warning" }], locale: "en-US" }),
		ProgressRing(h, { label: "Hours", value: 12, max: 10, locale: "en-US" }),
		RadialChart(h, { label: "Budgets", rings: [{ id: "a", label: "Travel", max: 0, value: 0 }, { id: "b", label: "Meals", value: 7, max: 10 }] }),
		Funnel(h, { label: "Sales", steps: [{ id: "start", label: "Viewed", value: 200 }, { id: "end", label: "Paid", value: 50 }], selected: "end", select: pick, locale: "en-US" }),
	),
})

it("distinguishes the default action, alternative, toggle and ordinary toolbar actions", () => run(Effect.gen(function* () {
	const s = yield* Play.make(Controls, { disabled: false })
	const result = () => Locator.textOf(s.root.get(Locator.testId("result")))
	yield* s.fire(button("In"), "press", press)
	expect(result()).toBe("zoom")
	expect(s.root.get(button("Out")).props?.accessibilityState).toMatchObject({ disabled: true })
	yield* s.fire(button("Export"), "press", press)
	expect(result()).toBe("export")
	yield* s.expect(Locator.tag("modal")).toBeAbsent()
	yield* s.fire(button("Other formats"), "press", press)
	expect(s.root.get(role("menuitem", { name: "Private" })).props?.accessibilityState).toMatchObject({ disabled: true })
	yield* s.fire(role("menuitem", { name: "PDF" }), "press", press)
	expect(result()).toBe("pdf")
	yield* s.fire(button("Bold"), "press", press)
	expect(result()).toBe("bold:false")
	yield* s.fire(button("Undo"), "press", press)
	expect(result()).toBe("undo:undefined")
	s.root.setProps({ disabled: true })
	yield* TestHost.settle
	for (const name of ["Bold", "Undo", "Other formats", "Export"]) expect(s.root.get(button(name)).props?.accessibilityState).toMatchObject({ disabled: true })
})))

it("keeps raw readings in accessible descriptions, even when the dial is clamped", () => {
	const s = Scene.start(Controls, { disabled: false })
	const reading = (name: string) => s.get(role("meter", { name })).props?.accessibilityValue
	expect(reading("Latency")).toEqual({ min: 10, max: 110, now: 110, text: "130 of 10 to 110, Slow; target 90" })
	expect(reading("Hours")).toMatchObject({ now: 10, text: "12 of 10, 120%" })
	expect(reading("Travel")).toMatchObject({ now: 0 })
	expect(reading("Meals")).toMatchObject({ now: 7 })
	expect(gaugeShare(NaN, 0, 100)).toBe(0)
	const paid = button("Paid, 50 · 25% of Viewed, 25% continued · 150 dropped")
	expect(Locator.textOf(s.get(paid))).toMatch(/Paid\s*50 · 25% of Viewed\s*25% continued · 150 dropped/u)
	s.fire(paid, "press", press)
	expect(Locator.textOf(s.get(Locator.testId("result")))).toBe("end")
})

it("keeps free text, filters accents and rejects removed, loading and disabled suggestions", () => {
	const props = { label: "Town", value: "montre", suggestions: [{ value: "ca", label: "Montréal" }, { value: "us", label: "Boston" }] }
	const s = Scene.start(Autocomplete, props)
	const field = Locator.testId("autocomplete-field")
	s.fire(field, "focus").expect(button("Boston")).toBeAbsent()
	s.fire(button("Montréal"), "press", press).emitted(AutocompleteEvents.RequestedChange({ value: "Montréal" }))
	s.fire(field, "input", { value: "Someplace" }).emitted(AutocompleteEvents.RequestedChange({ value: "Someplace" }))
	const story = Story.start(Autocomplete, props).send(Auto.Opened())
	for (const update of [{ loading: true }, { suggestions: [] }, { disabled: true }, { value: "bo" }]) {
		story.props({ ...props, ...update }).send(Auto.Picked({ id: "ca" }))
		expect(story.current.emitted).toEqual([])
	}
	story.props({ ...props, remote: true }).send(Auto.Picked({ id: "us" })).emitted(AutocompleteEvents.RequestedChange({ value: "Boston" }))
})

const Panes = Native.component({ name: "CatalogPanes", model: Schema.String, message: Msg, props: Schema.Struct({ open: Schema.Boolean, desktop: Schema.Boolean }) }).make({
	init: () => "", update: { Pick: (_, { value }) => value },
	view: (h, result) => {
		const props = { open: h.props.open, list: h.text.children("Letters"), detail: h.text.children("Draft", result), listLabel: "Inbox", detailLabel: "Letter", backLabel: "Inbox", onBack: pick("back") }
		return h.props.desktop ? DesktopSplitView(h, { ...props, listWidth: 350, onResize: (width) => pick(String(width)) }) : SplitView(h, props)
	},
})

describe("stable split panes", () => {
	it.each([true, false])("keeps both siblings but excludes the covered one; desktop: %s", (desktop) => {
		const s = Scene.start(Panes, { open: true, desktop })
		s.shared(LayoutKey, layoutFor(390, 844))
		expect(s.get(Locator.testId("queue")).props).toMatchObject({ pointerEvents: "none", accessibilityElementsHidden: true })
		s.fire(button("Back to Inbox"), "press", press)
		s.props({ desktop, open: false })
		expect(s.get(Locator.testId("detail")).props).toMatchObject({ pointerEvents: "none", importantForAccessibility: "no-hide-descendants" })
		s.shared(LayoutKey, layoutFor(1000, 844))
		expect(s.get(Locator.testId("detail")).props).toMatchObject({ pointerEvents: "auto" })
		s.shared(LayoutKey, layoutFor(900, 844, { start: 420, width: 28 }))
		s.expect(Locator.testId("split-resize")).toBeAbsent()
		expect(s.get(Locator.testId("split-hinge")).props?.width).toBe(28)
		expect(s.get(Locator.testId("queue")).props?.width).toBe(420)
	})
	it("mounts the adjustable handle only on a wide, unobstructed surface", () => run(Effect.gen(function* () {
		const Owner = Native.component({ name: "PaneOwner", model: Schema.Null, message: Schema.Never, props: Schema.Struct({ folded: Schema.Boolean }) }).make({
			init: () => null, update: () => null,
			view: (h) => LayoutProvider(h, { props: { hinge: h.props.folded ? { start: 420, width: 28 } : null }, view: () => Panes(h, { props: { desktop: true, open: true } }) }),
		})
		const device = yield* TestDevice.TestDevice
		device.resize({ width: 900, height: 844 })
		const s = yield* Play.make(Owner, { folded: false })
		const grip = Locator.testId("split-resize")
		yield* s.fire(grip, "accessibilityAction", { actionName: "increment" })
		yield* s.expect(Locator.text("Draft366")).toExist()
		s.root.setProps({ folded: true })
		yield* TestHost.settle
		yield* s.expect(grip).toBeAbsent()
		yield* s.expect(Locator.testId("split-hinge")).toExist()
		device.resize({ width: 390, height: 844 })
		yield* TestHost.settle
		yield* s.expect(button("Back to Inbox")).toExist()
		yield* s.expect(Locator.text("Draft366")).toExist()
	})))
	it("drags from the original width, clamps, commits once, and cancels in RTL", () => {
		const props = { width: 316, total: 800, label: "Inbox" }
		const s = Story.start(SplitHandle, props)
		s.send({ _tag: "Start" }).send({ _tag: "Drag", dx: 50 }).emitted({ _tag: "Moved", width: 366 })
		s.props({ ...props, width: 366 }).send({ _tag: "Drag", dx: 75 }).emitted({ _tag: "Moved", width: 391 })
		s.send({ _tag: "Drag", dx: 900 }).emitted({ _tag: "Moved", width: 520 })
		s.send({ _tag: "End" }).emitted({ _tag: "Committed", width: 520 })
		s.send({ _tag: "End" })
		expect(s.current.emitted).toEqual([])
		s.shared(DirectionKey, "rtl").send({ _tag: "Start" }).send({ _tag: "Drag", dx: 50 }).emitted({ _tag: "Moved", width: 316 })
		s.send({ _tag: "Cancel" }).emitted({ _tag: "Moved", width: 366 })
	})
})
