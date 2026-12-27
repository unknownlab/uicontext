import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { Outcome } from "../../domain/Outcome.ts"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"
import { Brand } from "../Brand.ts"
import { codeDigits, isPending, outcomeOf } from "./auth.ts"

export const TwoFactorChallengeProps = /* @__PURE__ */ Schema.Struct({
	brand: Brand,
	/** the app's answer to the `request` a `RequestedVerify` carried */
	outcome: Schema.optional(Schema.NullOr(Outcome)),
	links: Schema.Struct({ signIn: Schema.String, help: Schema.optional(Schema.String) }),
})
export type TwoFactorChallengeProps = typeof TwoFactorChallengeProps.Type

export const TwoFactorChallengeModel = /* @__PURE__ */ Schema.Struct({
	code: Schema.String,
	recovery: Schema.String,
	mode: Schema.Literals(["app", "recovery"]),
	trust: Schema.Boolean,
	tried: Schema.Boolean,
	attempt: Schema.Finite,
})
export type TwoFactorChallengeModel = typeof TwoFactorChallengeModel.Type

export const TwoFactorChallengeMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	ChangedCode: { code: Schema.String },
	FilledCode: { code: Schema.String },
	UpdatedRecovery: { recovery: Schema.String },
	ToggledTrust: { checked: Schema.Boolean },
	ClickedUseRecovery: {},
	ClickedUseApp: {},
	SubmittedForm: {},
})

export const TwoFactorChallengeEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** check a code from the app (`kind: app`) or a recovery code; `trust` skips this on this device for 30 days */
	RequestedVerify: { request: Schema.String, kind: Schema.Literals(["app", "recovery"]), code: Schema.String, trust: Schema.Boolean },
})

export const challengeProblem = (model: TwoFactorChallengeModel, outcome: Outcome | null) => {
	if (!model.tried) return undefined
	if (model.mode === "app" && model.code.length < 6) return "Enter all 6 digits."
	if (model.mode === "recovery" && !model.recovery.trim()) return "Enter a recovery code."
	return outcome?._tag === "Refused" ? outcome.reason : undefined
}

const pending = (props: TwoFactorChallengeProps, model: TwoFactorChallengeModel) =>
	isPending(outcomeOf(props.outcome, `verify:${model.attempt}`))

const definition = /* @__PURE__ */ Component.define({
	name: "TwoFactorChallenge",
	props: TwoFactorChallengeProps,
	model: TwoFactorChallengeModel,
	message: TwoFactorChallengeMessage,
	events: TwoFactorChallengeEvents,
	slots: ["navigation"],
	reads: { locale: localeSource, theme: themeSource },
	restore: (model) => ({ ...model, code: "", recovery: "", tried: false }),
})

export const TwoFactorChallengeLogic = /* @__PURE__ */ definition.logic({
	init: () => ({ code: "", recovery: "", mode: "app", trust: false, tried: false, attempt: 0 }),
	update: {
		ChangedCode: ($, { code }) => $.model.mode !== "app" || pending($.props, $.model) ? $.model : $.evolve({ code: codeDigits(code), tried: false }),
		FilledCode: ($, { code }) => {
			if ($.model.mode !== "app" || pending($.props, $.model) || !/^\d{6}$/u.test(code)) return $.model
			const attempt = $.model.attempt + 1
			return $.evolve({ code, tried: true, attempt }).emit(TwoFactorChallengeEvents.RequestedVerify({ request: `verify:${attempt}`, kind: "app", code, trust: $.model.trust }))
		},
		UpdatedRecovery: ($, { recovery }) => $.model.mode !== "recovery" || pending($.props, $.model) ? $.model : $.evolve({ recovery, tried: false }),
		ToggledTrust: ($, { checked }) => $.evolve({ trust: checked }),
		ClickedUseRecovery: ($) => $.evolve({ mode: "recovery", code: "", tried: false }),
		ClickedUseApp: ($) => $.evolve({ mode: "app", recovery: "", tried: false }),
		SubmittedForm: ($) => {
			if (pending($.props, $.model)) return $.model
			const app = $.model.mode === "app"
			const code = app ? codeDigits($.model.code) : $.model.recovery.trim()
			if (app ? code.length < 6 : code === "") {
				return $.evolve({ tried: true })
			}
			const attempt = $.model.attempt + 1
			return $.evolve({ tried: true, attempt }).emit(TwoFactorChallengeEvents.RequestedVerify({ request: `verify:${attempt}`, kind: $.model.mode, code, trust: $.model.trust }))
		},
	},
})
