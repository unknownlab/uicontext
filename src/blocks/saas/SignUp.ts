import { Component } from "effect/ui"
import { Html, HtmlCommand } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Redacted } from "effect"
import { Button } from "../../Button.ts"
import { Checkbox } from "../../Checkbox.ts"
import { FormField, Input } from "../../FormControls.ts"
import { sx, liveRegion } from "../../Sx.ts"
import { color, font, space, weight, leading } from "../../tokens.stylex.ts"
import { AuthFrame, AuthHeader, authStyles, FormAlert, OrDivider, TextLink } from "./AuthFrame.ts"
import { providerIcons, errorOf, FocusById, isPending, refusal } from "./form.ts"
import { PathIcon } from "./Icons.ts"
import { MIN_PASSWORD, PasswordInput, StrengthMeter } from "./Password.ts"
import { SignUpLogic, SignUpMessage, signUpProblems } from "./SignUp.core.ts"

export { SignUpProps, SignUpModel, SignUpMessage, SignUpEvents, signUpProblems } from "./SignUp.core.ts"

// Make an account: name, work email and a new password with a strength meter, and the terms to
// agree to. The meter advises; the rule is MIN_PASSWORD characters. The app makes the account
// (`RequestedSignUp`) and passes back its answer: a refusal ("That email already has an account")
// shows above the form, and an accepted one is the app's cue to show "Verify your email".

const NameInput = /* @__PURE__ */ Html.ref("SignUp.name", "input")
const EmailInput = /* @__PURE__ */ Html.ref("SignUp.email", "input")
const PasswordField = /* @__PURE__ */ Html.ref("SignUp.password", "input")
const silent = () => Component.noop

const styles = stylex.create({
	providers: { display: "grid", gap: space.md },
	error: { margin: 0, color: color.danger, fontSize: font.sm },
	field: { display: "grid", gap: space.sm },
	label: { fontWeight: weight.medium, fontSize: font.sm, color: color.fg },
	terms: { display: "grid", gap: space.sm },
	termsRow: { display: "grid", gridTemplateColumns: "auto minmax(0, 1fr)", columnGap: space.md, alignItems: "start" },
	termsText: { fontSize: font.sm, lineHeight: leading.body, color: color.muted, cursor: "pointer" },
})

export const SignUp = /* @__PURE__ */ Html.component(SignUpLogic).make({
	update: {
		SubmittedForm: ($) => {
			if (isPending($.props.outcome)) return $.model
			const found = signUpProblems($.model)
			if (found.name !== undefined) return $.run(HtmlCommand.focus(NameInput, silent))
			if (found.email !== undefined) return $.run(HtmlCommand.focus(EmailInput, silent))
			if (found.password !== undefined) return $.run(HtmlCommand.focus(PasswordField, silent))
			return found.terms !== undefined ? $.run(FocusById.make({ id: "sign-up-terms" })) : $.model
		},
	},
	view: (h, model) => {
		const props = h.props
		const outcome = props.outcome ?? null
		const busy = isPending(outcome)
		const found = model.tried ? signUpProblems(model) : { name: undefined, email: undefined, password: undefined, terms: undefined }
		const refused = model.edited ? null : refusal(outcome)
		const providers = props.providers ?? []
		return AuthFrame(h, {
			brand: props.brand,
			testimonial: props.testimonial,
			footer: h.p.attrs(sx(authStyles.foot)).children("Already have an account? ", TextLink(h, props.links.signIn).children("Sign in")),
			children: [
				AuthHeader(h, { title: "Create your account", lede: "Free for 14 days. No card needed." }),
				providers.length > 0 && h.div.attrs(sx(styles.providers)).children(
					providers.map((provider) =>
						Button(h, { emphasis: "outline", size: "lg", style: authStyles.full })
							.key(provider.id)
							.disabled(busy)
							.on("click", SignUpMessage.ClickedProvider({ provider: provider.id }))
							.children(PathIcon(h, providerIcons[provider.icon], 18), isPending(outcome, `provider:${provider.id}`) ? "Opening…" : provider.label),
					),
				),
				providers.length > 0 && OrDivider(h, "or use your email"),
				h.form
					.attrs({ novalidate: "", "aria-label": "Create your account", ...sx(authStyles.form) })
					.on("submit", SignUpMessage.SubmittedForm())
					.children(
						refused !== null && FormAlert(h, { tone: "danger", text: refused }),
						FormField(h, { id: "sign-up-name", label: "Full name", ...errorOf(found.name) }, (attrs) =>
							Input(h, { invalid: found.name !== undefined })
								.ref(NameInput)
								.attrs({ ...attrs, name: "name", autocomplete: "name", placeholder: "Ada Lovelace" })
								.value(model.name)
								.on("input", ({ value }) => SignUpMessage.UpdatedName({ name: value })),
						),
						FormField(h, { id: "sign-up-email", label: "Work email", ...errorOf(found.email) }, (attrs) =>
							Input(h, { invalid: found.email !== undefined })
								.ref(EmailInput)
								.attrs({ ...attrs, type: "email", name: "email", autocomplete: "email", placeholder: "name@company.com", spellcheck: "false", autocapitalize: "off" })
								.value(model.email)
								.on("input", ({ value }) => SignUpMessage.UpdatedEmail({ email: value })),
						),
						h.div.attrs(sx(styles.field)).children(
							h.label.attrs({ for: "sign-up-password", ...sx(styles.label) }).children("Password"),
							PasswordInput(h, {
								field: {
									id: "sign-up-password",
									"aria-describedby": found.password === undefined ? "sign-up-password-strength" : "sign-up-password-error sign-up-password-strength",
									"aria-invalid": found.password === undefined ? undefined : "true",
								},
								ref: PasswordField,
								value: model.password,
								shown: model.shown,
								autocomplete: "new-password",
								onInput: (value) => SignUpMessage.UpdatedPassword({ password: Redacted.make(value) }),
								onToggleShown: SignUpMessage.ToggledShown(),
							}),
							h.p.attrs({ id: "sign-up-password-error", role: "status", ...sx(liveRegion.quiet, styles.error) }).children(found.password !== undefined ? found.password : null),
							StrengthMeter(h, model.password, "sign-up-password-strength"),
						),
						h.div.attrs(sx(styles.terms)).children(
							h.div.attrs(sx(styles.termsRow)).children(
								Checkbox(h, {
									key: "terms",
									checked: model.terms,
									required: true,
									onToggle: (checked) => SignUpMessage.ToggledTerms({ checked }),
									field: {
										id: "sign-up-terms",
										"aria-describedby": found.terms === undefined ? undefined : "sign-up-terms-error",
										"aria-invalid": found.terms === undefined ? undefined : "true",
									},
								}),
								h.label.attrs({ for: "sign-up-terms", ...sx(styles.termsText) }).children(
									"I agree to the ",
									TextLink(h, props.legal.terms).children("Terms"),
									" and ",
									TextLink(h, props.legal.privacy).children("Privacy Policy"),
									".",
								),
							),
							h.p.attrs({ id: "sign-up-terms-error", role: "status", ...sx(liveRegion.quiet, styles.error) }).children(found.terms !== undefined ? found.terms : null),
						),
						Button(h, { tone: "primary", size: "lg", type: "submit", style: authStyles.full })
							.attr("aria-disabled", busy ? "true" : undefined)
							.children(isPending(outcome, "sign-up") ? "Creating account…" : "Create account"),
					),
			],
		})
	},
})
