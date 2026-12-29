import { Component, UiSchema } from "effect/ui"
import { Schema } from "effect"
import { formatNumber } from "./domain/Format.ts"
import { localeSource } from "./locale/key.ts"
import { countLabel, labels, localeRead } from "./locale/labels.ts"
import { transferListLabels } from "./locale/en/transferList.ts"
import { themeSource } from "./theme/key.ts"
import { Typeahead, typeTo } from "./Typeahead.core.ts"

const { t } = labels(transferListLabels)

export const TransferItem = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	/** a quieter second line: what a permission allows, a column's field */
	description: Schema.optional(Schema.String),
	/** can't be moved, as a column that must always show */
	disabled: Schema.optional(Schema.Boolean),
})
export type TransferItem = typeof TransferItem.Type

export const TransferListProps = /* @__PURE__ */ Schema.Struct({
	/** Every item, in the order the available list shows them. */
	items: Schema.Array(TransferItem),
	/** The chosen items' ids, in their order. The caller keeps them. */
	chosen: Schema.Array(Schema.String),
	/** The two lists' titles: "Available" and "Selected" by default. */
	titles: Schema.optional(Schema.Tuple([Schema.String, Schema.String])),
	/** A search box over each list; on by default. */
	searchable: Schema.optional(Schema.Boolean),
	/** Starts the ids inside it, unique on the page; "transfer" by default. */
	id: Schema.optional(Schema.String),
	locale: Schema.optional(Schema.String),
})
export type TransferListProps = typeof TransferListProps.Type

export const TransferListEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** The chosen items asked for, in order: store them and pass them back as `chosen`. */
	RequestedChange: { chosen: Schema.Array(Schema.String) },
})

const Side = /* @__PURE__ */ Schema.Literals(["available", "chosen"])
export type Side = typeof Side.Type

export const TransferListMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	ClickedItem: { side: Side, id: Schema.String, shift: Schema.Boolean },
	Refreshed: {},
	ClickedSelectAll: { side: Side },
	ClickedMove: { from: Side, all: Schema.Boolean, id: Schema.optional(Schema.String), single: Schema.optional(Schema.Boolean) },
	UpdatedQuery: { side: Side, query: Schema.String },
	FocusedItem: { side: Side, id: Schema.String },
	BlurredItem: { side: Side, id: Schema.String },
	PressedKey: { side: Side, id: Schema.String, key: Schema.String, shift: Schema.Boolean, mod: Schema.Boolean },
	PausedTyping: {},
})

const Ticks = /* @__PURE__ */ Schema.Struct({ available: Schema.Array(Schema.String), chosen: Schema.Array(Schema.String) })

/** The items on one side, in order, and those that match its search. */
export const sideOf = (items: ReadonlyArray<TransferItem>, chosen: ReadonlyArray<string>, side: Side, query = ""): ReadonlyArray<TransferItem> => {
	if (side === "available") {
		const picked = new Set(chosen)
		return matches(items.filter((item) => !picked.has(item.id)), query)
	}
	const byId = new Map(items.map((item) => [item.id, item]))
	return matches(chosen.flatMap((id) => byId.get(id) ?? []), query)
}

const matches = (list: readonly TransferItem[], query: string) => {
	const words = query.trim().toLowerCase()
	return words === "" ? list : list.filter((item) => item.label.toLowerCase().includes(words) || (item.description?.toLowerCase().includes(words) ?? false))
}

/** `chosen` after moving `ids` from one side to the other: new ones join the end, in the order given. */
export const moved = (chosen: ReadonlyArray<string>, ids: ReadonlyArray<string>, from: Side): ReadonlyArray<string> => {
	if (from === "available") return [...new Set([...chosen, ...ids])]
	const remove = new Set(ids)
	return chosen.filter((id) => !remove.has(id))
}

/** Hidden ticks survive filtering. Only visible, unlocked rows can move. */
export const transferPanel = (props: TransferListProps, side: Side, query: string, ticks: readonly string[]) => {
	const all = sideOf(props.items, props.chosen, side)
	const shown = props.searchable === false ? all : matches(all, query)
	const eligible = new Set(all.filter((item) => !item.disabled).map((item) => item.id))
	const ticked = ticks.filter((id) => eligible.has(id))
	const movable = new Set(shown.filter((item) => !item.disabled).map((item) => item.id))
	const selected = ticked.filter((id) => movable.has(id))
	const checked = new Set(ticked)
	const allState = selected.length === 0 ? "false" : selected.length === movable.size ? "true" : "mixed"
	const toggleAll = () => allState === "true" ? ticked.filter((id) => !movable.has(id)) : [...new Set([...ticked, ...movable])]
	const toggle = (id: string, anchor?: string | null) => {
		if (!movable.has(id)) return ticked
		if (anchor != null && movable.has(anchor)) {
			const ids = [...movable]
			const a = ids.indexOf(anchor)
			const b = ids.indexOf(id)
			return [...new Set([...ticked, ...ids.slice(Math.min(a, b), Math.max(a, b) + 1)])]
		}
		return checked.has(id) ? ticked.filter((x) => x !== id) : [...ticked, id]
	}
	return { all, shown, movable, ticked, checked, selected, allState, toggleAll, toggle } as const
}

export const transferLabels = (owner: object, props: TransferListProps, side: Side) => {
	const titles = props.titles ?? [t(owner, "transferList.available"), t(owner, "transferList.chosen")]
	const title = side === "available" ? titles[0] : titles[1]
	const to = side === "available" ? titles[1] : titles[0]
	const locale = props.locale ?? localeRead(owner)?.locale
	return { title, to, select: t(owner, "transferList.selectAll", { title }), search: t(owner, "transferList.search", { title }),
		placeholder: t(owner, "transferList.searchPlaceholder"), move: t(owner, "transferList.move", { title: to }), moveAll: t(owner, "transferList.moveAll", { title: to }),
		empty: (total: number) => t(owner, total === 0 ? "transferList.empty" : "transferList.noMatches"),
		count: (n: number, total: number) => n > 0 ? t(owner, "transferList.ticked", { n: formatNumber(n, locale), total: formatNumber(total, locale) }) : countLabel(owner, total, "item", locale) }
}

const definition = /* @__PURE__ */ Component.define({
	name: "TransferList",
	props: TransferListProps,
	model: Schema.Struct({
		ticked: Ticks,
		queries: Schema.Struct({ available: Schema.String, chosen: Schema.String }),
		focus: Schema.Struct({ available: Schema.NullOr(Schema.String), chosen: Schema.NullOr(Schema.String) }),
		anchor: Schema.NullOr(Schema.String),
		said: Schema.String,
		pending: Schema.NullOr(Schema.Struct({ side: Side, ids: Schema.Array(Schema.String), origin: Schema.NullOr(Schema.String), next: Schema.NullOr(Schema.String) })),
		restore: Schema.NullOr(Schema.Struct({ side: Side, id: Schema.String })),
		typeahead: Typeahead.State,
	}),
	message: TransferListMessage,
	events: TransferListEvents,
	reads: { locale: localeSource, theme: themeSource },
})

export const TransferListLogic = /* @__PURE__ */ definition.logic({
	onPropsChange: (p, before) => p.chosen !== before.chosen || p.items !== before.items || p.searchable !== before.searchable ? TransferListMessage.Refreshed() : undefined,
	init: () => ({ ticked: { available: [], chosen: [] }, queries: { available: "", chosen: "" }, focus: { available: null, chosen: null }, anchor: null, said: "", pending: null, restore: null, typeahead: Typeahead.initial }),
	update: {
		Refreshed: ($) => {
			const { pending, queries, ticked } = $.model
			const panel = (side: Side) => transferPanel($.props, side, queries[side], ticked[side])
			const clean = { available: panel("available").ticked, chosen: panel("chosen").ticked }
			const step = $.evolve({ ticked: clean, restore: null })
			if (!pending) return step
			// An emitted request is not a successful write. Keep ticks and focus until the owner applies it.
			const { side, ids, origin } = pending
			const chosen = new Set($.props.chosen)
			const accepted = ids.filter((id) => chosen.has(id) === (side === "available"))
			if (!accepted.length) return step
			const title = transferLabels($, $.props, side).to
			const said = t($, "transferList.moved", { count: countLabel($, accepted.length, "item", $.props.locale), title })
			const done = step.evolve({ pending: null, said })
			if (origin === null || !accepted.includes(origin) || $.model.focus[side] !== origin) return done
			const shown = panel(side).shown
			const id = shown.find((item) => item.id === pending.next)?.id ?? shown.at(-1)?.id
			return id === undefined ? done : done.evolve({ focus: { ...$.model.focus, [side]: id }, restore: { side, id } })
		},
		ClickedItem: ($, { side, id, shift }) => {
			const panel = transferPanel($.props, side, $.model.queries[side], $.model.ticked[side])
			if (!panel.movable.has(id)) return $.model
			const next = panel.toggle(id, shift ? $.model.anchor : null)
			return $.evolve({ ticked: { ...$.model.ticked, [side]: next }, anchor: id, focus: { ...$.model.focus, [side]: id } })
		},
		ClickedSelectAll: ($, { side }) => {
			const panel = transferPanel($.props, side, $.model.queries[side], $.model.ticked[side])
			return $.evolve({ ticked: { ...$.model.ticked, [side]: panel.toggleAll() } })
		},
		ClickedMove: ($, { from, all, id, single }) => {
			const { shown, selected, movable } = transferPanel($.props, from, $.model.queries[from], $.model.ticked[from])
			const at = shown.findIndex((item) => item.id === id)
			if (id !== undefined && at < 0) return $.model
			const ids = all ? [...movable] : id !== undefined && (single || !selected.length) ? movable.has(id) ? [id] : [] : selected
			if (!ids.length) return $.model
			const moving = new Set(ids)
			const next = shown.slice(at + 1).find((item) => !moving.has(item.id))?.id ?? null
			return $.evolve({ pending: { side: from, ids, origin: single ? null : id ?? null, next }, said: "" })
				.emit(TransferListEvents.RequestedChange({ chosen: moved($.props.chosen, ids, from) }))
		},
		UpdatedQuery: ($, { side, query }) => $.evolve({ queries: { ...$.model.queries, [side]: query } }),
		PausedTyping: ($) => $.evolve({ typeahead: Typeahead.reset($.model.typeahead) }),
		FocusedItem: ($, { side, id }) => ($.model.focus[side] === id ? $.model : $.evolve({ focus: { ...$.model.focus, [side]: id } })),
		BlurredItem: ($, { side, id }) => {
			const pending = $.model.pending
			return pending?.side === side && pending.origin === id ? $.evolve({ pending: { ...pending, origin: null } }) : $.model
		},
		PressedKey: ($, { side, id, key, shift, mod }) => {
			const { shown, movable } = transferPanel($.props, side, $.model.queries[side], $.model.ticked[side])
			const at = shown.findIndex((i) => i.id === id)
			if (at < 0) return $.model
			const go = (index: number) => {
				const target = shown[Math.max(0, Math.min(shown.length - 1, index))]
				if (target === undefined || target.id === id) return $.model
				const step = $.evolve({ focus: { ...$.model.focus, [side]: target.id } })
				// Shift+Up and Shift+Down tick as they go
				if (!shift || target.disabled === true) return step
				const ticked = $.model.ticked[side]
				return step.evolve({ ticked: { ...$.model.ticked, [side]: ticked.includes(target.id) ? ticked : [...ticked, target.id] } })
			}
			if (mod && key.toLowerCase() === "a") {
				return $.evolve({ ticked: { ...$.model.ticked, [side]: [...new Set([...$.model.ticked[side], ...movable])] } })
			}
			// type to jump: the next item that starts with what's been typed; a space mid-word is part of it
			if (!mod && key.length === 1 && (key !== " " || Typeahead.isTyping($.model.typeahead))) {
				const { state, hit } = typeTo($.model.typeahead, key, shown, at, (i) => ({ label: i.label, disabled: i.disabled }))
				const step = $.evolve({ typeahead: state }).run(Typeahead.waitReset(TransferListMessage.PausedTyping))
				return hit === undefined || hit.id === id ? step : step.evolve({ focus: { ...$.model.focus, [side]: hit.id } })
			}
			switch (key) {
				case "ArrowDown":
					return go(at + 1)
				case "ArrowUp":
					return go(at - 1)
				case "Home":
					return go(0)
				case "End":
					return go(shown.length - 1)
				default:
					return $.model
			}
		},
	},
})
