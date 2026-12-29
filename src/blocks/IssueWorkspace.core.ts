import { Schema } from "effect"
import { Outcome } from "../domain/Outcome.ts"
import { Item, Property } from "../domain/Record.ts"
import { ItemAction } from "../domain/RecordQuery.ts"
import { recordControls, recordStep, recordState, type RecordState, type RecordIntent } from "../RecordControls.ts"
import type { WorkspaceRow } from "./WorkspaceRows.ts"
export const IssueWorkspaceProps = /* @__PURE__ */ Schema.Struct({
	workspace: Schema.String,
	issues: Schema.Array(Item),
	fields: Schema.Array(Property),
	/** Key of the select field to show in the list and use for filtering. */
	statusKey: Schema.optional(Schema.String),
	descriptions: Schema.optional(Schema.Record(Schema.String, Schema.String)),
	outcomes: Schema.optional(Schema.Array(Outcome)),
	actions: Schema.optional(Schema.Array(ItemAction)),
	readOnly: Schema.optional(Schema.String),
})
export type IssueWorkspaceProps = typeof IssueWorkspaceProps.Type
export interface IssueState { query: string; status: string; selected: string | null; records: RecordState }
export const issueState = (): IssueState => ({ query: "", status: "", selected: null, records: recordState() })
export const issuesOf = (props: IssueWorkspaceProps, state: Pick<IssueState, "query" | "status" | "selected">) => {
	const key = props.statusKey ?? "status"
	const status = props.fields.find((f) => f.key === key)
	const options = status?.options
	const filter = options?.some((o) => o.value === state.status) ? state.status : ""
	const query = state.query.trim().toLowerCase()
	const visible = props.issues.filter((item) => `${item.prefix ?? ""} ${item.title}`.toLowerCase().includes(query) && (!filter || item.values[key] === filter))
	const selected = visible.find((item) => item.id === state.selected) ?? visible[0]
	return { status, options, filter, visible, selected }
}
const detail = (props: IssueWorkspaceProps, item: Item) => ({ kind: "grid" as const, props: { label: item.title, records: [item], fields: props.fields,
	title: { label: "Title", editable: props.readOnly === undefined }, selectable: false, ...(props.readOnly !== undefined ? { readOnly: props.readOnly } : {}),
	...(props.outcomes ? { outcomes: props.outcomes } : {}) } })
export type IssueIntent = { type: "query" | "status" | "open"; value: string } | { type: "record"; id: string; command: RecordIntent } | { type: "action"; id: string; action: string }
export const issueStep = (props: IssueWorkspaceProps, state: IssueState, action: IssueIntent, namespace: string) => {
	const { selected, visible } = issuesOf(props, state)
	if (action.type === "open" && !visible.some((i) => i.id === action.value)) return { state }
	if ("value" in action) return { state: { ...state, [action.type === "open" ? "selected" : action.type]: action.value, records: { ...state.records, draft: null } } }
	if (!selected || action.id !== selected.id) return { state }
	if (action.type === "action") return !props.readOnly && props.actions?.some((a) => a.id === action.action) ? { state, event: { _tag: "RequestedAction" as const, action: action.action, items: [selected.id] } } : { state }
	const result = recordStep(detail(props, selected), state.records, action.command, namespace)
	return { state: { ...state, records: result.state }, event: result.event?._tag === "RequestedEdit" ? result.event : undefined }
}
export const issueRows = <M>(props: IssueWorkspaceProps, state: IssueState, send: (action: IssueIntent) => M) => {
	const { visible, selected, filter, options, status } = issuesOf(props, state)
	const rows: WorkspaceRow<M>[] = [{ id: "query", label: "Search issues", input: { value: state.query, change: (value) => send({ type: "query", value }) } }]
	if (options) for (const { value, label } of [{ value: "", label: "All statuses" }, ...options]) rows.push({ id: `status:${value}`, label: `${value === filter ? "✓ " : ""}${label}`, press: () => send({ type: "status", value }) })
	for (const item of visible) rows.push({ id: `issue:${item.id}`, label: [item.id === selected?.id ? "▸" : "", item.prefix, item.title, options?.find((o) => status && item.values[status.key] === o.value)?.label].filter(Boolean).join(" "), press: () => send({ type: "open", value: item.id }) })
	if (!selected) rows.push({ id: "empty", label: "No issues match these filters." })
	else {
		const id = selected.id
		const act = (command: RecordIntent) => send({ type: "record", id, command })
		for (const c of recordControls(detail(props, selected), state.records)) {
			const { action, input } = c
			if (action?.type === "sort") continue
			rows.push({ id: `detail:${c.id}`, label: c.label, ...(action ? { press: () => act(action) } : {}), ...(input ? { input: { value: input.value, error: input.error,
				change: (text: string) => act({ type: "type", ...input.cell, text }), submit: () => act({ type: "commit", ...input.cell }) } } : {}) })
		}
		const description = props.descriptions?.[id]
		if (description) rows.push({ id: "description", label: description })
		if (!props.readOnly) for (const a of props.actions ?? []) rows.push({ id: `action:${a.id}`, label: a.label, press: () => send({ type: "action", id, action: a.id }) })
	}
	return rows
}
