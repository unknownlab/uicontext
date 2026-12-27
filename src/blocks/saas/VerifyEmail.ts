import { Schema } from "effect"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Button } from "../../Button.ts"
import { sx } from "../../Sx.ts"
import { color, font, space } from "../../tokens.stylex.ts"
import { AuthFrame, AuthHeader, authStyles, FormAlert, TextButton } from "./AuthFrame.ts"
import { CodeField } from "./CodeField.ts"
import { clock, isPending, outcomeOf } from "./auth.ts"
import { VerifyEmailLogic, VerifyEmailMessage, verifyProblem } from "./VerifyEmail.core.ts"
import { checkIcon, mailIcon } from "./Icons.ts"

// Verify an email: the code from the email (or its link, which the app handles on its own route),
// typed here and checked as soon as six digits are in. "Send a new code" waits out a countdown that
// starts when the screen opens, since an email was just sent, and again after each resend.

export { VerifyEmailProps, VerifyEmailModel, VerifyEmailMessage, VerifyEmailEvents, VerifyEmailLogic } from "./VerifyEmail.core.ts"

const styles = stylex.create({
	field: { display: "grid", gap: space.sm },
	error: { margin: 0, color: color.danger, fontSize: font.sm, textAlign: "center" },
	resend: { margin: 0, textAlign: "center", fontSize: font.sm, color: color.muted, fontVariantNumeric: "tabular-nums" },
})

export const VerifyEmail = /* @__PURE__ */ Html.component(VerifyEmailLogic, { model: Schema.Struct({ focusRequest: Schema.Int }) }).make({
	init: () => ({ focusRequest: 0 }),
	update: {
		SubmittedForm: ($) => $.model.code.length < 6 && $.model.tried ? $.evolve({ focusRequest: (n) => n + 1 }) : $.model,
	},
	view: (h, model) => {
		const props = h.props
		const verify = outcomeOf(props.outcome, `verify:${model.attempt}`)
		const resend = outcomeOf(props.outcome, `resend:${model.attempt}`)
		if (verify?._tag === "Accepted") {
			return AuthFrame(h, {
				brand: props.brand,
				children: [AuthHeader(h, { icon: checkIcon, title: "Email verified", lede: ["Thanks. ", h.strong.attrs(sx(authStyles.strong)).children(props.email), " is confirmed."] })],
			})
		}
		const problem = verifyProblem(model, verify)
		return AuthFrame(h, {
			brand: props.brand,
			children: [
				AuthHeader(h, {
					icon: mailIcon,
					title: "Verify your email",
					lede: ["We sent a 6-digit code to ", h.strong.attrs(sx(authStyles.strong)).children(props.email), ". Enter it below, or open the link in the email."],
				}),
				resend?._tag === "Accepted" && FormAlert(h, { tone: "success", text: "Sent a new code. The old one no longer works." }),
				resend?._tag === "Refused" && FormAlert(h, { tone: "danger", text: resend.reason }),
				h.form
					.attrs({ novalidate: "", "aria-label": "Verify your email", ...sx(authStyles.form) })
					.on("submit", VerifyEmailMessage.SubmittedForm())
					.children(
						h.div.attrs(sx(styles.field)).children(
							CodeField(h, {
								props: { id: "verify-code", focusRequest: model.focusRequest, value: model.code, label: "Code from the email", invalid: problem !== undefined, ...(problem === undefined ? {} : { describedBy: "verify-code-error" }) },
								onEmit: { RequestedChange: ({ value }) => VerifyEmailMessage.ChangedCode({ code: value }), RequestedFill: ({ value }) => VerifyEmailMessage.FilledCode({ code: value }) },
							}),
							problem !== undefined && h.p.attrs({ id: "verify-code-error", role: "alert", ...sx(styles.error) }).children(problem),
						),
						Button(h, { tone: "primary", size: "lg", type: "submit", style: authStyles.full })
							.attr("aria-disabled", isPending(verify) ? "true" : undefined)
							.children(isPending(verify) ? "Checking…" : "Verify email"),
					),
				h.p.attrs(sx(styles.resend)).children(
					"Didn’t get it? ",
					isPending(resend)
						? "Sending…"
						: model.wait > 0
							? h.span.attrs({ "aria-live": "off" }).children(`Send a new code in ${clock(model.wait)}`)
							: TextButton(h).on("click", VerifyEmailMessage.ClickedResend()).children("Send a new code"),
				),
				h.p.attrs(sx(authStyles.foot)).children(
					"Wrong address? ",
					TextButton(h, true).on("click", VerifyEmailMessage.ClickedChangeEmail()).children("Change email"),
				),
			],
		})
	},
})
