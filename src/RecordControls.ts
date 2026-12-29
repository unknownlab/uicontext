import { DataGridEvents as Grid, type DataGridProps, gridLayout, lockedReason, selectRow, titlePropertyOf, type Cell } from "./DataGrid.core.ts"
import { RecordListEvents as List, type RecordListProps, asksMore, createIn, layoutOf } from "./RecordList.core.ts"
import { viewOf, type Item, type Property, type Value } from "./domain/Record.ts"
import { choicesOf, choiceValue, type Edit, editorOf, fieldLocked, formatValue, inputText, invalidValue, parseInput, pickForAll, picksMany, prunePending, readValue, sameValue, shownEdit, TITLE } from "./domain/RecordQuery.ts"
import { calculate, calculationLabels, calculationOf, calculationsFor } from "./domain/Calculation.ts"
import { nextSort, offersOn } from "./grid/Columns.ts"

export type RecordSource = { kind: "grid"; props: DataGridProps } | { kind: "list"; props: RecordListProps }
export interface RecordState {
	readonly collapsed: readonly string[]
	readonly selected: readonly string[]
	readonly anchor: string | null
	readonly pending: readonly Edit[]
	readonly draft: (Cell & { text: string; before: Value }) | null
	readonly askedAt: number
	readonly serial: number
}
export const recordState = (): RecordState => ({ collapsed: [], selected: [], anchor: null, pending: [], draft: null, askedAt: -1, serial: 0 })
export type RecordIntent =
	| { type: "fold" | "open" | "dismiss"; id: string }
	| { type: "select"; id: string; extend?: boolean }
	| { type: "all" | "clear" | "more" | "cancel" }
	| { type: "create"; group?: string }
	| { type: "action"; id: string }
	| { type: "sort" | "hide" | "freeze"; key: string }
	| { type: "column"; key: string; action: string }
	| { type: "resize" | "move"; key: string; delta: -1 | 1 }
	| { type: "calculate"; key: string }
	| { type: "addColumn" }
	| { type: "reorder"; id: string; before: string | null }
	| ({ type: "edit" | "commit" } & Cell)
	| ({ type: "type"; text: string } & Cell)
	| ({ type: "pick"; value: string | null } & Cell)

const projection = (source: RecordSource, state: RecordState) => {
	const grid = source.kind === "grid" ? gridLayout(source.props, state.collapsed) : undefined
	const list = source.kind === "list" ? layoutOf(source.props, state.collapsed) : undefined
	const entries = grid?.entries ?? list?.entries ?? []
	const visible = grid?.visible ?? entries.flatMap((e) => e._tag === "Row" ? [e.item] : [])
	const columns = grid?.columns ?? list?.columns ?? []
	const properties = columns.map((c) => c.property)
	const byId = new Map(visible.map((row) => [row.id, row]))
	const selected = source.props.selectable === false ? [] : state.selected.filter((id) => byId.has(id))
	return { grid, list, entries, visible, byId, properties, selected }
}
const reason = (source: RecordSource, item: Item, field: Property) => source.kind === "grid" ? lockedReason(source.props, item, field.key)
	: item.locked ?? fieldLocked(field) ?? item.cells?.[field.key]?.locked
const matches = (a: Cell | null, b: Cell) => a?.item === b.item && a.key === b.key
export interface RecordStep { state: RecordState; event?: Grid | List }

/** Resolve IDs against the latest snapshot. Never commit a stale draft over a refreshed value.
 * The owner supplies a unique per-mount namespace, not a row number or a render counter. */
export const recordStep = (source: RecordSource, state: RecordState, action: RecordIntent, namespace: string): RecordStep => {
	const props = source.props
	const { grid, list, entries, visible, byId, properties, selected } = projection(source, state)
	const pending = prunePending(state.pending, props.records, props.outcomes, action.type === "dismiss" ? [action.id] : [])
	const next = { ...state, pending, selected }
	const stay = { state: next }
	if (action.type === "cancel") return { state: { ...next, draft: null } }
	if (action.type === "clear") return { state: { ...next, selected: [], anchor: null } }
	if (props.loading) return stay
	const view = viewOf(props.view, grid ? "table" : "list")
	switch (action.type) {
		case "dismiss": return stay
		case "fold": {
			const id = action.id
			if (!entries.some((e) => e._tag === "Group" ? e.group.value === id : `r:${e.item.id}` === id)) return stay
			const collapsed = next.collapsed.includes(id) ? next.collapsed.filter((v) => v !== id) : [...next.collapsed, id]
			return { state: { ...next, collapsed, draft: null } }
		}
		case "open": return byId.has(action.id) && (source.kind === "list" || source.props.openable) ? { state: next, event: Grid.RequestedOpen({ item: action.id }) } : stay
		case "all": return props.selectable === false ? stay : { state: { ...next, selected: visible.map((r) => r.id) } }
		case "select": {
			if (!byId.has(action.id) || props.selectable === false) return stay
			const id = action.id
			if (grid) {
				const result = selectRow(grid, selected, state.anchor, id, !!action.extend)
				return { state: { ...next, ...result, selected: result.selected.filter((id) => byId.has(id)) } }
			}
			return { state: { ...next, anchor: id, selected: selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id] } }
		}
		case "more": return source.kind === "list" && asksMore(source.props, next.askedAt) ? { state: { ...next, askedAt: props.records.length }, event: List.RequestedMore() } : stay
		case "reorder": return source.kind === "list" && source.props.reorderable && !view.sort.length && byId.has(action.id) && action.before !== action.id && (action.before === null || byId.has(action.before))
			? { state: next, event: List.RequestedReorder({ item: action.id, before: action.before }) } : stay
		case "create": {
			if (!props.create && !(source.kind === "list" && !props.records.length && source.props.empty?.create)) return stay
			if (action.group !== undefined && !entries.some((e) => e._tag === "Group" && e.group.value === action.group)) return stay
			return { state: next, event: list ? createIn(list, action.group) : Grid.RequestedCreate(action.group === undefined ? {} : { group: action.group }) }
		}
		case "action": return selected.length && props.actions?.some((a) => a.id === action.id) ? { state: next, event: Grid.RequestedAction({ items: selected, action: action.id }) } : stay
		case "addColumn": return source.kind === "grid" && source.props.addColumn ? { state: next, event: Grid.RequestedAddColumn() } : stay
		case "column": return source.kind === "grid" && properties.some((p) => p.key === action.key) && source.props.columnActions?.some((a) => a.id === action.action && offersOn(a, action.key))
			? { state: next, event: Grid.RequestedColumnAction({ key: action.key, action: action.action }) } : stay
		case "calculate": case "resize": case "move": {
			if (source.kind !== "grid" || !grid) return stay
			const props = source.props
			const key = action.key
			const column = grid.columns.find((c) => c.key === key)
			if (!column) return stay
			if (action.type === "calculate") {
				if (!props.calculate) return stay
				const choices = calculationsFor(column.property)
				const current = calculationOf(view.calculations, column.property)
				const calculation = choices[current ? choices.indexOf(current) + 1 : 0]
				const calculations = { ...view.calculations }
				if (calculation) calculations[key] = calculation
				else delete calculations[key]
				return { state: next, event: Grid.RequestedView({ view: { ...view, calculations } }) }
			}
			if (action.type === "resize") {
				if (!props.resizable) return stay
				const widths = { ...view.widths, [key]: Math.max(80, Math.min(800, column.width + action.delta * 24)) }
				return { state: next, event: Grid.RequestedView({ view: { ...view, widths } }) }
			}
			const order = grid.cells.slice(1)
			const at = order.indexOf(key)
			if (!props.movable || at < 0 || !order[at + action.delta]) return stay
			order.splice(at, 1)
			order.splice(at + action.delta, 0, key)
			return { state: next, event: Grid.RequestedView({ view: { ...view, order } }) }
		}
		case "sort": case "hide": case "freeze": {
			const key = action.key
			const index = properties.findIndex((f) => f.key === key)
			if (index < 0 && key !== TITLE && !props.fields.some((p) => p.key === key)) return stay
			if (action.type === "sort") return { state: next, event: Grid.RequestedView({ view: { ...view, sort: nextSort(view.sort, key, false) } }) }
			if (source.kind !== "grid" || key === TITLE) return stay
			if (action.type === "freeze") return source.props.freezable && index > 0 ? { state: next, event: Grid.RequestedView({ view: { ...view, frozen: view.frozen === index ? 0 : index } }) } : stay
			const hidden = view.hidden.includes(key) ? view.hidden.filter((k) => k !== key) : [...view.hidden, key]
			return source.props.hideable ? { state: next, event: Grid.RequestedView({ view: { ...view, hidden } }) } : stay
		}
	}
	if (!("item" in action)) return stay
	const item = byId.get(action.item)
	const field = properties.find((f) => f.key === action.key)
	if (!item || !field || reason(source, item, field) !== undefined || editorOf(field) === "none") return stay
	const key = field.key
	const before = readValue(item, key)
	const cell = { item: item.id, key }
	const shown = shownEdit(pending, props.outcomes, item, key)
	if (shown._tag === "Pending") return stay
	const kind = editorOf(field)
	let value: Value
	if (action.type === "edit") {
		if (kind !== "toggle") return { state: { ...next, draft: { ...cell, text: inputText(before), before } } }
		value = before !== true
	} else {
		const draft = next.draft
		if (!draft || !matches(draft, cell) || !sameValue(before, draft.before)) return stay
		if (action.type === "type") return kind === "input" ? { state: { ...next, draft: { ...draft, text: action.text } } } : stay
		if (action.type === "pick") {
			if (kind !== "menu" || (action.value !== null && !choicesOf(field).some((o) => o.value === action.value))) return stay
			value = picksMany(field) ? pickForAll([item], field, action.value)[0]?.value ?? before : action.value === null ? null : choiceValue(field, action.value)
		} else {
			if (kind !== "input") return stay
			value = parseInput(field, draft.text)
		}
	}
	if (invalidValue(field, value)) return stay
	if (sameValue(value, before)) return { state: { ...next, draft: null } }
	const serial = state.serial + 1
	const edit = { ...cell, request: `${namespace}:${serial}`, before, value }
	return { state: { ...next, serial, draft: null, pending: [...pending, edit] }, event: Grid.RequestedEdit(edit) }
}

export interface RecordControl {
	readonly id: string
	readonly label: string
	readonly row?: string
	readonly width?: number
	readonly action?: RecordIntent
	readonly input?: { cell: Cell; value: string; error?: string | undefined }
}
export const recordControls = (source: RecordSource, state: RecordState) => {
	const props = source.props
	const { grid, list, entries, properties, selected, byId } = projection(source, state)
	const controls: RecordControl[] = []
	const add = (id: string, label: string, action: RecordIntent) => controls.push({ id, label, action })
	const note = (id: string, label: string) => controls.push({ id, label })
	if (props.notice) note("notice", props.notice)
	if (props.loading) { note("loading", "Loading…"); return controls }
	const draft = state.draft
	if (draft) {
		const item = byId.get(draft.item)
		const field = properties.find((p) => p.key === draft.key)
		if (!item || !field || !sameValue(readValue(item, draft.key), draft.before)) note("changed", "This record changed. Reopen it before editing.")
		else {
			const locked = reason(source, item, field)
			const cell = { item: draft.item, key: draft.key }
			if (locked !== undefined) note("locked", locked)
			else if (editorOf(field) === "input") {
				const error = invalidValue(field, parseInput(field, draft.text))
				controls.push({ id: "draft", label: `${item.title} · ${field.label}`, input: { value: draft.text, cell, error } })
				if (!error) add("save", "Save", { type: "commit", ...cell })
			} else {
				note("editing", `${item.title} · ${field.label}`)
				for (const option of choicesOf(field)) add(`pick:${option.value}`, option.label, { type: "pick", ...cell, value: option.value })
				if (!invalidValue(field, null)) add("unset", "Clear", { type: "pick", ...cell, value: null })
			}
		}
		add("cancel", "Cancel", { type: "cancel" })
		return controls
	}
	if (!entries.length) note("empty", [props.empty?.title ?? "No records", props.empty?.hint].filter(Boolean).join(" · "))
	const create = props.create ?? (source.kind === "list" && !props.records.length ? source.props.empty?.create : undefined)
	if (create) add("create", create, { type: "create" })
	if (props.selectable !== false && byId.size) add("all", "Select all", { type: "all" })
	if (selected.length) {
		add("clear", `Clear selection (${selected.length})`, { type: "clear" })
		for (const a of props.actions ?? []) add(`action:${a.id}`, a.label, { type: "action", id: a.id })
	}
	const view = viewOf(props.view, grid ? "table" : "list")
	for (const p of grid ? properties : [titlePropertyOf(props), ...properties]) {
		const direction = view.sort.find((s) => s.key === p.key)?.direction
		add(`sort:${p.key}`, `Sort: ${p.label}${direction ? direction === "asc" ? " ↑" : " ↓" : ""}`, { type: "sort", key: p.key })
		if (source.kind !== "grid") continue
		if (source.props.calculate && grid) {
			const current = calculationOf(view.calculations, p)
			const value = current ? `${calculationLabels[current].short}: ${calculate(current, p, grid.order, props.locale) ?? "—"}` : "Calculate"
			add(`calc:${p.key}`, `${p.label} · ${value}`, { type: "calculate", key: p.key })
		}
		for (const delta of [-1, 1] as const) {
			if (source.props.resizable) add(`size:${delta}:${p.key}`, `${p.label} ${delta < 0 ? "−" : "+"}`, { type: "resize", key: p.key, delta })
			if (source.props.movable && p.key !== TITLE && properties[properties.indexOf(p) + delta] && properties.indexOf(p) + delta > 0) add(`move:${delta}:${p.key}`, `${p.label} ${delta < 0 ? "←" : "→"}`, { type: "move", key: p.key, delta })
		}
		if (source.props.freezable && p.key !== TITLE) add(`freeze:${p.key}`, `Freeze through ${p.label}`, { type: "freeze", key: p.key })
		for (const a of source.props.columnActions ?? []) if (offersOn(a, p.key)) add(`column:${JSON.stringify([p.key, a.id])}`, `${a.label}: ${p.label}`, { type: "column", key: p.key, action: a.id })
	}
	if (source.kind === "grid") {
		if (source.props.droppedNotice) note("dropped", source.props.droppedNotice)
		if (source.props.readOnly) note("readonly", source.props.readOnly)
		if (source.props.addColumn) add("addColumn", source.props.addColumn, { type: "addColumn" })
		if (source.props.hideable) for (const f of props.fields) add(`hide:${f.key}`, `${view.hidden.includes(f.key) ? "Show" : "Hide"} ${f.label}`, { type: "hide", key: f.key })
	}
	for (const entry of entries) {
		if (entry._tag === "Group") {
			const { value, label, items } = entry.group
			add(`group:${value}`, `${entry.collapsed ? "▸" : "▾"} ${label} (${items.length})`, { type: "fold", id: value })
			if (props.create) add(`create:${value}`, `${props.create} · ${label}`, { type: "create", group: value })
			continue
		}
		const item = entry.item
		const id = item.id
		const nested = grid?.nested?.get(id) ?? entry
		if ("children" in nested && nested.children) add(`fold:${id}`, `${nested.folded ? "▸" : "▾"} ${item.title} (${nested.children})`, { type: "fold", id: `r:${id}` })
		if (props.selectable !== false) controls.push({ row: id, width: 58, id: `select:${id}`, label: selected.includes(id) ? "☑" : "☐", action: { type: "select", id } })
		if (source.kind === "list" || source.props.openable) controls.push({ row: id, width: grid ? 76 : 220, id: `open:${id}`, label: grid ? "Open" : item.title, action: { type: "open", id } })
		// Keep all cells contiguous. An intervening action would split one keyed Fabric
		// row in two and move the following fields to another keyboard row.
		const refusals: RecordControl[] = []
		for (const field of properties) {
			const key = field.key
			const shown = shownEdit(state.pending, props.outcomes, item, key)
			const value = shown._tag === "Pending" ? shown.value : readValue(item, key)
			const label = `${field.label}: ${formatValue(field, value, props.locale)}${shown._tag === "Pending" ? " …" : ""}`
			const locked = reason(source, item, field)
			const cell = `cell:${JSON.stringify([id, key])}`
			const size = grid?.columns.find((c) => c.key === key)?.width ?? list?.columns.find((c) => c.property.key === key)?.column.width ?? 160
			const base = { row: id, width: size, id: cell }
			if (locked !== undefined || shown._tag === "Pending" || editorOf(field) === "none") controls.push({ ...base, label: locked && key !== TITLE ? `${label} · ${locked}` : label })
			else controls.push({ ...base, label, action: { type: "edit", item: id, key } })
			if (shown._tag === "Refused") refusals.push({ id: `refused:${shown.request}`, label: `${shown.message} · Dismiss`, action: { type: "dismiss", id: shown.request } })
		}
		controls.push(...refusals)
		if (source.kind === "list" && source.props.reorderable && !view.sort.length && list) {
			const at = list.rows.indexOf(id)
			const previous = list.rows[at - 1]
			if (previous) add(`up:${id}`, `↑ ${item.title}`, { type: "reorder", id, before: previous })
			if (at + 1 < list.rows.length) add(`down:${id}`, `↓ ${item.title}`, { type: "reorder", id, before: list.rows[at + 2] ?? null })
		}
	}
	if (source.kind === "list" && asksMore(source.props, state.askedAt)) add("more", "Show more", { type: "more" })
	return controls
}
