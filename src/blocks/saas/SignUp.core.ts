import { Redacted, Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { Outcome } from "../../domain/Outcome.ts"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"
import { Brand } from "../Brand.ts"
import { AuthProvider, emailProblem, isPending, LegalLinks, MIN_PASSWORD, requiredProblem, Testimonial } from "./auth.ts"

export const SignUpProps = /* @__PURE__ */ Schema.Struct({
	brand: Brand,
	providers: Schema.optional(Schema.Array(AuthProvider)),
	links: Schema.Struct({ signIn: Schema.String }),
	/** the terms and privacy policy the checkbox agrees to */
	legal: LegalLinks,
	testimonial: Schema.optional(Testimonial),
	/** the app's answer: request `sign-up` or `provider:<id>` */
	outcome: Schema.optional(Schema.NullOr(Outcome)),
})
export type SignUpProps = typeof SignUpProps.Type

export const SignUpModel = /* @__PURE__ */ Schema.Struct({
	name: Schema.String,
	email: Schema.String,
	password: Schema.String,
	shown: Schema.Boolean,
	terms: Schema.Boolean,
	tried: Schema.Boolean,
	edited: Schema.Boolean,
})
export type SignUpModel = typeof SignUpModel.Type

export const SignUpMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	UpdatedName: { name: Schema.String },
	UpdatedEmail: { email: Schema.String },
	UpdatedPassword: { password: Schema.Redacted(Schema.String) },
	ToggledShown: {},
	ToggledTerms: { checked: Schema.Boolean },
	ClickedProvider: { provider: Schema.String },
	SubmittedForm: {},
})

export const SignUpEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	RequestedSignUp: { name: Schema.String, email: Schema.String, password: Schema.Redacted(Schema.String) },
	RequestedProvider: { provider: Schema.String },
})

/** What's wrong with each field, in the order they're filled. */
export const signUpProblems = (model: Pick<SignUpModel, "name" | "email" | "password" | "terms">) => ({
	name: requiredProblem(model.name, "Enter your name."),
	email: emailProblem(model.email),
	password:
		model.password === "" ? "Choose a password."
			: Array.from(model.password).length < MIN_PASSWORD ? `Use at least ${MIN_PASSWORD} characters.`
				: undefined,
	terms: model.terms ? undefined : "Agree to the terms to make an account.",
})

const definition = /* @__PURE__ */ Component.define({
	name: "SignUp",
	props: SignUpProps,
	model: SignUpModel,
	message: SignUpMessage,
	events: SignUpEvents,
	slots: ["navigation"],
	reads: { locale: localeSource, theme: themeSource },
	restore: (model) => ({ ...model, password: "", shown: false, tried: false }),
})

export const SignUpLogic = /* @__PURE__ */ definition.logic({
	init: () => ({ name: "", email: "", password: "", shown: false, terms: false, tried: false, edited: false }),
	update: {
		UpdatedName: ($, { name }) => $.evolve({ name, edited: true }),
		UpdatedEmail: ($, { email }) => $.evolve({ email, edited: true }),
		UpdatedPassword: ($, { password }) => $.evolve({ password: Redacted.value(password), edited: true }),
		ToggledShown: ($) => $.evolve({ shown: (s) => !s }),
		ToggledTerms: ($, { checked }) => $.evolve({ terms: checked, edited: true }),
		ClickedProvider: ($, { provider }) => (isPending($.props.outcome) || !$.props.providers?.some((p) => p.id === provider) ? $.model : $.emit(SignUpEvents.RequestedProvider({ provider }))),
		SubmittedForm: ($) => {
			if (isPending($.props.outcome)) return $.model
			const found = signUpProblems($.model)
			if (Object.values(found).some((problem) => problem !== undefined)) return $.evolve({ tried: true })
			return $.evolve({ tried: true, edited: false }).emit(
				SignUpEvents.RequestedSignUp({ name: $.model.name.trim(), email: $.model.email.trim(), password: Redacted.make($.model.password) }),
			)
		},
	},
})
