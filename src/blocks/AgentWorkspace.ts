import { AgentWorkspaceEvents, AgentWorkspaceProps } from "./AgentWorkspace.core.ts"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { sx } from "../Sx.ts"
import { Approval } from "../Approval.ts"
import { Composer } from "../Composer.ts"
import { ConversationView } from "../Conversation.ts"
import { WorkspaceFrame, workspace } from "./WorkspaceFrame.ts"
import { only } from "../Emit.ts"
import { localeSource } from "../Locale.ts"

export { AgentWorkspaceEvents } from "./AgentWorkspace.core.ts"

/** An agent conversation with a review pane. The app owns messages, sending, and approval outcomes. */
export const AgentWorkspace = /* @__PURE__ */ Html.component({
	name: "AgentWorkspace",
	props: AgentWorkspaceProps,
	model: Schema.Struct({}),
	message: AgentWorkspaceEvents,
	events: AgentWorkspaceEvents,
	reads: { locale: localeSource },
}).make({
	init: () => ({}),
	update: ($, event) => $.emit(event),
	view: (h) => {
		const { workspace: name, title, messages, me, busy, approval, locale, timeZone } = h.props
		return WorkspaceFrame(h, name, title, h.div.attrs(approval === undefined ? {} : sx(workspace.columns, workspace.mainWide)).children(
			h.div.attrs(sx(workspace.pane)).children(
				messages.length === 0 ? h.p.attrs(sx(workspace.muted)).children("Start a conversation with your assistant.") :
					ConversationView(h, {
						props: { messages, me, label: "Conversation", locale, timeZone },
						onEmit: { RequestedAction: ({ message, action }) => AgentWorkspaceEvents.RequestedMessageAction({ message, action }) },
					}),
				Composer(h, {
					props: { label: "Message the assistant", busy },
					onEmit: only({ RequestedSend: ({ text, queued }) => AgentWorkspaceEvents.RequestedSend({ text, queued }) }),
				}),
			),
			approval !== undefined && h.aside.attrs({ "aria-label": "Review action", ...sx(workspace.pane, workspace.secondary) }).children(
				h.h3.attrs(sx(workspace.subtitle)).children("Review action"),
				Approval(h, {
					key: approval.id,
					props: approval,
					onEmit: { RequestedPick: ({ choice }) => AgentWorkspaceEvents.RequestedAnswer({ id: approval.id, digest: approval.digest, choice }) },
				}),
			),
		))
	},
})
