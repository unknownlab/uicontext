import { Locator, Scene, Story } from "effect/ui/testing"
import { describe, expect, it } from "vitest"
import { NotificationSettings, NotificationSettingsEvents as Notify } from "../../src/native/NotificationSettings.ts"
import { NotificationSettingsLogic, NotificationSettingsMessage as Msg } from "../../src/blocks/saas/NotificationSettings.core.ts"
import { WelcomeChecklist, WelcomeChecklistEvents as Welcome } from "../../src/native/WelcomeChecklist.ts"
import { EmptyState, EmptyStateEvents as Empty } from "../../src/native/EmptyStates.ts"
import { role } from "./native.ts"

const press = { x: 0, y: 0 }
const notifications = {
	channels: [{ id: "email", label: "Email" }, { id: "push", label: "Push" }],
	groups: [{ title: "Account", events: [
		{ id: "bill", label: "Billing", locked: { channels: ["email"], reason: "Required by workspace" } },
		{ id: "message", label: "Messages" }, { id: "invite", label: "Invites" },
	] }],
	on: ["message:email", "bill:email"], digest: "weekly", digestOptions: [{ value: "weekly", label: "Weekly" }, { value: "daily", label: "Daily" }],
}

describe("installable Native blocks", () => {
	it("announces mixed channels, preserves locked emails and requests digest changes", () => {
		const s = Scene.start(NotificationSettings, notifications)
		const all = role("checkbox", { name: "All email notifications" })
		expect(s.get(all).props?.accessibilityState).toMatchObject({ checked: "mixed" })
		expect(s.get(Locator.testId("bill:email")).props?.accessibilityState).toMatchObject({ disabled: true, checked: true })
		s.fire(all, "press", press).emitted(Notify.RequestedChange({ keys: ["message:email", "invite:email"], on: true }))
		s.fire(Locator.testId("bill:push"), "press", press).emitted(Notify.RequestedChange({ keys: ["bill:push"], on: true }))
		s.fire(role("radio", { name: "Daily" }), "press", press).emitted(Notify.RequestedDigest({ digest: "daily" }))
		s.props({ ...notifications, on: [], error: "Offline" }).expect(Locator.text("Offline")).toExist()
		expect(s.get(role("radio", { name: "Daily" })).props?.accessibilityState).toMatchObject({ disabled: true })
	})
	it("rejects stale changes in the shared logic, not only in the disabled control", () => {
		const s = Story.start(NotificationSettingsLogic, notifications)
		for (const message of [Msg.ToggledColumn({ channel: "gone", on: true }), Msg.ToggledCell({ event: "bill", channel: "email", on: false }),
			Msg.ToggledCell({ event: "gone", channel: "email", on: true }), Msg.PickedDigest({ digest: "gone" })]) {
			s.send(message)
			expect(s.current.emitted).toEqual([])
		}
		s.props({ ...notifications, on: [] }).send(Msg.PickedDigest({ digest: "daily" }))
		expect(s.current.emitted).toEqual([])
	})
	it("follows the first incomplete step and lets a completed step be reopened", () => {
		const steps = ["Profile", "Invite"].map((title) => ({ id: title, title, description: `Start ${title}`, action: { label: `Do ${title}` }, done: false }))
		const props = { name: "Ada", workspace: "Example", steps }
		const s = Scene.start(WelcomeChecklist, props)
		s.fire(role("button", { name: "Do Profile" }), "press", press).emitted(Welcome.RequestedStep({ id: "Profile" }))
		s.fire(role("checkbox", { name: "Profile: done" }), "press", press).emitted(Welcome.RequestedDone({ id: "Profile", done: true }))
		s.props({ ...props, steps: steps.map((step) => ({ ...step, done: step.id === "Profile" })) })
		s.expect(Locator.text("Start Invite")).toExist()
		s.fire(role("button", { name: "Profile" }), "press", press).expect(Locator.text("Start Profile")).toExist()
		s.fire(role("button", { name: "Hide checklist" }), "press", press).emitted(Welcome.RequestedHide())
	})
	it("doesn't dispatch a removed suggestion or action from a stale button", () => {
		const props = { kind: "no-results", title: "Missing", hint: "Search", actions: [{ id: "all", label: "All" }] } as const
		const s = Story.start(EmptyState, { ...props, suggestion: "April" })
		s.props({ ...props, actions: [] }).send({ _tag: "ClickedAction", id: "all" })
		expect(s.current.emitted).toEqual([])
		s.send({ _tag: "ClickedSuggestion" })
		expect(s.current.emitted).toEqual([])
	})
	it("separates spelling suggestions from app routes, including relative hrefs", () => {
		const s = Scene.start(EmptyState, { kind: "no-results", title: "No orders", hint: "Try another search", suggestion: "April", actions: [{ id: "all", label: "All orders", href: "/orders" }] })
		s.fire(role("button", { name: "Did you mean April?" }), "press", press).emitted(Empty.RequestedSuggestion({ query: "April" }))
		s.fire(role("button", { name: "All orders" }), "press", press).emitted(Empty.RequestedAction({ id: "all" }))
	})
})
