import * as Native from "@effect/ui-native/Native"
import { Redacted } from "effect"
import { SignUpLogic, SignUpMessage as Msg, signUpProblems, type SignUpProps } from "../blocks/saas/SignUp.core.ts"
import { isPending, MIN_PASSWORD, outcomeOf, refusal } from "../blocks/saas/auth.ts"
import { AuthFrame, AuthNavigation } from "./AuthFrame.ts"
import { Button } from "./Button.ts"
import { Checkbox } from "./Checkbox.ts"
import { fieldRef, focusField } from "./Form.ts"
import { InlineNotice } from "./InlineNotice.ts"
import { PasswordInput } from "./PasswordInput.ts"
import { TextField } from "./TextField.ts"

export { SignUpProps, SignUpEvents, SignUpMessage, SignUpModel } from "../blocks/saas/SignUp.core.ts"
export const SignUpLinks = <M>(h: Native.H<M>, { links, legal }: SignUpProps, onOpen: (href: string) => M) => AuthNavigation(h, [
	{ label: "Terms", href: legal.terms }, { label: "Privacy policy", href: legal.privacy }, { label: "Sign in", href: links.signIn },
], onOpen)

export const SignUp = Native.component(SignUpLogic).make({
	update: {
		SubmittedForm: ($) => {
			if (isPending($.props.outcome)) return $.model
			const errors = signUpProblems($.model)
			const first = errors.name ? "name" : errors.email ? "email" : errors.password ? "password" : undefined
			return first ? $.run(focusField("sign-up", first)) : $.model
		},
	},
	view: (h, model) => {
		const p = h.props
		const busy = isPending(p.outcome)
		const problems = model.tried ? signUpProblems(model) : undefined
		const reason = model.edited ? null : refusal(p.outcome)
		if (outcomeOf(p.outcome, "sign-up")?._tag === "Accepted") return AuthFrame(h, p.brand, "Account created", model.email.trim(), h.slots.navigation)
		return AuthFrame(h, p.brand, "Create an account", `Sign up for ${p.brand.name}.`,
			reason !== null && InlineNotice(h, { tone: "danger", text: reason }),
			p.providers?.map(({ id, label }) => Button(h, { label, disabled: busy, busy: isPending(p.outcome, `provider:${id}`), onPress: Msg.ClickedProvider({ provider: id }) }).key(id)),
			TextField(h, { label: "Name", inputRef: fieldRef("sign-up", "name"), testID: "sign-up-name", autoCapitalize: "words", disabled: busy,
				value: model.name, error: problems?.name, onChange: (name) => Msg.UpdatedName({ name }) }),
			TextField(h, { label: "Email", inputRef: fieldRef("sign-up", "email"), testID: "sign-up-email", autoCapitalize: "none", autoCorrect: false, keyboard: "email-address",
				disabled: busy, value: model.email, error: problems?.email, onChange: (email) => Msg.UpdatedEmail({ email }) }),
			PasswordInput(h, { label: "Password", inputRef: fieldRef("sign-up", "password"), testID: "sign-up-password", disabled: busy, value: model.password, shown: model.shown,
				description: `Use at least ${MIN_PASSWORD} characters.`, error: problems?.password, onInput: (password) => Msg.UpdatedPassword({ password: Redacted.make(password) }),
				onToggleShown: Msg.ToggledShown(), onSubmit: Msg.SubmittedForm() }),
			Checkbox(h, { label: "I agree to the terms and privacy policy", testID: "sign-up-terms", disabled: busy, checked: model.terms,
				invalid: !!problems?.terms, description: problems?.terms, onToggle: (checked) => Msg.ToggledTerms({ checked }) }),
			Button(h, { label: "Create account", tone: "primary", busy: isPending(p.outcome, "sign-up"), disabled: busy, onPress: Msg.SubmittedForm() }), h.slots.navigation)
	},
})
