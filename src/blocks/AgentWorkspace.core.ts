import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { ConversationMessage } from "../Conversation.core.ts"
import { ApprovalProps, answerable, answeredLabel, orderedChoices, refusalOf, sending } from "../Approval.core.ts"
import { formatDateTime } from "../domain/Time.ts"
import type { WorkspaceRow } from "./WorkspaceRows.ts"
export const AgentWorkspaceEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	RequestedSend: { text: Schema.String, queued: Schema.Boolean },
	RequestedMessageAction: { message: Schema.String, action: Schema.String },
	RequestedAnswer: { id: Schema.String, digest: Schema.String, choice: Schema.String },
})
export const AgentWorkspaceProps = /* @__PURE__ */ Schema.Struct({
	workspace: Schema.String,
	title: Schema.String,
	messages: Schema.Array(ConversationMessage),
	me: Schema.String,
	busy: Schema.optional(Schema.Boolean),
	approval: Schema.optional(ApprovalProps),
	/** formats the messages' ISO times; the reader's own when left out */
	locale: Schema.optional(Schema.String),
	timeZone: Schema.optional(Schema.String),
})
export type AgentWorkspaceProps = typeof AgentWorkspaceProps.Type
export const agentRows = <M>(props: AgentWorkspaceProps, text: string, edit: (text: string) => M, send: (event: typeof AgentWorkspaceEvents.Type) => M) => {
	const rows: WorkspaceRow<M>[] = []
	for (const msg of props.messages) {
		rows.push({ id: `message:${msg.id}`, label: `${msg.actor.id === props.me ? "You" : msg.actor.name} · ${formatDateTime(msg.at, props)}\n${msg.body}` })
		for (const a of msg.actions ?? []) rows.push({ id: JSON.stringify([msg.id, a.id]), label: a.label, press: () => send(AgentWorkspaceEvents.RequestedMessageAction({ message: msg.id, action: a.id })) })
	}
	const approval = props.approval
	if (approval) {
		rows.push({ id: "review", label: [approval.title, ...approval.fields.map((f) => `${f.label}: ${f.value}`), ...approval.warnings ?? [], approval.whoMayAnswer,
			refusalOf(approval), sending(approval) ? "Sending…" : answeredLabel(approval) ?? approval.state._tag].filter(Boolean).join("\n") })
		if (answerable(approval)) for (const choice of orderedChoices(approval.choices)) rows.push({ id: JSON.stringify([approval.id, approval.digest, choice.id]), label: choice.label,
			press: () => send(AgentWorkspaceEvents.RequestedAnswer({ id: approval.id, digest: approval.digest, choice: choice.id })) })
	}
	const press = () => send(AgentWorkspaceEvents.RequestedSend({ text: text.trim(), queued: !!props.busy }))
	rows.push({ id: "compose", label: "Message the assistant", input: { value: text, change: edit, ...(text.trim() ? { submit: press } : {}) } })
	if (text.trim()) rows.push({ id: "send", label: props.busy ? "Queue" : "Send", press })
	return rows
}
