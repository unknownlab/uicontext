import { Schema } from "effect"
import { Command, Component, UiSchema } from "effect/ui"
import { Outcome } from "../../domain/Outcome.ts"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"
import { Brand } from "../Brand.ts"
import { codeDigits, isPending, outcomeOf, WaitOneSecond } from "./auth.ts"

export const VerifyEmailProps = /* @__PURE__ */ Schema.Struct({
	brand: Brand,
	email: Schema.String,
	/** seconds before a new code may be sent; 30 by default */
	resendAfter: Schema.optional(Schema.Finite),
	/** the app's answer to the `request` a `RequestedVerify` or `RequestedResend` carried */
	outcome: Schema.optional(Schema.NullOr(Outcome)),
})
export type VerifyEmailProps = typeof VerifyEmailProps.Type

export const VerifyEmailModel = /* @__PURE__ */ Schema.Struct({
	code: Schema.String,
	tried: Schema.Boolean,
	attempt: Schema.Finite,
	wait: Schema.Finite,
	/** the last request: checking a code or sending a new one */
	last: Schema.Literals(["verify", "resend", "none"]),
})
export type VerifyEmailModel = typeof VerifyEmailModel.Type

export const VerifyEmailMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	ChangedCode: { code: Schema.String },
	FilledCode: { code: Schema.String },
	SubmittedForm: {},
	ClickedResend: {},
	ClickedChangeEmail: {},
	Ticked: { left: Schema.Finite },
})

export const VerifyEmailEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	RequestedVerify: { request: Schema.String, code: Schema.String },
	RequestedResend: { request: Schema.String },
	/** the email is wrong: go back and change it */
	RequestedChangeEmail: {},
})

const tick = (left: number) => WaitOneSecond.make({ left }).pipe(Command.map((left) => VerifyEmailMessage.Ticked({ left })))

export const verifyProblem = (model: VerifyEmailModel, verify: Outcome | null) => {
	if (!model.tried || model.last !== "verify") return undefined
	return model.code.length < 6 ? "Enter all 6 digits." : verify?._tag === "Refused" ? verify.reason : undefined
}

const cooldown = (props: VerifyEmailProps) => Math.max(0, Math.ceil(props.resendAfter ?? 30))
const locked = (props: VerifyEmailProps, model: VerifyEmailModel) => {
	const current = outcomeOf(props.outcome, `${model.last}:${model.attempt}`)
	return isPending(current) || (model.last === "verify" && current?._tag === "Accepted")
}

const definition = /* @__PURE__ */ Component.define({
	name: "VerifyEmail",
	props: VerifyEmailProps,
	model: VerifyEmailModel,
	message: VerifyEmailMessage,
	events: VerifyEmailEvents,
	reads: { locale: localeSource, theme: themeSource },
	restore: (model) => ({ ...model, code: "", tried: false }),
})

export const VerifyEmailLogic = /* @__PURE__ */ definition.logic({
	init: ($) => {
		const wait = cooldown($.props)
		const start = $.set({ code: "", tried: false, attempt: 0, wait, last: "none" })
		return wait > 0 ? start.run(tick(wait)) : start
	},
	update: {
		ChangedCode: ($, { code }) => locked($.props, $.model) ? $.model : $.evolve({ code: codeDigits(code), tried: false }),
		FilledCode: ($, { code }) => {
			if (locked($.props, $.model) || !/^\d{6}$/u.test(code)) return $.model
			const attempt = $.model.attempt + 1
			return $.evolve({ code, tried: true, attempt, last: "verify" }).emit(VerifyEmailEvents.RequestedVerify({ request: `verify:${attempt}`, code }))
		},
		SubmittedForm: ($) => {
			if (locked($.props, $.model)) return $.model
			if ($.model.code.length < 6) return $.evolve({ tried: true, last: "verify" })
			const attempt = $.model.attempt + 1
			return $.evolve({ tried: true, attempt, last: "verify" }).emit(VerifyEmailEvents.RequestedVerify({ request: `verify:${attempt}`, code: $.model.code }))
		},
		ClickedResend: ($) => {
			if (locked($.props, $.model) || $.model.wait > 0) return $.model
			const attempt = $.model.attempt + 1
			const wait = cooldown($.props)
			const sent = $.evolve({ attempt, wait, last: "resend", code: "", tried: false })
				.emit(VerifyEmailEvents.RequestedResend({ request: `resend:${attempt}` }))
			return wait > 0 ? sent.run(tick(wait)) : sent
		},
		ClickedChangeEmail: ($) => $.emit(VerifyEmailEvents.RequestedChangeEmail()),
		Ticked: ($, { left }) => (left > 0 ? $.evolve({ wait: left }).run(tick(left)) : $.evolve({ wait: 0 })),
	},
})
