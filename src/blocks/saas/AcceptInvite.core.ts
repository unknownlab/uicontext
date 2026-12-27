import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { Outcome } from "../../domain/Outcome.ts"
import { localeSource } from "../../locale/key.ts"
import { themeSource } from "../../theme/key.ts"
import { Brand } from "../Brand.ts"
import { isPending } from "./auth.ts"

const Person = /* @__PURE__ */ Schema.Struct({ name: Schema.String, email: Schema.String, id: Schema.String })

export const AcceptInviteProps = /* @__PURE__ */ Schema.Struct({
	brand: Brand,
	workspace: Schema.Struct({ name: Schema.String, letter: Schema.optional(Schema.String), members: Schema.Number }),
	inviter: Person,
	/** the role's name: "Editor" */
	role: Schema.String,
	/** the address the invitation went to */
	invitedEmail: Schema.String,
	/** who is signed in on this device, or null */
	signedInAs: Schema.NullOr(Person),
	status: Schema.Literals(["open", "expired"]),
	links: Schema.Struct({ signIn: Schema.String, signUp: Schema.String, workspace: Schema.String }),
	/** the app's answer: request `accept` or `decline` */
	outcome: Schema.optional(Schema.NullOr(Outcome)),
})
export type AcceptInviteProps = typeof AcceptInviteProps.Type

export const AcceptInviteMessage = /* @__PURE__ */ UiSchema.TaggedEnum({ ClickedAccept: {}, ClickedDecline: {}, ClickedSwitchAccount: {} })

export const AcceptInviteEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	RequestedAccept: {},
	RequestedDecline: {},
	/** sign out and sign back in as the invited address */
	RequestedSwitchAccount: {},
})

const definition = /* @__PURE__ */ Component.define({
	name: "AcceptInvite",
	props: AcceptInviteProps,
	model: Schema.Null,
	message: AcceptInviteMessage,
	events: AcceptInviteEvents,
	slots: ["navigation"],
	reads: { locale: localeSource, theme: themeSource },
})

export const AcceptInviteLogic = /* @__PURE__ */ definition.logic({
	init: () => null,
	update: {
		ClickedAccept: ($) => (isPending($.props.outcome) || $.props.status !== "open" || !$.props.signedInAs ? $.model : $.emit(AcceptInviteEvents.RequestedAccept())),
		ClickedDecline: ($) => (isPending($.props.outcome) || $.props.status !== "open" || !$.props.signedInAs ? $.model : $.emit(AcceptInviteEvents.RequestedDecline())),
		ClickedSwitchAccount: ($) => $.emit(AcceptInviteEvents.RequestedSwitchAccount()),
	},
})
