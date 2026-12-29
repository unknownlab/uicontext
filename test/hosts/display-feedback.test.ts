import * as Native from "@effect/ui-native/Native"
import { Cause, Effect, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { UiSchema } from "effect/ui"
import { Locator, Play, Scene } from "effect/ui/testing"
import { expect, it } from "vitest"
import { DesktopAvatarGroup } from "../../src/native/desktop/AvatarGroup.ts"
import { DesktopBadge } from "../../src/native/desktop/Badge.ts"
import { DesktopCountBadge } from "../../src/native/desktop/CountBadge.ts"
import { DesktopDateDivider } from "../../src/native/desktop/DateDivider.ts"
import { DesktopMeter } from "../../src/native/desktop/Meter.ts"
import { DesktopProgress } from "../../src/native/desktop/Progress.ts"
import { DesktopQueryView } from "../../src/native/desktop/QueryView.ts"
import { DesktopStatus } from "../../src/native/desktop/StatusBadge.ts"
import { queryItems } from "../../src/tui/QueryView.ts"
import { role, run } from "./native.ts"

const Msg = UiSchema.TaggedEnum({ Retry: {}, Recover: {} })
const actions = { label: "Tickets", retry: Msg.Retry(), recover: { Gone: Msg.Recover() }, copy: { Gone: { sentence: "Moved", action: "Find again" } } }
const failed = (waiting: boolean) => AsyncResult.failureWithPrevious(Cause.fail({ _tag: "Gone" }), { previous: Option.some(AsyncResult.success("Ticket 1")), waiting })
const people = ["Ada", "Lee", "Kim"].map((name) => ({ name, id: name }))
const Sample = Native.component({ name: "Feedback", props: Schema.Struct({ waiting: Schema.Boolean }), message: Msg, model: Schema.String }).make({
	init: () => "", update: { Retry: () => "retry", Recover: () => "recover" },
	view: (h, result) => h.view.children(
		h.text.prop("testID", "request").children(result),
		DesktopAvatarGroup(h, { props: { label: "Editors", people, max: 2 } }),
		DesktopBadge(h, { label: "Team" }), DesktopStatus(h, { label: "Online", tone: "success", live: true }),
		DesktopCountBadge(h, { count: 125, max: 99, noun: "ticket", testID: "count" }),
		DesktopDateDivider(h, { label: "Yesterday" }), DesktopMeter(h, { label: "Capacity", value: 110, max: 100 }),
		DesktopProgress(h, { label: "Loading", value: null }),
		DesktopQueryView(h, failed(h.props.waiting), { ...actions, ready: (value) => h.text.children(value) }),
	),
})

it("keeps the previous page, chooses the rejection's action and prevents duplicate retries", () => {
	const s = Scene.start(Sample, { waiting: false })
	s.expect(Locator.text("Ticket 1")).toExist().expect(Locator.text("99+")).toExist()
	expect(s.get(Locator.testId("count")).props?.accessibilityLabel).toBe("125 tickets")
	s.expect(role("separator", { name: "Yesterday" })).toExist().expect(role("status", { name: "Online" })).toExist()
	s.fire(role("button", { name: "Find again" }), "press", { x: 0, y: 0 })
	expect(Locator.textOf(s.get(Locator.testId("request")))).toBe("recover")
	s.props({ waiting: true })
	expect(s.get(role("button", { name: "Find again" })).props?.accessibilityState).toMatchObject({ disabled: true, busy: true })
})

it("exposes overflow members in a desktop dialog", () => run(Effect.gen(function* () {
	const p = yield* Play.make(DesktopAvatarGroup, { label: "Editors", people, max: 2 })
	yield* p.fire(role("button", { name: "+2, show all 3 people" }), "press", { x: 0, y: 0 })
	yield* p.expect(Locator.text("Kim")).toExist()
})))

it("uses the same retry guard and retained page for terminal actions", () => {
	const state = queryItems<typeof Msg.Type, string, unknown>(failed(true), actions)
	expect(state.items[0]).toMatchObject({ disabled: true, onPress: Msg.Recover() })
	expect(Option.getOrUndefined(state.value)).toBe("Ticket 1")
})
