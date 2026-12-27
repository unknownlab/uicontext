import { Redacted, Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { Outcome } from "../../domain/Outcome.ts"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"
import { Brand } from "../Brand.ts"
import { isPending, MIN_PASSWORD } from "./auth.ts"

export const ResetPasswordProps = /* @__PURE__ */ Schema.Struct({
	brand: Brand,
	/** the account the link was sent for */
	email: Schema.String,
	/** the link is good, or expired or already used */
	link: Schema.Literals(["valid", "expired"]),
	links: Schema.Struct({ signIn: Schema.String, forgotPassword: Schema.String }),
	/** the app's answer to request `reset` */
	outcome: Schema.optional(Schema.NullOr(Outcome)),
})
export type ResetPasswordProps = typeof ResetPasswordProps.Type

export const ResetPasswordModel = /* @__PURE__ */ Schema.Struct({
	password: Schema.String,
	shown: Schema.Boolean,
	tried: Schema.Boolean,
	edited: Schema.Boolean,
})
export type ResetPasswordModel = typeof ResetPasswordModel.Type

export const ResetPasswordMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	UpdatedPassword: { password: Schema.Redacted(Schema.String) },
	ToggledShown: {},
	SubmittedForm: {},
})

export const ResetPasswordEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	RequestedReset: { password: Schema.Redacted(Schema.String) },
})

export const newPasswordProblem = (password: string) =>
	password === "" ? "Choose a new password." : Array.from(password).length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters.` : undefined

const definition = /* @__PURE__ */ Component.define({
	name: "ResetPassword",
	props: ResetPasswordProps,
	model: ResetPasswordModel,
	message: ResetPasswordMessage,
	events: ResetPasswordEvents,
	slots: ["navigation"],
	reads: { locale: localeSource, theme: themeSource },
	restore: (model) => ({ ...model, password: "", shown: false, tried: false }),
})

export const ResetPasswordLogic = /* @__PURE__ */ definition.logic({
	init: () => ({ password: "", shown: false, tried: false, edited: false }),
	update: {
		UpdatedPassword: ($, { password }) => $.evolve({ password: Redacted.value(password), edited: true }),
		ToggledShown: ($) => $.evolve({ shown: (s) => !s }),
		SubmittedForm: ($) => {
			if (isPending($.props.outcome) || $.props.link !== "valid") return $.model
			if (newPasswordProblem($.model.password) !== undefined) return $.evolve({ tried: true })
			return $.evolve({ tried: true, edited: false }).emit(ResetPasswordEvents.RequestedReset({ password: Redacted.make($.model.password) }))
		},
	},
})
