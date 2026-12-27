import * as Native from "@effect/ui-native/Native"
import { Redacted } from "effect"
import { clock, isPending, outcomeOf } from "../blocks/saas/auth.ts"
import { VerifyEmailLogic, VerifyEmailMessage as Msg, verifyProblem } from "../blocks/saas/VerifyEmail.core.ts"
import { AuthFrame } from "./AuthFrame.ts"
import { Button } from "./Button.ts"
import { InlineNotice } from "./InlineNotice.ts"
import { OneTimeCode } from "./OneTimeCode.ts"

export { VerifyEmailEvents, VerifyEmailProps, VerifyEmailMessage, VerifyEmailModel } from "../blocks/saas/VerifyEmail.core.ts"

/** Key by account/email so that switching accounts starts a new countdown and a blank field. */
export const VerifyEmail = Native.component(VerifyEmailLogic).make({
	view: (h, model) => {
		const { brand, email, outcome } = h.props
		const verify = outcomeOf(outcome, `verify:${model.attempt}`)
		const resend = outcomeOf(outcome, `resend:${model.attempt}`)
		if (verify?._tag === "Accepted") return AuthFrame(h, brand, "Email verified", `Thanks. ${email} is confirmed.`)
		const busy = isPending(verify) || isPending(resend)
		return AuthFrame(h, brand, "Verify your email", `We sent a 6-digit code to ${email}. Enter it below, or open the link in the email.`,
			resend?._tag === "Accepted" && InlineNotice(h, { tone: "success", text: "Sent a new code. The old one no longer works." }),
			resend?._tag === "Refused" && InlineNotice(h, { tone: "danger", text: resend.reason }),
			OneTimeCode(h, {
				label: "Code from the email", testID: "verify-code", value: Redacted.make(model.code), readOnly: busy,
				error: verifyProblem(model, verify),
				onChange: (value) => Msg.ChangedCode({ code: Redacted.value(value) }),
				onComplete: (value) => Msg.FilledCode({ code: Redacted.value(value) }),
			}),
			Button(h, { label: "Verify email", tone: "primary", busy: isPending(verify), busyLabel: "Checking…", disabled: busy, onPress: Msg.SubmittedForm() }),
			Button(h, {
				label: model.wait > 0 ? `Send a new code in ${clock(model.wait)}` : "Send a new code",
				busy: isPending(resend), busyLabel: "Sending…", disabled: busy || model.wait > 0, onPress: Msg.ClickedResend(),
			}),
			Button(h, { label: "Change email", emphasis: "ghost", onPress: Msg.ClickedChangeEmail() }),
		)
	},
})
