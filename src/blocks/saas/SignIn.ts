import { Component } from "effect/ui"
import { Html, HtmlCommand } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Redacted } from "effect"
import { Button } from "../../Button.ts"
import { Checkbox } from "../../Checkbox.ts"
import { FormField, Input } from "../../FormControls.ts"
import { sx, liveRegion } from "../../Sx.ts"
import { color, font, space, weight } from "../../tokens.stylex.ts"
import { AuthFrame, AuthHeader, authStyles, FormAlert, OrDivider, TextButton, TextLink } from "./AuthFrame.ts"
import { providerIcons, isPending, outcomeOf, refusal } from "./form.ts"
import { PathIcon, mailIcon } from "./Icons.ts"
import { PasswordInput } from "./Password.ts"
import { problems, SignInLogic, SignInMessage } from "./SignIn.core.ts"

// Sign in: a passkey or single sign-on first when the app offers them, then email and password, or
// a one-time link by email. The app does the signing in: the screen asks (`RequestedSignIn`,
// `RequestedLink`, `RequestedProvider`) and shows the answer it passes back as `outcome`. A link
// that was sent turns the card into "Check your email", with a way to send it again.
//
//   SignIn(h, {
//     props: { brand, links: { forgotPassword: "/forgot", signUp: "/sign-up" }, outcome: model.outcome },
//     onEmit: { RequestedSignIn: ({ email, password, remember }) => Msg.RequestedSignIn({ ... }), ... },
//   })

export { SignInProps, SignInModel, SignInMessage, SignInEvents, SignInLogic } from "./SignIn.core.ts"

const EmailInput = /* @__PURE__ */ Html.ref("SignIn.email", "input")
const PasswordField = /* @__PURE__ */ Html.ref("SignIn.password", "input")
const silent = () => Component.noop

const styles = stylex.create({
	providers: { display: "flex", flexDirection: "column", gap: space.md },
	options: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, flexWrap: "wrap" },
	labelRow: { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: space.md },
	label: { fontWeight: weight.medium, fontSize: font.sm, color: color.fg },
	small: { fontSize: font.sm },
	error: { margin: 0, color: color.danger, fontSize: font.sm },
	field: { display: "grid", gap: space.sm },
	sentActions: { display: "flex", flexDirection: "column", gap: space.md, alignItems: "center" },
})

export const SignIn = /* @__PURE__ */ Html.component(SignInLogic).make({
	update: {
		SubmittedForm: ($) => {
			const found = problems($.model)
			if (!$.model.tried || isPending($.props.outcome)) return $.model
			if (found.email !== undefined) return $.run(HtmlCommand.focus(EmailInput, silent))
			return found.password !== undefined ? $.run(HtmlCommand.focus(PasswordField, silent)) : $.model
		},
		ClickedChangeEmail: ($) => $.run(HtmlCommand.focus(EmailInput, silent)),
	},
	view: (h, model) => {
		const props = h.props
		const outcome = props.outcome ?? null
		const busy = isPending(outcome)
		const link = outcomeOf(outcome, `link:${model.attempt}`)
		const linkSent = model.mode === "link" && link !== null && (link._tag === "Accepted" || model.resending)
		const frame = { brand: props.brand, legal: props.legal, testimonial: props.testimonial }
		if (linkSent) {
			return AuthFrame(h, {
				...frame,
				children: [
					AuthHeader(h, {
						icon: mailIcon,
						title: "Check your email",
						lede: ["We sent a sign-in link to ", h.strong.attrs(sx(authStyles.strong)).children(model.email.trim()), ". It works once, for 15 minutes."],
					}),
					link?._tag === "Refused" && FormAlert(h, { tone: "danger", text: link.reason }),
					link?._tag === "Accepted" && model.resending && FormAlert(h, { tone: "success", text: "Sent a new link." }),
					h.div.attrs(sx(styles.sentActions)).children(
						Button(h, { emphasis: "outline", size: "lg", style: authStyles.full })
							.disabled(busy)
							.on("click", SignInMessage.ClickedSendAgain())
							.children(busy ? "Sending…" : "Send the link again"),
						TextButton(h, true).on("click", SignInMessage.ClickedChangeEmail()).children("Use a different email"),
					),
				],
			})
		}
		const found = model.tried ? problems(model) : { email: undefined, password: undefined }
		const refused = model.edited ? null : refusal(outcome)
		const byLink = model.mode === "link"
		const providers = props.providers ?? []
		return AuthFrame(h, {
			...frame,
			footer: props.links.signUp !== undefined && h.p.attrs(sx(authStyles.foot)).children(
				`New to ${props.brand.name}? `,
				TextLink(h, props.links.signUp).children("Create an account"),
			),
			children: [
				AuthHeader(h, { title: "Welcome back", lede: `Sign in to ${props.brand.name}.` }),
				providers.length > 0 && h.div.attrs(sx(styles.providers)).children(
					providers.map((provider) =>
						Button(h, { emphasis: "outline", size: "lg", style: authStyles.full })
							.key(provider.id)
							.disabled(busy)
							.on("click", SignInMessage.ClickedProvider({ provider: provider.id }))
							.children(PathIcon(h, providerIcons[provider.icon], 18), isPending(outcome, `provider:${provider.id}`) ? "Opening…" : provider.label),
					),
				),
				providers.length > 0 && OrDivider(h, "or use your email"),
				h.form
					.attrs({ novalidate: "", "aria-label": "Sign in", ...sx(authStyles.form) })
					.on("submit", SignInMessage.SubmittedForm())
					.children(
						refused !== null && FormAlert(h, { tone: "danger", text: refused }),
						FormField(h, { id: "sign-in-email", label: "Email", ...(found.email === undefined ? {} : { error: found.email }) }, (attrs) =>
							Input(h, { invalid: found.email !== undefined })
								.ref(EmailInput)
								.attrs({ ...attrs, type: "email", name: "email", autocomplete: "username", placeholder: "name@company.com", spellcheck: "false", autocapitalize: "off" })
								.value(model.email)
								.on("input", ({ value }) => SignInMessage.UpdatedEmail({ email: value })),
						),
						!byLink && h.div.attrs(sx(styles.field)).children(
							h.div.attrs(sx(styles.labelRow)).children(
								h.label.attrs({ for: "sign-in-password", ...sx(styles.label) }).children("Password"),
								h.span.attrs(sx(styles.small)).children(TextLink(h, props.links.forgotPassword, true, true).children("Forgot password?")),
							),
							PasswordInput(h, {
								field: {
									id: "sign-in-password",
									"aria-describedby": found.password === undefined ? undefined : "sign-in-password-error",
									"aria-invalid": found.password === undefined ? undefined : "true",
								},
								ref: PasswordField,
								value: model.password,
								shown: model.shown,
								autocomplete: "current-password",
								onInput: (value) => SignInMessage.UpdatedPassword({ password: Redacted.make(value) }),
								onToggleShown: SignInMessage.ToggledShown(),
							}),
							h.p.attrs({ id: "sign-in-password-error", role: "status", ...sx(liveRegion.quiet, styles.error) }).children(found.password !== undefined ? found.password : null),
						),
						!byLink && h.div.attrs(sx(styles.options)).children(
							Checkbox(h, { key: "remember", checked: model.remember, label: "Stay signed in for 30 days", onToggle: (checked) => SignInMessage.ToggledRemember({ checked }) }),
						),
						Button(h, { tone: "primary", size: "lg", type: "submit", style: authStyles.full })
							.attr("aria-disabled", busy ? "true" : undefined)
							.children(
								isPending(outcome, "sign-in") ? "Signing in…" : isPending(outcome, `link:${model.attempt}`) ? "Sending…" : byLink ? "Email me a sign-in link" : "Sign in",
							),
					),
				props.magicLink && h.p.attrs(sx(authStyles.foot)).children(
					byLink
						? TextButton(h, true).on("click", SignInMessage.ClickedUsePassword()).children("Use a password instead")
						: TextButton(h, true).on("click", SignInMessage.ClickedUseLink()).children("Email me a sign-in link instead"),
				),
			],
		})
	},
})
