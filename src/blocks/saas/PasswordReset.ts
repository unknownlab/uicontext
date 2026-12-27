import { Component } from "effect/ui"
import { Html, HtmlCommand } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Redacted } from "effect"
import { Button, buttonStyle } from "../../Button.ts"
import { FormField, Input } from "../../FormControls.ts"
import { sx, liveRegion } from "../../Sx.ts"
import { color, font, space, weight } from "../../tokens.stylex.ts"
import { AuthFrame, AuthHeader, authStyles, FormAlert, TextButton, TextLink } from "./AuthFrame.ts"
import { clock, emailProblem, errorOf, isPending, outcomeOf, refusal } from "./form.ts"
import { ForgotPasswordLogic, ForgotPasswordMessage } from "./ForgotPassword.core.ts"
import { PathIcon, alertIcon, arrowLeftIcon, checkIcon, keyIcon, lockIcon, mailIcon } from "./Icons.ts"
import { PasswordInput, StrengthMeter } from "./Password.ts"
import { ResetPasswordLogic, ResetPasswordMessage, newPasswordProblem } from "./ResetPassword.core.ts"

export { ResetPasswordProps, ResetPasswordModel, ResetPasswordMessage, ResetPasswordEvents } from "./ResetPassword.core.ts"

// Forgot and reset password, the two ends of one email:
//
// - `ForgotPassword` asks for an email and requests a reset link. The answer is the same whether or
//   not the email has an account, so the screen never tells a stranger who signs up here. "Send
//   again" waits out a countdown, so a double click can't fill an inbox.
// - `ResetPassword` is where the link lands: a new password with a strength meter, typed once and
//   shown on request rather than typed twice. An expired or used link says so and offers a new one.

const styles = stylex.create({
	actions: { display: "flex", flexDirection: "column", gap: space.md, alignItems: "center" },
	field: { display: "grid", gap: space.sm },
	label: { fontWeight: weight.medium, fontSize: font.sm, color: color.fg },
	error: { margin: 0, color: color.danger, fontSize: font.sm },
	wait: { fontVariantNumeric: "tabular-nums" },
	back: { display: "inline-flex", alignItems: "center", gap: space.xs },
})

/** "Back to sign in", under the card. */
const BackToSignIn = <M>(h: Html.H<M>, href: string) =>
	h.p.attrs(sx(authStyles.foot)).children(TextLink(h, href, true, true, styles.back).children(PathIcon(h, arrowLeftIcon, 14), "Back to sign in"))

// ---------------------------------------------------------------------------
// ForgotPassword
// ---------------------------------------------------------------------------

export { RESEND_AFTER, ForgotPasswordProps, ForgotPasswordModel, ForgotPasswordMessage, ForgotPasswordEvents, ForgotPasswordLogic } from "./ForgotPassword.core.ts"

const ForgotEmail = /* @__PURE__ */ Html.ref("ForgotPassword.email", "input")
const silent = () => Component.noop

export const ForgotPassword = /* @__PURE__ */ Html.component(ForgotPasswordLogic).make({
	update: {
		SubmittedForm: ($) => $.model.tried && emailProblem($.model.email) !== undefined ? $.run(HtmlCommand.focus(ForgotEmail, silent)) : $.model,
		ClickedChangeEmail: ($) => $.run(HtmlCommand.focus(ForgotEmail, silent)),
	},
	view: (h, model) => {
		const props = h.props
		const outcome = outcomeOf(props.outcome, `reset-link:${model.attempt}`)
		const sent = outcome !== null && (outcome._tag === "Accepted" || model.resending)
		if (sent) {
			return AuthFrame(h, {
				brand: props.brand,
				footer: BackToSignIn(h, props.links.signIn),
				children: [
					AuthHeader(h, {
						icon: mailIcon,
						title: "Check your email",
						lede: ["If ", h.strong.attrs(sx(authStyles.strong)).children(model.email.trim()), " has an account, a link to reset its password is on its way. It works for one hour."],
					}),
					outcome._tag === "Refused" && FormAlert(h, { tone: "danger", text: outcome.reason }),
					outcome._tag === "Accepted" && model.resending && FormAlert(h, { tone: "success", text: "Sent another link." }),
					h.div.attrs(sx(styles.actions)).children(
						Button(h, { emphasis: "outline", size: "lg", style: authStyles.full })
							.attr("aria-disabled", model.wait > 0 || outcome._tag === "Pending" ? "true" : undefined)
							.on("click", ForgotPasswordMessage.ClickedSendAgain())
							.children(
								outcome._tag === "Pending" ? "Sending…"
									: model.wait > 0 ? h.span.attrs(sx(styles.wait)).children(`Send again in ${clock(model.wait)}`)
										: "Send again",
							),
						TextButton(h, true).on("click", ForgotPasswordMessage.ClickedChangeEmail()).children("Use a different email"),
					),
				],
			})
		}
		const problem = model.tried ? emailProblem(model.email) : undefined
		const refused = refusal(outcome)
		return AuthFrame(h, {
			brand: props.brand,
			footer: BackToSignIn(h, props.links.signIn),
			children: [
				AuthHeader(h, { icon: keyIcon, title: "Reset your password", lede: "Enter the email you sign in with. We’ll send you a link to choose a new password." }),
				h.form
					.attrs({ novalidate: "", "aria-label": "Reset your password", ...sx(authStyles.form) })
					.on("submit", ForgotPasswordMessage.SubmittedForm())
					.children(
						refused !== null && FormAlert(h, { tone: "danger", text: refused }),
						FormField(h, { id: "forgot-email", label: "Email", ...errorOf(problem) }, (attrs) =>
							Input(h, { invalid: problem !== undefined })
								.ref(ForgotEmail)
								.attrs({ ...attrs, type: "email", name: "email", autocomplete: "username", placeholder: "name@company.com", spellcheck: "false", autocapitalize: "off" })
								.value(model.email)
								.on("input", ({ value }) => ForgotPasswordMessage.UpdatedEmail({ email: value })),
						),
						Button(h, { tone: "primary", size: "lg", type: "submit", style: authStyles.full })
							.attr("aria-disabled", isPending(outcome) ? "true" : undefined)
							.children(isPending(outcome) ? "Sending…" : "Send reset link"),
					),
			],
		})
	},
})

// ---------------------------------------------------------------------------
// ResetPassword
// ---------------------------------------------------------------------------

const NewPassword = /* @__PURE__ */ Html.ref("ResetPassword.password", "input")

export const ResetPassword = /* @__PURE__ */ Html.component(ResetPasswordLogic).make({
	update: {
		SubmittedForm: ($) => $.props.link === "valid" && !isPending($.props.outcome) && newPasswordProblem($.model.password) !== undefined
			? $.run(HtmlCommand.focus(NewPassword, silent)) : $.model,
	},
	view: (h, model) => {
		const props = h.props
		const outcome = outcomeOf(props.outcome, "reset")
		if (props.link === "expired") {
			return AuthFrame(h, {
				brand: props.brand,
				footer: BackToSignIn(h, props.links.signIn),
				children: [
					AuthHeader(h, { icon: alertIcon, title: "This link has expired", lede: "Reset links work once, for one hour. Ask for a new one and use it from the newest email." }),
					h.a.attrs({ href: props.links.forgotPassword, ...sx(...buttonStyle({ tone: "primary", size: "lg", style: authStyles.full })) }).children("Send a new link"),
				],
			})
		}
		if (outcome?._tag === "Accepted") {
			return AuthFrame(h, {
				brand: props.brand,
				children: [
					AuthHeader(h, { icon: checkIcon, title: "Password changed", lede: "Use your new password the next time you sign in. Other devices were signed out." }),
					h.a.attrs({ href: props.links.signIn, ...sx(...buttonStyle({ tone: "primary", size: "lg", style: authStyles.full })) }).children("Continue to sign in"),
				],
			})
		}
		const problem = model.tried ? newPasswordProblem(model.password) : undefined
		const refused = model.edited ? null : refusal(outcome)
		return AuthFrame(h, {
			brand: props.brand,
			footer: BackToSignIn(h, props.links.signIn),
			children: [
				AuthHeader(h, { icon: lockIcon, title: "Choose a new password", lede: ["For ", h.strong.attrs(sx(authStyles.strong)).children(props.email), ". Other devices will be signed out."] }),
				h.form
					.attrs({ novalidate: "", "aria-label": "Choose a new password", ...sx(authStyles.form) })
					.on("submit", ResetPasswordMessage.SubmittedForm())
					.children(
						// lets a password manager save the new password against the right account
						h.input.attrs({ type: "email", name: "email", autocomplete: "username", value: props.email, hidden: "", readonly: "" }),
						refused !== null && FormAlert(h, { tone: "danger", text: refused }),
						h.div.attrs(sx(styles.field)).children(
							h.label.attrs({ for: "reset-password", ...sx(styles.label) }).children("New password"),
							PasswordInput(h, {
								field: {
									id: "reset-password",
									"aria-describedby": problem === undefined ? "reset-password-strength" : "reset-password-error reset-password-strength",
									"aria-invalid": problem === undefined ? undefined : "true",
								},
								ref: NewPassword,
								value: model.password,
								shown: model.shown,
								autocomplete: "new-password",
								onInput: (value) => ResetPasswordMessage.UpdatedPassword({ password: Redacted.make(value) }),
								onToggleShown: ResetPasswordMessage.ToggledShown(),
							}),
							h.p.attrs({ id: "reset-password-error", role: "status", ...sx(liveRegion.quiet, styles.error) }).children(problem !== undefined ? problem : null),
							StrengthMeter(h, model.password, "reset-password-strength"),
						),
						Button(h, { tone: "primary", size: "lg", type: "submit", style: authStyles.full })
							.attr("aria-disabled", isPending(outcome) ? "true" : undefined)
							.children(isPending(outcome) ? "Saving…" : "Save new password"),
					),
			],
		})
	},
})
