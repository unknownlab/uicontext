import { Effect, Schema } from "effect"
import { Command } from "effect/ui"
import type { Outcome } from "../../domain/Outcome.ts"

// Contracts shared by the authentication screens. Keep DOM focus, provider icons and links in the views.
export const MIN_PASSWORD = 8

export const AuthProvider = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	/** the button's words: "Continue with a passkey" */
	label: Schema.String,
	icon: Schema.Literals(["passkey", "building", "key", "globe"]),
})
export type AuthProvider = typeof AuthProvider.Type

export const Testimonial = /* @__PURE__ */ Schema.Struct({ quote: Schema.String, name: Schema.String, role: Schema.String })
export type Testimonial = typeof Testimonial.Type
export const LegalLinks = /* @__PURE__ */ Schema.Struct({ terms: Schema.String, privacy: Schema.String })
export type LegalLinks = typeof LegalLinks.Type

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u
export const isEmail = (value: string) => EMAIL.test(value.trim())
export const emailProblem = (value: string): string | undefined =>
	value.trim() === "" ? "Enter your email." : isEmail(value) ? undefined : "Enter an email like name@company.com."
export const requiredProblem = (value: string, sentence: string): string | undefined =>
	value.trim() === "" ? sentence : undefined

export const codeDigits = (text: string, length = 6) => text.replaceAll(/\D/gu, "").slice(0, length)

/** A delayed reply only belongs to the attempt that issued the request. */
export const outcomeOf = (outcome: Outcome | null | undefined, request: string) =>
	outcome?.request === request ? outcome : null
export const isPending = (outcome: Outcome | null | undefined, request?: string) =>
	outcome?._tag === "Pending" && (request === undefined || outcome.request === request)
export const refusal = (outcome: Outcome | null | undefined, request?: string) =>
	outcome?._tag === "Refused" && (request === undefined || outcome.request === request) ? outcome.reason : null

/** Waits one second: the beat of a resend countdown. Map it to the screen's `Ticked`. */
export const WaitOneSecond = /* @__PURE__ */ Command.make("saas/WaitOneSecond", { args: { left: Schema.Finite }, mode: "switch" }, ({ left }) =>
	Effect.sleep("1 second").pipe(Effect.as(left - 1)),
)
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.max(0, seconds) % 60).padStart(2, "0")}`
