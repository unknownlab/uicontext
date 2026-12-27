import * as Native from "@effect/ui-native/Native"
import { Redacted } from "effect"
import { isPending, outcomeOf, refusal } from "../blocks/saas/auth.ts"
import { problems, SignInLogic, SignInMessage as Msg, type SignInProps } from "../blocks/saas/SignIn.core.ts"
import { AuthFrame, AuthNavigation } from "./AuthFrame.ts"
import { Button } from "./Button.ts"
import { Checkbox } from "./Checkbox.ts"
import { InlineNotice } from "./InlineNotice.ts"
import { PasswordInput } from "./PasswordInput.ts"
import { TextField } from "./TextField.ts"

export { SignInEvents, SignInProps, SignInMessage, SignInModel } from "../blocks/saas/SignIn.core.ts"

/** SignIn(h, { props, onEmit, slots: { navigation: SignInLinks(h, props, (href) => Msg.Open({ href })) } }) */
export const SignInLinks = <M>(h: Native.H<M>, { links, legal }: SignInProps, onOpen: (href: string) => M) =>
	AuthNavigation(h, [
		{ label: "Forgot password?", href: links.forgotPassword },
		{ label: "Create an account", href: links.signUp },
		{ label: "Terms", href: legal?.terms },
		{ label: "Privacy", href: legal?.privacy },
	], onOpen)

/** Providers are app actions. No browser, credentials store or networking is required by the view. */
export const SignIn = Native.component(SignInLogic).make({
	view: (h, model) => {
		const { brand, providers, magicLink, outcome } = h.props
		const busy = isPending(outcome)
		const byLink = model.mode === "link"
		const link = outcomeOf(outcome, `link:${model.attempt}`)
		if (byLink && link && (link._tag === "Accepted" || model.resending)) {
			return AuthFrame(h, brand, "Check your email", `We sent a sign-in link to ${model.email.trim()}. It works once, for 15 minutes.`,
				link._tag === "Refused" && InlineNotice(h, { tone: "danger", text: link.reason }),
				link._tag === "Accepted" && model.resending && InlineNotice(h, { tone: "success", text: "Sent a new link." }),
				Button(h, { label: "Send the link again", busy, busyLabel: "Sending…", onPress: Msg.ClickedSendAgain() }),
				Button(h, { label: "Use a different email", emphasis: "ghost", onPress: Msg.ClickedChangeEmail() }),
			)
		}
		const found = model.tried ? problems(model) : undefined
		const reason = model.edited ? null : refusal(outcome)
		return AuthFrame(h, brand, "Welcome back", `Sign in to ${brand.name}.`,
			providers?.map(({ id, label }) => h.view.key(`provider:${id}`).children(Button(h, {
				label, disabled: busy, busy: isPending(outcome, `provider:${id}`), busyLabel: "Opening…", onPress: Msg.ClickedProvider({ provider: id }),
			}))),
			reason !== null && InlineNotice(h, { tone: "danger", text: reason }),
			TextField(h, { key: "email", label: "Email", testID: "sign-in-email", keyboard: "email-address", autoCapitalize: "none", autoCorrect: false,
				value: model.email, disabled: busy, error: found?.email, placeholder: "name@company.com",
				onChange: (email) => Msg.UpdatedEmail({ email }), onSubmit: byLink ? Msg.SubmittedForm() : undefined }),
			!byLink && PasswordInput(h, { label: "Password", testID: "sign-in-password", value: model.password, shown: model.shown, disabled: busy,
				error: found?.password, onInput: (password) => Msg.UpdatedPassword({ password: Redacted.make(password) }),
				onToggleShown: Msg.ToggledShown(), onSubmit: Msg.SubmittedForm() }),
			!byLink && Checkbox(h, { label: "Stay signed in for 30 days", checked: model.remember, disabled: busy, onToggle: (checked) => Msg.ToggledRemember({ checked }) }),
			Button(h, { label: byLink ? "Email me a sign-in link" : "Sign in", tone: "primary", disabled: busy,
				busy: isPending(outcome, byLink ? `link:${model.attempt}` : "sign-in"), busyLabel: byLink ? "Sending…" : "Signing in…", onPress: Msg.SubmittedForm() }),
			magicLink && Button(h, { label: byLink ? "Use a password instead" : "Email me a sign-in link instead", disabled: busy,
				emphasis: "ghost", onPress: byLink ? Msg.ClickedUsePassword() : Msg.ClickedUseLink() }),
			h.slots.navigation,
		)
	},
})
