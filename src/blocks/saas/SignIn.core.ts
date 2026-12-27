import { Redacted, Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { Outcome } from "../../domain/Outcome.ts"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"
import { Brand } from "../Brand.ts"
import { AuthProvider, emailProblem, isPending, LegalLinks, outcomeOf, requiredProblem, Testimonial } from "./auth.ts"

export const SignInProps = /* @__PURE__ */ Schema.Struct({
	brand: Brand,
	/** sign-in methods above the form: a passkey, single sign-on */
	providers: Schema.optional(Schema.Array(AuthProvider)),
	/** offer a one-time sign-in link by email */
	magicLink: Schema.optional(Schema.Boolean),
	links: Schema.Struct({ forgotPassword: Schema.String, signUp: Schema.optional(Schema.String) }),
	legal: Schema.optional(LegalLinks),
	/** splits the screen, with a customer's words beside the form */
	testimonial: Schema.optional(Testimonial),
	/**
	 * the app's answer: request `sign-in`, `provider:<id>`, or the `request` a `RequestedLink`
	 * carried. A refusal shows its reason; an accepted link shows "Check your email".
	 */
	outcome: Schema.optional(Schema.NullOr(Outcome)),
})
export type SignInProps = typeof SignInProps.Type

export const SignInModel = /* @__PURE__ */ Schema.Struct({
	email: Schema.String,
	password: Schema.String,
	shown: Schema.Boolean,
	remember: Schema.Boolean,
	mode: Schema.Literals(["password", "link"]),
	/** a submit was tried, so fields show what's wrong */
	tried: Schema.Boolean,
	/** the person edited a field since the last refusal, so it no longer applies */
	edited: Schema.Boolean,
	/** counts link requests: each carries `link:<n>`, so an answer to an older one is ignored */
	attempt: Schema.Finite,
	/** the last link request was "send it again", from the Check your email card */
	resending: Schema.Boolean,
})
export type SignInModel = typeof SignInModel.Type

export const SignInMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	UpdatedEmail: { email: Schema.String },
	UpdatedPassword: { password: Schema.Redacted(Schema.String) },
	ToggledShown: {},
	ToggledRemember: { checked: Schema.Boolean },
	ClickedUseLink: {},
	ClickedUsePassword: {},
	ClickedProvider: { provider: Schema.String },
	SubmittedForm: {},
	ClickedSendAgain: {},
	ClickedChangeEmail: {},
})

export const SignInEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	RequestedSignIn: { email: Schema.String, password: Schema.Redacted(Schema.String), remember: Schema.Boolean },
	/** email a one-time sign-in link; answered the same whether or not the email has an account */
	RequestedLink: { request: Schema.String, email: Schema.String },
	RequestedProvider: { provider: Schema.String },
})

export const problems = (model: SignInModel) => ({
	email: emailProblem(model.email),
	password: model.mode === "password" ? requiredProblem(model.password, "Enter your password.") : undefined,
})

const definition = /* @__PURE__ */ Component.define({
	name: "SignIn",
	props: SignInProps,
	model: SignInModel,
	message: SignInMessage,
	events: SignInEvents,
	slots: ["navigation"],
	reads: { locale: localeSource, theme: themeSource },
	// a password never reaches history
	restore: (model) => ({ ...model, password: "", shown: false, tried: false }),
})

export const SignInLogic = /* @__PURE__ */ definition.logic({
	init: () => ({ email: "", password: "", shown: false, remember: true, mode: "password", tried: false, edited: false, attempt: 0, resending: false }),
	update: {
		UpdatedEmail: ($, { email }) => isPending($.props.outcome) ? $.model : $.evolve({ email, edited: true }),
		UpdatedPassword: ($, { password }) => $.evolve({ password: Redacted.value(password), edited: true }),
		ToggledShown: ($) => $.evolve({ shown: (s) => !s }),
		ToggledRemember: ($, { checked }) => $.evolve({ remember: checked }),
		ClickedUseLink: ($) => !$.props.magicLink || isPending($.props.outcome) ? $.model
			: $.evolve({ mode: "link", password: "", shown: false, tried: false, edited: true }),
		ClickedUsePassword: ($) => isPending($.props.outcome) ? $.model : $.evolve({ mode: "password", tried: false, edited: true }),
		ClickedProvider: ($, { provider }) =>
			isPending($.props.outcome) || !$.props.providers?.some(({ id }) => id === provider) ? $.model
				: $.evolve({ edited: false }).emit(SignInEvents.RequestedProvider({ provider })),
		SubmittedForm: ($) => {
			if (isPending($.props.outcome)) return $.model
			const found = problems($.model)
			if (found.email !== undefined || found.password !== undefined) return $.evolve({ tried: true })
			if ($.model.mode === "link" && !$.props.magicLink) return $.model
			const email = $.model.email.trim()
			const attempt = $.model.attempt + 1
			return $.model.mode === "link"
				? $.evolve({ tried: true, edited: false, attempt, resending: false }).emit(SignInEvents.RequestedLink({ request: `link:${attempt}`, email }))
				: $.evolve({ tried: true, edited: false }).emit(SignInEvents.RequestedSignIn({ email, password: Redacted.make($.model.password), remember: $.model.remember }))
		},
		ClickedSendAgain: ($) => {
			const link = outcomeOf($.props.outcome, `link:${$.model.attempt}`)
			if (!$.props.magicLink || !link || isPending(link) || (link._tag !== "Accepted" && !$.model.resending)) return $.model
			const attempt = $.model.attempt + 1
			return $.evolve({ attempt, resending: true }).emit(SignInEvents.RequestedLink({ request: `link:${attempt}`, email: $.model.email.trim() }))
		},
		// back to the form: a new attempt number leaves the app's answer about the old email behind
		ClickedChangeEmail: ($) =>
			$.evolve({ mode: "link", tried: false, edited: true, email: "", password: "", shown: false, attempt: (n) => n + 1, resending: false }),
	},
})
