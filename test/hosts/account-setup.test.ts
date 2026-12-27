import * as Native from "@effect/ui-native/Native"
import { Effect, Redacted, Schema } from "effect"
import { Locator, Play, Story, TestHost } from "effect/ui/testing"
import { expect, it } from "vitest"
import { accepted, pending, refused } from "../../src/domain/Outcome.ts"
import type { FormSection as WebSection } from "../../src/forms/FormLayout.ts"
import type { FormWizardOptions as WebWizard } from "../../src/forms/Wizard.ts"
import { AcceptInvite, AcceptInviteEvents, AcceptInviteProps } from "../../src/native/AcceptInvite.ts"
import type { FormSectionOptions } from "../../src/native/FormLayout.ts"
import { ResetPassword } from "../../src/native/ResetPassword.ts"
import { SignUp, SignUpEvents, SignUpProps } from "../../src/native/SignUp.ts"
import { TwoFactorSetup, TwoFactorSetupEvents, TwoFactorSetupProps } from "../../src/native/TwoFactorSetup.ts"
import type { FormWizardOptions } from "../../src/native/Wizard.ts"
import { WorkspaceSetup } from "../../src/native/WorkspaceSetup.ts"
import { type Accepts, parity, role, run } from "./native.ts"

// A screen supplies native children, not StyleX styles or HTML controls.
parity<Accepts<Omit<FormSectionOptions<never>, "children">, Omit<Parameters<typeof WebSection<never, []>>[1], "children" | "style">>>(true)
parity<Accepts<Omit<FormWizardOptions<never>, "children">, Omit<WebWizard<never, []>, "children" | "style">>>(true)

// The enclosing screen owns the navigation and export slots.
const SignupScreen = Native.component({ name: "SignupScreen", message: SignUpEvents, events: SignUpEvents, props: SignUpProps, model: Schema.Null }).make({
	init: () => null, update: ($, event) => $.emit(event), view: (h) => SignUp(h, { props: h.props, onEmit: (e) => e }),
})
const SetupScreen = Native.component({ name: "SetupScreen", message: TwoFactorSetupEvents, events: TwoFactorSetupEvents, props: TwoFactorSetupProps, model: Schema.Null }).make({
	init: () => null, update: ($, event) => $.emit(event), view: (h) => TwoFactorSetup(h, { props: h.props, onEmit: (e) => e }),
})
const InviteScreen = Native.component({ name: "InviteScreen", message: AcceptInviteEvents, events: AcceptInviteEvents, props: AcceptInviteProps, model: Schema.Null }).make({
	init: () => null, update: ($, event) => $.emit(event), view: (h) => AcceptInvite(h, { props: h.props, onEmit: (e) => e }),
})

const brand = { name: "Tidewater" }
const signUp: typeof SignUpProps.Type = { brand, links: { signIn: "/sign-in" }, legal: { terms: "/terms", privacy: "/privacy" } }
const press = { x: 0, y: 0 }
const button = (name: string) => role("button", { name })
const field = Locator.testId

it("validates in field order, keeps a refused draft and retries with a redacted password", () => run(Effect.gen(function* () {
	const p = yield* Play.make(SignupScreen, signUp)
	const submit = () => p.fire(button("Create account"), "press", press)
	yield* submit()
	yield* p.expect(Locator.text("Enter your name.")).toExist()
	expect(p.root.emitted).toEqual([])
	yield* p.fire(field("sign-up-name"), "input", { value: " Ada " })
	yield* p.fire(field("sign-up-email"), "input", { value: "ada@example.org" })
	yield* p.fire(field("sign-up-password"), "input", { value: "fixture-password" })
	yield* p.fire(field("sign-up-terms"), "press", press)
	yield* submit()
	const first = p.root.emitted[0]
	expect(first).toMatchObject({ _tag: "RequestedSignUp", name: "Ada" })
	if (first?._tag !== "RequestedSignUp") throw new Error("Missing request")
	expect(Redacted.value(first.password)).toBe("fixture-password")
	p.root.setProps({ ...signUp, outcome: pending("sign-up") })
	yield* TestHost.settle
	expect(p.root.get(field("sign-up-email")).props?.editable).toBe(false)
	p.root.setProps({ ...signUp, outcome: refused("sign-up", "Address taken") })
	yield* TestHost.settle
	yield* p.expect(Locator.text("Address taken")).toExist()
	yield* p.fire(field("sign-up-email"), "input", { value: "new@example.org" })
	yield* submit()
	expect(p.root.emitted.at(-1)).toMatchObject({ name: "Ada", email: "new@example.org" })
})))

it("does not submit an expired reset link or a pending request", () => {
	const props = { brand, email: "ada@example.org", links: { signIn: "/", forgotPassword: "/forgot" }, link: "valid" } as const
	const s = Story.start(ResetPassword, props)
	s.send({ _tag: "UpdatedPassword", password: Redacted.make("fixture-password") })
	s.props({ ...props, outcome: pending("reset") }).send({ _tag: "SubmittedForm" })
	expect(s.current.emitted).toEqual([])
	s.props({ ...props, link: "expired" }).send({ _tag: "SubmittedForm" })
	expect(s.current.emitted).toEqual([])
})

it("verifies pasted digits and waits for a saved-code acknowledgement", () => run(Effect.gen(function* () {
	const props: typeof TwoFactorSetupProps.Type = { brand, qrCode: "https://example.org/code.png", secret: "EXAMPLE", links: { cancel: "/" } }
	const p = yield* Play.make(SetupScreen, props)
	yield* p.fire(field("setup-code"), "input", { value: "123 456" })
	expect(p.root.emitted).toEqual([{ _tag: "RequestedVerify", code: "123456" }])
	p.root.setProps({ ...props, recoveryCodes: ["fixture-code"] })
	yield* TestHost.settle
	yield* p.expect(field("setup-code")).toBeAbsent()
	yield* p.fire(button("Finish"), "press", press)
	expect(p.root.emitted).toHaveLength(1)
	yield* p.fire(field("two-factor-saved"), "press", press)
	yield* p.fire(button("Finish"), "press", press)
	expect(p.root.emitted.at(-1)).toEqual({ _tag: "RequestedFinish" })
})))

it("keeps navigation outside the invitation and offers a switch for a different account", () => run(Effect.gen(function* () {
	const person = { name: "Ada", id: "ada", email: "ada@example.org" }
	const props: typeof AcceptInviteProps.Type = { brand, workspace: { name: "Docs", members: 3 }, inviter: person, signedInAs: person, invitedEmail: "a@example.org", role: "Editor",
		status: "open", links: { workspace: "/docs", signIn: "/sign-in", signUp: "/sign-up" } } as const
	const p = yield* Play.make(InviteScreen, props)
	yield* p.fire(button("Switch account"), "press", press)
	expect(p.root.emitted).toEqual([{ _tag: "RequestedSwitchAccount" }])
	p.root.setProps({ ...props, outcome: accepted("accept") })
	yield* TestHost.settle
	yield* p.expect(Locator.text("You joined Docs")).toExist()
})))

it("preserves a custom slug and the last unfinished invite going back and forward", () => run(Effect.gen(function* () {
	const p = yield* Play.make(WorkspaceSetup, { brand, host: "app.example/", roles: [{ label: "Member", value: "member" }],
		useCases: [{ label: "Design", value: "design", description: "Design projects" }] })
	const next = () => p.fire(button("Continue"), "press", press)
	yield* p.expect(Locator.text("Name your workspace")).toHaveCount(1)
	yield* p.fire(field("workspace-name"), "input", { value: "My team" })
	yield* p.fire(field("workspace-slug"), "input", { value: "my-group" })
	yield* p.fire(field("workspace-name"), "input", { value: "Other name" })
	yield* next()
	yield* p.fire(role("radio", { name: /Design/u }), "press", press)
	yield* next()
	yield* p.fire(field("workspace-draft"), "input", { value: "a@example.org; b@example.org" })
	yield* p.fire(button("Back"), "press", press)
	yield* next()
	yield* p.expect(Locator.text("Invite your team")).toHaveCount(1)
	yield* p.expect(role("heading", { name: "Invite your team" })).toExist()
	yield* p.expect(role("button", { name: "Step 1 of 3: Name your workspace, completed" })).toExist()
	expect(p.root.model()?.draft).toBe("b@example.org")
	yield* p.fire(button("Create workspace"), "press", press)
	expect(p.root.emitted).toEqual([{ _tag: "RequestedCreate", name: "Other name", slug: "my-group", role: "member", useCase: "design", invites: ["a@example.org", "b@example.org"] }])
})))
