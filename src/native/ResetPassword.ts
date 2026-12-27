import * as Native from "@effect/ui-native/Native"
import { Redacted } from "effect"
import { ResetPasswordLogic, ResetPasswordMessage as Msg, newPasswordProblem, type ResetPasswordProps } from "../blocks/saas/ResetPassword.core.ts"
import { isPending, MIN_PASSWORD, outcomeOf, refusal } from "../blocks/saas/auth.ts"
import { AuthFrame, AuthNavigation } from "./AuthFrame.ts"
import { Button } from "./Button.ts"
import { fieldRef, focusField } from "./Form.ts"
import { InlineNotice } from "./InlineNotice.ts"
import { PasswordInput } from "./PasswordInput.ts"

export { ResetPasswordProps, ResetPasswordEvents, ResetPasswordMessage, ResetPasswordModel } from "../blocks/saas/ResetPassword.core.ts"
export const ResetPasswordLinks = <M>(h: Native.H<M>, { links, link }: ResetPasswordProps, onOpen: (href: string) => M) => AuthNavigation(h, [
	{ label: "Request another link", href: link === "expired" ? links.forgotPassword : undefined }, { label: "Sign in", href: links.signIn },
], onOpen)

export const ResetPassword = Native.component(ResetPasswordLogic).make({
	update: {
		SubmittedForm: ($) => $.props.link === "valid" && !isPending($.props.outcome) && newPasswordProblem($.model.password) !== undefined
			? $.run(focusField("reset", "password")) : $.model,
	},
	view: (h, model) => {
		const p = h.props
		const outcome = outcomeOf(p.outcome, "reset")
		if (p.link === "expired") return AuthFrame(h, p.brand, "This link has expired", "Request a new link to reset your password.", h.slots.navigation)
		if (outcome?._tag === "Accepted") return AuthFrame(h, p.brand, "Password changed", `Sign in as ${p.email} with your new password.`, h.slots.navigation)
		const busy = isPending(p.outcome)
		const reason = model.edited ? null : refusal(outcome)
		return AuthFrame(h, p.brand, "Choose a new password", p.email,
			reason !== null && InlineNotice(h, { tone: "danger", text: reason }),
			PasswordInput(h, { label: "New password", inputRef: fieldRef("reset", "password"), testID: "reset-password", disabled: busy,
				value: model.password, shown: model.shown, description: `Use at least ${MIN_PASSWORD} characters.`, error: model.tried ? newPasswordProblem(model.password) : undefined,
				onInput: (password) => Msg.UpdatedPassword({ password: Redacted.make(password) }), onToggleShown: Msg.ToggledShown(), onSubmit: Msg.SubmittedForm() }),
			Button(h, { label: "Reset password", tone: "primary", busy, disabled: busy, onPress: Msg.SubmittedForm() }), h.slots.navigation)
	},
})
