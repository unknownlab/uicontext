import { AssistantPanelMessage as Msg, type AssistantPanelModel, type AssistantPanelProps, busyWith, canApply, inFlight, modeOptions, proposalWords, proposed, refusalFor } from "../blocks/AssistantPanel.core.ts"
import type { WorkspaceRow } from "../blocks/WorkspaceRows.ts"
import { Contact } from "./Contact.ts"
import { workspaceItems } from "./WorkspaceRows.ts"

export { AssistantPanelLogic } from "../blocks/AssistantPanel.core.ts"
export const assistantPanelItems = <M>(props: AssistantPanelProps, model: AssistantPanelModel, text: string, edit: (text: string) => M, send: (msg: typeof Msg.Type) => M, columns: number) => {
	const rows: WorkspaceRow<M>[] = []
	const words = proposalWords(props)
	if (props.context) rows.push({ id: "context", label: props.context })
	for (const mode of modeOptions(props)) rows.push({ id: `mode:${mode.value}`, label: `${props.mode === mode.value ? "●" : "○"} ${mode.label}`, press: () => send(Msg.PickedMode({ mode: mode.value })) })
	if (!props.messages.length && props.empty) rows.push({ id: "empty", label: `${props.empty.title}\n${props.empty.hint}` })
	for (const m of props.messages) rows.push({ id: `msg:${m.id}`, label: `${m.actor.id === props.me ? "You" : m.actor.name}: ${m.body}` })
	const allowed = canApply(props)
	const refusal = refusalFor(model, props, null)
	if (refusal) rows.push({ id: "refusal", label: refusal })
	if (allowed && proposed(props).length > 1) rows.push({ id: "all", label: words.acceptAll, disabled: !!inFlight(model, props).length, press: () => send(Msg.ClickedAcceptAll()) })
	for (const c of props.changes) {
		const change = c.id
		const disabled = busyWith(model, props, change)
		const body = c.change._tag === "Diff" ? `− ${c.change.before}\n+ ${c.change.after}` : `${c.change.field}: ${JSON.stringify(c.change.value)}\n${c.change.reason ?? ""}`
		rows.push({ id: `target:${change}`, label: `${c.target.label} · ${c.title}`, press: () => send(Msg.ClickedTarget({ change })) },
			{ id: `body:${change}`, label: [body, disabled ? words.applying : c.status, refusalFor(model, props, change)].filter(Boolean).join("\n") })
		if (allowed && c.status === "proposed") rows.push({ id: `accept:${change}`, label: words.accept, disabled, press: () => send(Msg.ClickedAccept({ change })) },
			{ id: `dismiss:${change}`, label: words.dismiss, disabled, press: () => send(Msg.ClickedDismiss({ change })) })
		if (allowed && c.status === "accepted") rows.push({ id: `undo:${change}`, label: "Undo", disabled, press: () => send(Msg.ClickedUndo({ change })) })
	}
	if (props.running) rows.push({ id: "stop", label: "Stop", press: () => send(Msg.RequestedStopComposer()) })
	if (props.disabledReason != null) rows.push({ id: "disabled", label: props.disabledReason })
	else {
		const press = () => send(Msg.SentComposer({ text: text.trim(), mentions: props.mentionables?.filter((a) => text.includes(`@${a.name}`)) ?? [] }))
		rows.push({ id: "compose", label: props.placeholder ?? "Message", input: { value: text, change: edit, ...(text.trim() && !props.running ? { submit: press } : {}) } })
		if (text.trim() && !props.running) rows.push({ id: "send", label: "Send", press })
	}
	return workspaceItems(props.title ?? props.agent.name, rows, columns)
}
export const AssistantPanel = Contact
