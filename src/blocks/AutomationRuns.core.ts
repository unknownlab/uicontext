import { Schema } from "effect"
import { RunSummary, RunStep } from "../domain/Run.ts"
import { canDelete, canReplay, canStop, RunHistoryEvents } from "../Runs.core.ts"
import { formatDateTime } from "../domain/Time.ts"
import type { WorkspaceRow } from "./WorkspaceRows.ts"
export const Filters = [
	["", "All runs"], ["failed", "Failed"], ["running", "Running"], ["succeeded", "Succeeded"],
] as const
export const AutomationRunsProps = /* @__PURE__ */ Schema.Struct({
	workspace: Schema.String,
	runs: Schema.Array(RunSummary),
	steps: Schema.Record(Schema.String, Schema.Array(RunStep)),
	timeZone: Schema.String,
})
export type AutomationRunsProps = typeof AutomationRunsProps.Type
export interface RunState { status: string; selected: string | null; confirm?: { id: string; action: "failed" | "start" | "delete" } | undefined }
export const runsOf = (props: AutomationRunsProps, state: RunState) => {
	const visible = !state.status ? props.runs : props.runs.filter((r) => r.status === state.status)
	return { visible, selected: visible.find((r) => r.id === state.selected) ?? visible[0] }
}
export type RunIntent = { type: "filter"; status: string } | { type: "cancel" } | { type: "open" | "stop"; id: string } | { type: "request" | "confirm"; id: string; action: "failed" | "start" | "delete" }
export const runStep = (props: AutomationRunsProps, state: RunState, intent: RunIntent): { state: RunState; event?: typeof RunHistoryEvents.Type } => {
	const clear = { ...state, confirm: undefined }
	if (intent.type === "filter") return { state: { ...clear, status: intent.status } }
	if (intent.type === "cancel") return { state: clear }
	const { visible, selected } = runsOf(props, state)
	const id = intent.id
	if (intent.type === "open" && visible.some((r) => r.id === id)) return { state: { ...clear, selected: id }, event: RunHistoryEvents.RequestedOpen({ id }) }
	if (!selected || selected.id !== id) return { state: clear }
	if (intent.type === "stop" && canStop(selected)) return { state: clear, event: RunHistoryEvents.RequestedStop({ id }) }
	if (!("action" in intent)) return { state: clear }
	const action = intent.action
	if (!(action === "delete" ? canDelete(selected) : canReplay(selected, action))) return { state: clear }
	if (intent.type === "request") return { state: { ...state, confirm: { id, action } } }
	if (state.confirm?.id !== id || state.confirm.action !== action) return { state: clear }
	return { state: clear, event: action === "delete" ? RunHistoryEvents.RequestedDelete({ ids: [id] }) : RunHistoryEvents.RequestedReplay({ ids: [id], from: action }) }
}
export const runRows = <M>(props: AutomationRunsProps, state: RunState, send: (intent: RunIntent) => M) => {
	const { visible, selected } = runsOf(props, state)
	const rows: WorkspaceRow<M>[] = []
	for (const [status, label] of Filters) rows.push({ id: `filter:${status}`, label: `${status === state.status ? "✓ " : ""}${label} (${props.runs.filter((r) => !status || r.status === status).length})`, press: () => send({ type: "filter", status }) })
	for (const run of visible) rows.push({ id: `run:${run.id}`, label: `${selected?.id === run.id ? "▸ " : ""}${run.title} · ${run.statusLabel ?? run.status} · ${formatDateTime(run.startedAt, { timeZone: props.timeZone })}`, press: () => send({ type: "open", id: run.id }) })
	if (!selected) return [...rows, { id: "empty", label: "No matching runs." }]
	const { id, reason } = selected
	if (reason) rows.push({ id: "reason", label: reason })
	for (const s of props.steps[id] ?? []) rows.push({ id: `step:${s.id}`, label: [`${s.title} · ${s.status}`, s.reason, s.why, s.input, s.output].filter(Boolean).join("\n") })
	if (canStop(selected)) rows.push({ id: "stop", label: "Stop", press: () => send({ type: "stop", id }) })
	for (const action of ["failed", "start", "delete"] as const) {
		if (!(action === "delete" ? canDelete(selected) : canReplay(selected, action))) continue
		const confirm = state.confirm?.id === id && state.confirm.action === action
		const label = action === "delete" ? "Delete" : action === "failed" ? "Replay from failed step" : "Replay from start"
		rows.push({ id: `${confirm ? "confirm" : "request"}:${action}`, label: confirm ? `Confirm: ${label} · ${selected.title}` : label, press: () => send({ type: confirm ? "confirm" : "request", id, action }) })
	}
	if (state.confirm) rows.push({ id: "cancel", label: "Cancel", press: () => send({ type: "cancel" }) })
	return rows
}
