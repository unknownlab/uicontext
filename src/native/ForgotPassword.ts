import * as Native from "@effect/ui-native/Native"
import { clock, emailProblem, isPending, outcomeOf } from "../blocks/saas/auth.ts"
import { ForgotPasswordLogic, ForgotPasswordMessage as Msg, type ForgotPasswordProps } from "../blocks/saas/ForgotPassword.core.ts"
import { AuthFrame, AuthNavigation } from "./AuthFrame.ts"
import { Button } from "./Button.ts"
import { InlineNotice } from "./InlineNotice.ts"
import { TextField } from "./TextField.ts"

export { ForgotPasswordEvents, ForgotPasswordProps, ForgotPasswordMessage, ForgotPasswordModel, RESEND_AFTER } from "../blocks/saas/ForgotPassword.core.ts"

export const ForgotPasswordLinks = <M>(h: Native.H<M>, { links }: ForgotPasswordProps, onOpen: (href: string) => M) =>
	AuthNavigation(h, [{ label: "Back to sign in", href: links.signIn }], onOpen)

export const ForgotPassword = Native.component(ForgotPasswordLogic).make({
	view: (h, model) => {
		const outcome = outcomeOf(h.props.outcome, `reset-link:${model.attempt}`)
		const busy = isPending(outcome)
		const refusal = outcome?._tag === "Refused" && InlineNotice(h, { tone: "danger", text: outcome.reason })
		if (outcome && (outcome._tag === "Accepted" || model.resending)) {
			return AuthFrame(h, h.props.brand, "Check your email", `If ${model.email.trim()} has an account, a link to reset its password is on its way. It works for one hour.`,
				refusal,
				outcome._tag === "Accepted" && model.resending && InlineNotice(h, { tone: "success", text: "Sent another link." }),
				Button(h, { label: model.wait > 0 ? `Send again in ${clock(model.wait)}` : "Send again", busy, busyLabel: "Sending…",
					disabled: model.wait > 0, onPress: Msg.ClickedSendAgain() }),
				Button(h, { label: "Use a different email", emphasis: "ghost", onPress: Msg.ClickedChangeEmail() }),
				h.slots.navigation,
			)
		}
		return AuthFrame(h, h.props.brand, "Reset your password", "Enter the email you sign in with. We’ll send you a link to choose a new password.",
			refusal,
			TextField(h, { label: "Email", testID: "forgot-email", keyboard: "email-address", autoCapitalize: "none", autoCorrect: false,
				value: model.email, disabled: busy, error: model.tried ? emailProblem(model.email) : undefined,
				onChange: (email) => Msg.UpdatedEmail({ email }), onSubmit: Msg.SubmittedForm() }),
			Button(h, { label: "Send reset link", tone: "primary", busy, busyLabel: "Sending…", onPress: Msg.SubmittedForm() }),
			h.slots.navigation,
		)
	},
})
