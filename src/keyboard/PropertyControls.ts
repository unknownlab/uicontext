import { choiceDigits, digitPick, newChoiceItem } from "../ChoicePicker.core.ts"
import { type DatePickerProps, isPlainDay } from "../DatePicker.core.ts"
import { deviceToday, isIsoDate } from "../dates/DateMath.ts"
import { Schema } from "effect"
import { type Property, PropertyKind, Value } from "../domain/Record.ts"
import { editorOf, inputText, invalidValue, parseInput, picksMany, sameValue, TITLE } from "../domain/RecordQuery.ts"
import { foundItems, NONE, pickerItems, pickerName, pickerOf, pickerValue, PropertyPickersEvents, type PropertyPickersProps } from "../PropertyPickers.core.ts"

const PropertyDraft = /* @__PURE__ */ Schema.Struct({ key: Schema.String, kind: PropertyKind, before: Value, text: Schema.String, month: Schema.NullOr(Schema.String), session: Schema.Int })
export type PropertyDraft = typeof PropertyDraft.Type
/** Stable record or form ID. Replace the state when switching owners. */
export const PropertyState = /* @__PURE__ */ Schema.Struct({ owner: Schema.String, serial: Schema.Int, draft: Schema.NullOr(PropertyDraft) })
export type PropertyState = typeof PropertyState.Type
export const propertyState = (owner: string): PropertyState => ({ owner, serial: 0, draft: null })
export const scopeFields = { owner: Schema.String, serial: Schema.Int }
export const PropertyIntent = /* @__PURE__ */ Schema.Union([
	Schema.Struct({ ...scopeFields, type: Schema.Literal("open"), key: Schema.String, kind: PropertyKind, before: Value }),
	Schema.Struct({ ...scopeFields, type: Schema.Literals(["cancel", "save"]) }),
	Schema.Struct({ ...scopeFields, type: Schema.Literal("type"), text: Schema.String }),
	Schema.Struct({ ...scopeFields, type: Schema.Literal("choice"), value: Schema.String }),
	Schema.Struct({ ...scopeFields, type: Schema.Literal("create"), label: Schema.String }),
	Schema.Struct({ ...scopeFields, type: Schema.Literal("date"), value: Schema.NullOr(Schema.String) }),
	Schema.Struct({ ...scopeFields, type: Schema.Literal("month"), month: Schema.String }),
])
export type PropertyIntent = typeof PropertyIntent.Type
export type Unscoped<A> = A extends unknown ? Omit<A, keyof typeof scopeFields> : never
export type PropertyCommand = Unscoped<PropertyIntent>
export type Scoped<A> = A & { owner: string; serial: number }
export const scoped = <A>(state: PropertyState, command: A): Scoped<A> => ({ ...command, owner: state.owner, serial: state.serial })
export const openField = (field: Property, before: Value): PropertyCommand => ({ type: "open", key: field.key, kind: field.kind, before })
export interface PaneRow<A> {
	id: string
	label: string
	action?: A | undefined
	shortcut?: string | undefined
	danger?: boolean | undefined
}
export interface PropertyPane<A> {
	label: string
	rows: PaneRow<A>[]
	chips?: boolean
	menu?: boolean
	input?: { value: string; error?: string | undefined; submit?: A | undefined }
	calendar?: { props: DatePickerProps; draft: PropertyDraft }
}
const parsed = (field: Property, draft: PropertyDraft) => field.key === TITLE ? draft.text.trim() : parseInput(field, draft.text)
const problem = (field: Property, value: Value) => field.key === TITLE && value === "" ? "Enter a title" : invalidValue(field, value)
const begin = (field: Property, before: Value, session: number): PropertyDraft => ({
	key: field.key, kind: field.kind, before, session, month: null, text: editorOf(field) === "menu" ? "" : inputText(before),
})

/** Resolve against the latest snapshot. A conflict keeps the text available for recovery. */
export const editProperty = (field: Property, current: Value, draft: PropertyDraft | null, command: PropertyCommand, session: number, create: boolean):
	{ draft: PropertyDraft | null; value?: Value; label?: string } | undefined => {
	const mode = editorOf(field)
	if (command.type === "open") {
		if (draft || field.kind !== command.kind || !sameValue(current, command.before) || mode === "none") return
		return mode === "toggle" ? { draft: null, value: current !== true } : { draft: begin(field, current, session) }
	}
	if (!draft || draft.kind !== field.kind || draft.key !== field.key || !sameValue(current, draft.before)) return
	if (field.kind === "date" && isPlainDay(current)) {
		if (command.type === "month" && isIsoDate(command.month)) return { draft: { ...draft, month: command.month } }
		if (command.type === "date" && (command.value === null || isIsoDate(command.value))) return { draft: null, value: command.value }
	}
	if (mode === "menu") {
		const keep = picksMany(field)
		if (command.type === "create" && create && newChoiceItem(field, draft.text)[0]?.label === command.label) return { draft: keep ? { ...draft, text: "" } : null, label: command.label }
		const choice = command.type === "choice" ? command.value : command.type === "type" ? digitPick(pickerItems(field, current), NONE, draft.text, command.text) : undefined
		if (choice !== undefined) {
			const value = pickerValue(field, current, choice)
			if (value !== undefined && !invalidValue(field, value)) return { draft: keep ? begin(field, value, draft.session) : null, value }
			return
		}
	}
	if (command.type === "type") return { draft: { ...draft, text: command.text } }
	if (command.type === "save" && mode === "input" && !(field.kind === "date" && isPlainDay(current))) {
		const value = parsed(field, draft)
		if (!problem(field, value)) return { draft: null, value }
	}
}

export const editorPane = (props: Pick<PropertyPickersProps, "today" | "locale">, draft: PropertyDraft, field: Property | undefined, current: Value, create: boolean): PropertyPane<PropertyCommand> => {
	const label = field?.label ?? draft.key
	const cancel: PaneRow<PropertyCommand> = { id: "cancel", label: "Cancel", action: { type: "cancel" } }
	if (!field || field.kind !== draft.kind || !sameValue(current, draft.before)) return { label, rows: [
		{ id: "conflict", label: `Field changed or unavailable · Draft: ${draft.text}`, danger: true }, cancel,
	] }
	if (field.kind === "date" && isPlainDay(current)) return { label, calendar: { draft, props: { label, value: current,
		today: props.today ?? deviceToday(), locale: props.locale, presets: field.presets, openedFrom: field.key } }, rows: [cancel] }
	if (editorOf(field) === "menu") {
		const all = pickerItems(field, current)
		const digits = choiceDigits(all, NONE)
		const rows: PaneRow<PropertyCommand>[] = foundItems(all, draft.text).map((item) => ({ id: `choice:${item.value}`,
			label: [item.checked ? "✓" : "", draft.text ? "" : digits.get(item.value), item.label].filter(Boolean).join(" "), action: { type: "choice", value: item.value } }))
		if (create) for (const item of newChoiceItem(field, draft.text)) rows.push({ id: "create", label: `${item.create} ${item.label}`, action: { type: "create", label: item.label } })
		const submit = rows[0]?.action
		if (!rows.length) rows.push({ id: "empty", label: "No matches" })
		rows.push({ ...cancel, label: picksMany(field) ? "Done" : "Cancel" })
		return { label, menu: true, input: { value: draft.text, submit }, rows }
	}
	const error = problem(field, parsed(field, draft))
	const submit = error ? undefined : { type: "save" as const }
	return { label, input: { value: draft.text, error, submit }, rows: [{ id: "save", label: "Save", action: submit }, cancel] }
}

const available = (p: PropertyPickersProps, key: string) => p.disabled ? undefined : p.fields.find((field) => field.key === key && pickerOf(field) !== "none")
export const pickerPane = (p: PropertyPickersProps, state: PropertyState): PropertyPane<PropertyCommand> => {
	const draft = state.draft
	if (draft) return editorPane(p, draft, available(p, draft.key), p.values[draft.key] ?? null, false)
	return { label: p.label, chips: p.look !== "rows", rows: p.fields.map((field) => ({ id: `field:${field.key}`, label: pickerName(p, field, "None", p.locale),
		shortcut: p.shortcuts?.find((s) => s.field === field.key)?.key, action: !p.disabled && pickerOf(field) !== "none" ? openField(field, p.values[field.key] ?? null) : undefined })) }
}
export const propertyShortcut = (p: PropertyPickersProps, state: PropertyState, key: string) => {
	const action = pickerPane(p, state).rows.find((row) => row.shortcut === key)?.action
	return action && scoped(state, action)
}
export const propertyStep = (p: PropertyPickersProps, state: PropertyState, intent: PropertyIntent): { state: PropertyState; event?: typeof PropertyPickersEvents.Type } => {
	if (state.owner !== intent.owner || state.serial !== intent.serial) return { state }
	const serial = state.serial + 1
	if (intent.type === "cancel") return { state: { ...state, serial, draft: null } }
	const key = intent.type === "open" ? intent.key : state.draft?.key
	const field = key === undefined ? undefined : available(p, key)
	if (!field) return { state }
	const current = p.values[field.key] ?? null
	const result = editProperty(field, current, state.draft, intent, serial, false)
	if (!result) return { state }
	const changed = result.value !== undefined && !sameValue(result.value, current)
	const next = { ...state, serial: result.draft === null || changed || !state.draft ? serial : state.serial, draft: result.draft }
	return changed && result.value !== undefined ? { state: next, event: PropertyPickersEvents.RequestedChange({ key: field.key, value: result.value }) } : { state: next }
}
