import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { Outcome } from "../../domain/Outcome.ts"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"
import { Brand } from "../Brand.ts"
import { codeDigits, isPending } from "./auth.ts"

export const groupKey = (key: string) => key.replaceAll(/\s/gu, "").replaceAll(/(.{4})(?=.)/gu, "$1 ")

export const TwoFactorSetupProps = /* @__PURE__ */ Schema.Struct({
	brand: Brand,
	/** the QR code's picture, as an image URL the server made */
	qrCode: Schema.String,
	/** the setup key in the QR code, to type into an app by hand */
	secret: Schema.String,
	/** the codes the app made once the first code checked out; their arrival moves to step 2 */
	recoveryCodes: Schema.optional(Schema.Array(Schema.String)),
	/** the app's answer: request `verify` or `finish` */
	outcome: Schema.optional(Schema.NullOr(Outcome)),
	links: Schema.Struct({ cancel: Schema.String }),
})
export type TwoFactorSetupProps = typeof TwoFactorSetupProps.Type

export const TwoFactorSetupModel = /* @__PURE__ */ Schema.Struct({ code: Schema.String, tried: Schema.Boolean, saved: Schema.Boolean, savedTried: Schema.Boolean })
export type TwoFactorSetupModel = typeof TwoFactorSetupModel.Type

export const TwoFactorSetupMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	ChangedCode: { code: Schema.String },
	FilledCode: { code: Schema.String },
	SubmittedCode: {},
	ClickedDownload: {},
	ToggledSaved: { checked: Schema.Boolean },
	ClickedFinish: {},
})

export const TwoFactorSetupEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** check the first code from the app; accepted, the app passes `recoveryCodes` */
	RequestedVerify: { code: Schema.String },
	/** the person saved their codes: turn two-step verification on */
	RequestedFinish: {},
})

const definition = /* @__PURE__ */ Component.define({
	name: "TwoFactorSetup",
	props: TwoFactorSetupProps,
	model: TwoFactorSetupModel,
	message: TwoFactorSetupMessage,
	events: TwoFactorSetupEvents,
	slots: ["actions"],
	reads: { locale: localeSource, theme: themeSource },
	restore: (model) => ({ ...model, code: "", tried: false }),
})

export const TwoFactorSetupLogic = /* @__PURE__ */ definition.logic({
	init: () => ({ code: "", tried: false, saved: false, savedTried: false }),
	update: {
		ChangedCode: ($, { code }) => $.evolve({ code: codeDigits(code), tried: false }),
		FilledCode: ($, { code }) => (isPending($.props.outcome) || !/^\d{6}$/u.test(code) || $.props.recoveryCodes?.length ? $.model : $.evolve({ code, tried: true }).emit(TwoFactorSetupEvents.RequestedVerify({ code }))),
		SubmittedCode: ($) => {
			if (isPending($.props.outcome) || $.props.recoveryCodes?.length) return $.model
			if ($.model.code.length < 6) return $.evolve({ tried: true })
			return $.evolve({ tried: true }).emit(TwoFactorSetupEvents.RequestedVerify({ code: $.model.code }))
		},
		ClickedDownload: ($) => $.model,
		ToggledSaved: ($, { checked }) => $.evolve({ saved: checked }),
		ClickedFinish: ($) => {
			if (isPending($.props.outcome) || !$.props.recoveryCodes?.length) return $.model
			if (!$.model.saved) return $.evolve({ savedTried: true })
			return $.emit(TwoFactorSetupEvents.RequestedFinish())
		},
	},
})
