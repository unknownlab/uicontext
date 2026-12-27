import * as Native from "@effect/ui-native/Native"
import { AcceptInviteLogic, AcceptInviteMessage as Msg, type AcceptInviteProps } from "../blocks/saas/AcceptInvite.core.ts"
import { isPending, outcomeOf, refusal } from "../blocks/saas/auth.ts"
import { AuthFrame, AuthNavigation } from "./AuthFrame.ts"
import { Button } from "./Button.ts"
import { InlineNotice } from "./InlineNotice.ts"

export { AcceptInviteProps, AcceptInviteEvents, AcceptInviteMessage } from "../blocks/saas/AcceptInvite.core.ts"
export const InviteLinks = <M>(h: Native.H<M>, p: AcceptInviteProps, onOpen: (href: string) => M) => AuthNavigation(h,
	outcomeOf(p.outcome, "accept")?._tag === "Accepted" ? [{ label: `Open ${p.workspace.name}`, href: p.links.workspace }]
		: [{ label: "Create an account to join", href: p.links.signUp }, { label: `Sign in as ${p.invitedEmail}`, href: p.links.signIn }], onOpen)

export const AcceptInvite = Native.component(AcceptInviteLogic).make({
	view: (h) => {
		const p = h.props
		const me = p.signedInAs
		const busy = isPending(p.outcome)
		const reason = refusal(p.outcome)
		const mismatch = me && me.email.toLowerCase() !== p.invitedEmail.toLowerCase()
		if (p.status === "expired") return AuthFrame(h, p.brand, "This invitation has expired", `Ask ${p.inviter.name} for a new invitation to ${p.invitedEmail}.`)
		if (outcomeOf(p.outcome, "decline")?._tag === "Accepted") return AuthFrame(h, p.brand, "Invitation declined", `We’ll let ${p.inviter.name} know.`)
		if (outcomeOf(p.outcome, "accept")?._tag === "Accepted") return AuthFrame(h, p.brand, `You joined ${p.workspace.name}`, `Your role is ${p.role}.`, h.slots.navigation)
		return AuthFrame(h, p.brand, `Join ${p.workspace.name}`, `${p.inviter.name} invited ${p.invitedEmail} to join as ${p.role}.`,
			reason !== null && InlineNotice(h, { text: reason, tone: "danger" }),
			me === null ? h.slots.navigation : h.view.children(
				InlineNotice(h, { text: `Signed in as ${me.email}`, tone: mismatch ? "warning" : "neutral" }),
				Button(h, { label: mismatch ? `Join as ${me.email}` : "Accept invitation", tone: "primary", busy: isPending(p.outcome, "accept"), disabled: busy, onPress: Msg.ClickedAccept() }),
				mismatch ? Button(h, { label: "Switch account", disabled: busy, onPress: Msg.ClickedSwitchAccount() })
					: Button(h, { label: "Decline", disabled: busy, busy: isPending(p.outcome, "decline"), onPress: Msg.ClickedDecline() })))
	},
})
