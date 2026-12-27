import * as Native from "@effect/ui-native/Native"
import { TestDevice } from "@effect/ui-native/testing"
import { Effect, Layer, Redacted, Schema } from "effect"
import { Locator, Play, Scene, Story, TestHost } from "effect/ui/testing"
import { describe, expect, it } from "vitest"
import { accepted, pending, refused } from "../../src/domain/Outcome.ts"
import { SignIn, SignInEvents, SignInLinks, SignInMessage } from "../../src/native/SignIn.ts"
import { ForgotPassword, ForgotPasswordEvents, ForgotPasswordMessage as Reset } from "../../src/native/ForgotPassword.ts"
import { TwoFactorChallenge, TwoFactorChallengeEvents as Challenge, TwoFactorChallengeMessage as Second } from "../../src/native/TwoFactorChallenge.ts"
import { VerifyEmail, VerifyEmailEvents, VerifyEmailMessage as Verify } from "../../src/native/VerifyEmail.ts"
import { role } from "./native.ts"

const press = { x: 0, y: 0 }
const button = (name: string) => role("button", { name })
const brand = { name: "Northwind" }
const auth = { brand, links: { forgotPassword: "/forgot", signUp: "/join" }, magicLink: true, providers: [{ id: "key", label: "Use a passkey", icon: "passkey" }] } as const
const challenge = { brand, links: { signIn: "/login" } }
const verify = { brand, email: "ada@example.org", resendAfter: 0 }

// Blocks with a navigation outlet are placed by their parent, not mounted as roots.
const ChallengeScreen = Native.component({ name: "ChallengeScreen", message: Challenge, events: Challenge, model: Schema.Null }).make({
	init: () => null, update: { RequestedVerify: ($, event) => $.emit(event) },
	view: (h) => TwoFactorChallenge(h, { props: challenge, onEmit: (event) => event }),
})

const Routes = Native.component({ name: "AuthRoutes", message: Schema.String, model: Schema.String }).make({
	init: () => "/login", update: (_, href) => href,
	view: (h) => SignIn(h, { props: auth, slots: { navigation: SignInLinks(h, auth, (href) => href) } }),
})

for (const os of ["ios", "android"] as const) {
	it(`${os}: a formatted paste verifies exactly once, with the current trust preference`, () => Effect.gen(function*() {
		const p = yield* Play.make(ChallengeScreen, {})
		const input = Locator.testId("two-factor-code")
		expect(p.root.get(input).props?.maxLength).toBeUndefined()
		yield* p.fire(role("checkbox", { name: /Don’t ask again/u }), "press", press)
		yield* p.fire(input, "input", { value: "123 456" })
		yield* p.fire(input, "input", { value: "1234567" })
		expect(p.root.emitted).toEqual([Challenge.RequestedVerify({ request: "verify:1", code: "123456", trust: true, kind: "app" })])
		yield* p.fire(button("Use a recovery code instead"), "press", press)
		expect(p.root.all(input)).toHaveLength(0)
		const recovery = Locator.testId("two-factor-recovery")
		expect(p.root.get(recovery).props).toMatchObject({ secureTextEntry: true, autoCorrect: false })
		yield* p.fire(button("Verify"), "press", press)
		yield* p.expect(Locator.text("Enter a recovery code.")).toExist()
		yield* p.fire(recovery, "input", { value: "  cc22-44ab  " })
		yield* p.fire(button("Verify"), "press", press)
		expect(p.root.emitted.at(-1)).toEqual(Challenge.RequestedVerify({ request: "verify:2", code: "cc22-44ab", trust: true, kind: "recovery" }))
	}).pipe(Effect.scoped, Effect.provide(Layer.mergeAll(TestHost.layer(), TestDevice.layer(os))), Effect.runPromise))

	it(`${os}: the app handles relative links without opening an external browser`, () => Effect.gen(function*() {
		const p = yield* Play.make(Routes, {})
		yield* p.fire(button("Forgot password?"), "press", press)
		expect(p.root.model()).toBe("/forgot")
		yield* p.fire(button("Create an account"), "press", press)
		expect(p.root.model()).toBe("/join")
	}).pipe(Effect.scoped, Effect.provide(Layer.mergeAll(TestHost.layer(), TestDevice.layer(os))), Effect.runPromise))
}

describe("auth blocks", () => {
	it("validates fields, redacts the password event and clears a refusal on edit", () => {
		const s = Scene.start(SignIn, auth)
		s.fire(button("Sign in"), "press", press).expect(Locator.text("Enter your email.")).toExist()
		const password = Locator.testId("sign-in-password")
		expect(s.get(password).props).toMatchObject({ secureTextEntry: true, accessibilityHint: "Enter your password." })
		s.fire(Locator.testId("sign-in-email"), "input", { value: ` ${verify.email} ` })
		s.fire(password, "input", { value: "fixture-password" })
		s.fire(role("checkbox", { name: /Stay signed in/u }), "press", press)
		s.fire(button("Sign in"), "press", press)
		const event = s.current.emitted[0]
		if (event?._tag !== "RequestedSignIn") throw Error("No sign-in request")
		expect(event.email).toBe(verify.email)
		expect(event.remember).toBe(false)
		expect(Redacted.value(event.password)).toBe("fixture-password")
		expect(JSON.stringify(event)).not.toContain("fixture-password")
		s.emitted(event)
		s.props({ ...auth, outcome: refused("sign-in", "Not accepted") }).expect(Locator.text("Not accepted")).toExist()
		s.fire(password, "input", { value: "corrected" })
		expect(s.all(Locator.text("Not accepted"))).toHaveLength(0)
	})
	it("routes only a current provider, sends and resends by attempt, and forgets the previous identity", () => {
		const s = Scene.start(SignIn, auth)
		s.fire(button("Use a passkey"), "press", press).emitted(SignInEvents.RequestedProvider({ provider: "key" }))
		s.fire(Locator.testId("sign-in-password"), "input", { value: "sample" })
		s.fire(button("Email me a sign-in link instead"), "press", press)
		s.fire(button("Use a password instead"), "press", press)
		expect(s.get(Locator.testId("sign-in-password")).props?.value).toBe("")
		s.fire(button("Email me a sign-in link instead"), "press", press)
		s.fire(Locator.testId("sign-in-email"), "input", { value: verify.email })
		s.fire(button("Email me a sign-in link"), "press", press).emitted(SignInEvents.RequestedLink({ request: "link:1", email: verify.email }))
		s.props({ ...auth, outcome: accepted("link:1") }).fire(button("Send the link again"), "press", press)
			.emitted(SignInEvents.RequestedLink({ request: "link:2", email: verify.email }))
		s.props({ ...auth, outcome: accepted("link:2") }).fire(button("Use a different email"), "press", press)
		expect(s.get(Locator.testId("sign-in-email")).props?.value).toBe("")
		const removed = Story.start(SignIn, { ...auth, providers: [] })
		removed.send(SignInMessage.ClickedProvider({ provider: "key" }))
		expect(removed.current.emitted).toEqual([])
	})
	it("rejects an old app-code event after switching to recovery", () => {
		const s = Story.start(TwoFactorChallenge, challenge)
		s.send(Second.ClickedUseRecovery()).send(Second.FilledCode({ code: "123456" }))
		expect(s.current.emitted).toEqual([])
	})
	it("resends only after cooldown and ignores obsolete outcomes and pending edits", () => {
		const props = { ...verify, resendAfter: 1 }
		const s = Story.start(VerifyEmail, props)
		s.send(Verify.ClickedResend())
		expect(s.current.emitted).toEqual([])
		s.send(Verify.FilledCode({ code: "123456" })).emitted(VerifyEmailEvents.RequestedVerify({ request: "verify:1", code: "123456" }))
		s.props({ ...props, outcome: pending("verify:1") }).send(Verify.ChangedCode({ code: "123" }))
		expect(s.current.model.code).toBe("123456")
		s.send(Verify.Ticked({ left: 0 })).send(Verify.ClickedResend())
		expect(s.current.emitted).toEqual([])
		s.props({ ...props, outcome: refused("verify:1", "Expired") }).send(Verify.ClickedResend())
			.emitted(VerifyEmailEvents.RequestedResend({ request: "resend:2" }))
		expect(s.current.model.code).toBe("")
		s.props({ ...props, outcome: accepted("verify:1") }).send(Verify.FilledCode({ code: "654321" }))
			.emitted(VerifyEmailEvents.RequestedVerify({ request: "verify:3", code: "654321" }))
		s.props({ ...props, outcome: accepted("verify:3") }).send(Verify.SubmittedForm())
		expect(s.current.emitted).toEqual([])
	})
	it("reset link: guards resend, resets the timer on changing address and ignores its last queued tick", () => {
		const s = Story.start(ForgotPassword, challenge)
		s.send(Reset.ClickedSendAgain())
		expect(s.current.emitted).toEqual([])
		s.send(Reset.UpdatedEmail({ email: ` ${verify.email} ` })).send(Reset.SubmittedForm())
			.emitted(ForgotPasswordEvents.RequestedResetLink({ request: "reset-link:1", email: verify.email }))
		s.props({ ...challenge, outcome: accepted("reset-link:1") }).send(Reset.ClickedSendAgain())
		expect(s.current.emitted).toEqual([])
		s.send(Reset.ClickedChangeEmail()).send(Reset.Ticked({ left: 59 }))
		expect(s.current.model).toMatchObject({ wait: 0, email: "", tried: false })
	})
})
