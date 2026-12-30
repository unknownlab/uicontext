import { DetailEvents, type DetailProps, lockedReason, panelOf, propertyOf, shownValue } from "../Detail.core.ts"
import { searchEntries } from "../Menu.core.ts"
import { Schema } from "effect"
import { Edit, editorOf, formatValue, invalidValue, prunePending, readValue, sameValue, shownEdit, TITLE } from "../domain/RecordQuery.ts"
import { editProperty, editorPane, openField, propertyState, scoped, type PaneRow, PropertyIntent, type PropertyPane, PropertyState, scopeFields, type Unscoped } from "./PropertyControls.ts"

export const DetailState = /* @__PURE__ */ Schema.Struct({ ...PropertyState.fields, namespace: Schema.String, pending: Schema.Array(Edit), last: Schema.NullOr(Edit) })
export type DetailState = typeof DetailState.Type
/** Use a unique namespace per mount; keep a separate state per record. */
export const detailState = (item: string, namespace: string): DetailState => ({ ...propertyState(item), namespace, pending: [], last: null })
export const DetailIntent = /* @__PURE__ */ Schema.Union([
	PropertyIntent,
	Schema.Struct({ ...scopeFields, type: Schema.Literal("action"), id: Schema.String }),
	Schema.Struct({ ...scopeFields, type: Schema.Literal("visit"), id: Schema.String }),
	Schema.Struct({ ...scopeFields, type: Schema.Literal("dismiss"), request: Schema.String }),
	Schema.Struct({ ...scopeFields, type: Schema.Literal("retry"), request: Schema.String }),
	Schema.Struct({ ...scopeFields, type: Schema.Literal("undo"), request: Schema.String }),
])
export type DetailIntent = typeof DetailIntent.Type
type Command = Unscoped<DetailIntent>

const actions = (p: DetailProps) => {
	const rows: PaneRow<Command>[] = []
	const add = (group: string, id: string, label: string, danger = false) => rows.push({ id: `${group}:${id}`, label, danger, action: { type: "action", id } })
	if (p.banner) {
		rows.push({ id: "banner", label: p.banner.text, danger: p.banner.tone === "danger" })
		const a = p.banner.action
		if (a) add("banner", a.id, a.label, a.tone === "danger")
	}
	for (const a of p.actions ?? []) add("action", a.id, a.label, a.tone === "danger")
	for (const t of p.tools ?? []) add("tool", t.id, t.label)
	for (const { entry, label } of searchEntries(p.more ?? [])) {
		if (entry._tag === "Radio") {
			for (const option of entry.options) if (!option.disabled) add("more", option.value, `${entry.value === option.value ? "✓ " : ""}${label(option.label)}`)
		} else if ("value" in entry && !entry.disabled) add("more", entry.value, `${entry._tag === "Checkbox" && entry.checked ? "✓ " : ""}${label()}`, entry._tag === "Item" && entry.tone === "danger")
	}
	return rows
}
const editable = (p: DetailProps, key: string) => lockedReason(p, key) === undefined && (key === TITLE || !p.panel || p.panel.includes(key)) ? propertyOf(p, key) : undefined
const status = (p: DetailProps, state: DetailState, key: string) => shownEdit(state.pending, p.outcomes, p.record, key)
const canUndo = (p: DetailProps, state: DetailState, edit: Edit) => edit.before !== undefined && status(p, state, edit.key)._tag === "Settled" && sameValue(readValue(p.record, edit.key), edit.value) && editable(p, edit.key) !== undefined

export const detailPane = (p: DetailProps, state: DetailState): PropertyPane<Command> => {
	const { record, position } = p
	if (p.loading || state.owner !== record.id) return { label: "Loading…", rows: [] }
	const { draft, last } = state
	if (draft) {
		const result = status(p, state, draft.key)
		if (result._tag === "Pending") return { label: "Saving…", rows: [{ id: "cancel", label: "Done", action: { type: "cancel" } }] }
		if (result._tag !== "Refused") return editorPane(p, draft, editable(p, draft.key), readValue(record, draft.key), true)
	}
	const rows: PaneRow<Command>[] = []
	const field = (key: string) => {
		const property = propertyOf(p, key)
		if (!property) return
		const value = shownValue(state, p, key)
		const shown = status(p, state, key)
		const reason = lockedReason(p, key)
		const text = formatValue(property, value, p.locale) || "—"
		const label = key === TITLE ? [record.prefix, text].filter(Boolean).join(" ") : `${property.label}: ${text}`
		const locked = reason !== undefined || editorOf(property) === "none" || shown._tag === "Pending"
		rows.push({ id: `field:${key}`, label: `${label}${shown._tag === "Pending" ? " · Saving…" : ""}${reason === undefined ? "" : ` · ${p.showLocks ? "🔒 " : ""}${reason}`}`,
			action: locked ? undefined : openField(property, value), shortcut: locked ? undefined : p.shortcuts?.find((s) => s.field === key)?.key })
		if (shown._tag === "Refused") {
			const request = shown.request
			const edit = state.pending.find((e) => e.request === request)
			rows.push({ id: `error:${request}`, label: `${shown.message} · ${formatValue(property, edit?.value, p.locale)}`, danger: true })
			if (!locked && edit?.before !== undefined && sameValue(edit.before, value) && !invalidValue(property, edit.value)) rows.push({ id: `retry:${request}`, label: "Retry", action: { type: "retry", request } })
			rows.push({ id: `dismiss:${request}`, label: "Dismiss", action: { type: "dismiss", request } })
		}
	}
	field(TITLE)
	if (record.note) rows.push({ id: "note", label: record.note })
	if (position) {
		rows.push({ id: "position", label: `${position.index + 1} of ${position.count}` })
		if (position.previous !== null) rows.push({ id: "previous", label: "Previous", shortcut: "k", action: { type: "visit", id: position.previous } })
		if (position.next !== null) rows.push({ id: "next", label: "Next", shortcut: "j", action: { type: "visit", id: position.next } })
	}
	rows.push(...actions(p))
	if (last && canUndo(p, state, last)) rows.push({ id: "undo", label: p.undoToast ? `Updated ${propertyOf(p, last.key)?.label} · Undo` : "Undo", action: { type: "undo", request: last.request } })
	if (p.look !== "compact") rows.push({ id: "panel", label: p.panelLabel ?? "Properties" })
	for (const f of panelOf(p)) if (f.key !== TITLE) field(f.key)
	return { label: p.trail?.join(" / ") || record.id, rows }
}

export const detailShortcut = (p: DetailProps, state: DetailState, key: string) => {
	if (state.draft) return
	const action = detailPane(p, state).rows.find((row) => key === "Mod+Z" ? p.undoKeys !== false && row.id === "undo" : row.shortcut === key)?.action
	return action && scoped(state, action)
}

export const detailStep = (p: DetailProps, state: DetailState, intent: DetailIntent): { state: DetailState; event?: DetailEvents } => {
	const item = p.record.id
	if (p.loading || state.owner !== item || intent.owner !== item || state.serial !== intent.serial) return { state }
	const serial = state.serial + 1
	const pending = prunePending(state.pending, [p.record], p.outcomes, [])
	const closed = { ...state, pending, serial, draft: null }
	if (intent.type === "cancel") return { state: closed }
	const draft = state.draft && status(p, state, state.draft.key)._tag !== "Refused" ? state.draft : null
	if (intent.type === "visit") return !draft && (intent.id === p.position?.next || intent.id === p.position?.previous) ? { state: closed, event: DetailEvents.RequestedOpen({ item: intent.id }) } : { state }
	if (intent.type === "action") return !draft && actions(p).some(({ action }) => action?.type === "action" && action.id === intent.id)
		? { state: closed, event: DetailEvents.RequestedAction({ items: [item], action: intent.id }) } : { state }
	const previous = "request" in intent ? pending.find((e) => e.request === intent.request) : undefined
	if (intent.type === "dismiss") return !draft && previous && status(p, state, previous.key)._tag === "Refused" ? { state: { ...closed, pending: pending.filter((e) => e !== previous) } } : { state }
	const key = intent.type === "open" ? intent.key : intent.type === "undo" ? state.last?.key : previous?.key ?? draft?.key
	if (!key) return { state }
	const field = editable(p, key)
	const shown = status(p, state, key)
	if (!field || shown._tag === "Pending") return { state }
	const before = readValue(p.record, key)
	let value
	let next: DetailState = closed
	if (intent.type === "undo") {
		if (draft || !state.last || state.last.request !== intent.request || !canUndo(p, state, state.last)) return { state }
		value = state.last.before
	} else if (intent.type === "retry") {
		if (draft || shown._tag !== "Refused" || shown.request !== intent.request || previous?.before === undefined || !sameValue(before, previous.before)) return { state }
		value = previous.value
	} else {
		const result = editProperty(field, before, draft, intent, serial, true)
		if (!result) return { state }
		next = { ...closed, pending: intent.type === "open" ? pending.filter((e) => e.key !== key) : pending, draft: result.draft, serial: draft && result.draft && result.value === undefined && !result.label ? state.serial : serial }
		if (result.label) return { state: next, event: DetailEvents.RequestedNewChoice({ key, label: result.label, items: [item] }) }
		value = result.value
	}
	if (value === undefined || sameValue(before, value)) return { state: next }
	if (invalidValue(field, value)) return { state }
	const edit = { item, key, value, before, request: `${state.namespace}.${serial}` }
	return { state: { ...next, last: intent.type === "undo" ? null : edit, pending: [...pending.filter((e) => e.key !== key), edit] }, event: DetailEvents.RequestedEdit(edit) }
}
