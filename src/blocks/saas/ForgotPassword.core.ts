import { Schema } from "effect"
import { Command, Component, UiSchema } from "effect/ui"
import { Outcome } from "../../domain/Outcome.ts"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"
import { Brand } from "../Brand.ts"
import { emailProblem, isPending, outcomeOf, WaitOneSecond } from "./auth.ts"

/** Seconds before a reset link can be sent again. */
export const RESEND_AFTER = 60

export const ForgotPasswordProps = /* @__PURE__ */ Schema.Struct({
	brand: Brand,
	links: Schema.Struct({ signIn: Schema.String }),
	/** the app's answer to the `request` a `RequestedResetLink` carried */
	outcome: Schema.optional(Schema.NullOr(Outcome)),
})
export type ForgotPasswordProps = typeof ForgotPasswordProps.Type

export const ForgotPasswordModel = /* @__PURE__ */ Schema.Struct({
	email: Schema.String,
	tried: Schema.Boolean,
	attempt: Schema.Finite,
	/** the last request came from "Send again" */
	resending: Schema.Boolean,
	/** seconds before "Send again" works */
	wait: Schema.Finite,
})
export type ForgotPasswordModel = typeof ForgotPasswordModel.Type

export const ForgotPasswordMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	UpdatedEmail: { email: Schema.String },
	SubmittedForm: {},
	ClickedSendAgain: {},
	ClickedChangeEmail: {},
	Ticked: { left: Schema.Finite },
})

export const ForgotPasswordEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** email a link to reset the password; answered the same whether or not the email has an account */
	RequestedResetLink: { request: Schema.String, email: Schema.String },
})

const tick = (left: number) => WaitOneSecond.make({ left }).pipe(Command.map((left) => ForgotPasswordMessage.Ticked({ left })))

const definition = /* @__PURE__ */ Component.define({
	name: "ForgotPassword",
	props: ForgotPasswordProps,
	model: ForgotPasswordModel,
	message: ForgotPasswordMessage,
	events: ForgotPasswordEvents,
	slots: ["navigation"],
	reads: { locale: localeSource, theme: themeSource },
	restore: (model) => ({ ...model, tried: false, wait: 0 }),
})

export const ForgotPasswordLogic = /* @__PURE__ */ definition.logic({
	init: () => ({ email: "", tried: false, attempt: 0, resending: false, wait: 0 }),
	update: {
		UpdatedEmail: ($, { email }) => isPending($.props.outcome, `reset-link:${$.model.attempt}`) ? $.model : $.evolve({ email }),
		SubmittedForm: ($) => {
			const outcome = outcomeOf($.props.outcome, `reset-link:${$.model.attempt}`)
			if (isPending(outcome) || outcome?._tag === "Accepted" || $.model.resending) return $.model
			if (emailProblem($.model.email) !== undefined) return $.evolve({ tried: true })
			const attempt = $.model.attempt + 1
			return $.evolve({ tried: true, attempt, resending: false, wait: RESEND_AFTER })
				.emit(ForgotPasswordEvents.RequestedResetLink({ request: `reset-link:${attempt}`, email: $.model.email.trim() }))
				.run(tick(RESEND_AFTER))
		},
		ClickedSendAgain: ($) => {
			const outcome = outcomeOf($.props.outcome, `reset-link:${$.model.attempt}`)
			if (!outcome || isPending(outcome) || $.model.wait > 0 || (outcome._tag !== "Accepted" && !$.model.resending)) return $.model
			const attempt = $.model.attempt + 1
			return $.evolve({ attempt, resending: true, wait: RESEND_AFTER })
				.emit(ForgotPasswordEvents.RequestedResetLink({ request: `reset-link:${attempt}`, email: $.model.email.trim() }))
				.run(tick(RESEND_AFTER))
		},
		ClickedChangeEmail: ($) => $.evolve({ email: "", tried: false, attempt: (n) => n + 1, resending: false, wait: 0 }),
		// A tick already in the queue must not re-arm a timer after changing the address.
		Ticked: ($, { left }) => left !== $.model.wait - 1 ? $.model : left > 0 ? $.evolve({ wait: left }).run(tick(left)) : $.evolve({ wait: 0 }),
	},
})
