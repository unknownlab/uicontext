import { Component, UiSchema } from "effect/ui"
import { directionSource, inlineKey, readingDirection } from "./direction/key.ts"
import { localeSource } from "./locale/key.ts"
import { themeSource } from "./theme/key.ts"
import { Schema } from "effect"
export const OrgPerson = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	name: Schema.String,
	title: Schema.String,
	/** Who they report to; null at the top. */
	manager: Schema.NullOr(Schema.String),
	team: Schema.optional(Schema.String),
	/** A small note under the title: a place, "On leave", "Hiring". */
	note: Schema.optional(Schema.String),
	/** A role not filled yet: drawn dashed. */
	open: Schema.optional(Schema.Boolean),
})
export type OrgPerson = typeof OrgPerson.Type

/** Each manager's direct reports, in the order given; the tops under null. */
export const reportsOf = (people: ReadonlyArray<OrgPerson>): ReadonlyMap<string | null, ReadonlyArray<OrgPerson>> => {
	const ids = new Set(people.map((p) => p.id))
	const out = new Map<string | null, Array<OrgPerson>>()
	for (const p of people) {
		// a manager who isn't in the list puts the person at the top
		const m = p.manager !== null && ids.has(p.manager) ? p.manager : null
		out.set(m, [...(out.get(m) ?? []), p])
	}
	return out
}

/** The managers above a person, from the top down, not counting them. */
export const chainTo = (people: ReadonlyArray<OrgPerson>, id: string): ReadonlyArray<string> => {
	const byId = new Map(people.map((p) => [p.id, p]))
	const out: Array<string> = []
	for (let at = byId.get(id)?.manager ?? null; at !== null && byId.has(at) && !out.includes(at); at = byId.get(at)!.manager) out.unshift(at)
	return out
}

/** Everyone under a person, at any depth. */
export const countUnder = (tree: ReadonlyMap<string | null, ReadonlyArray<OrgPerson>>, id: string): number =>
	(tree.get(id) ?? []).reduce((n, p) => n + 1 + countUnder(tree, p.id), 0)

export const OrgChartProps = /* @__PURE__ */ Schema.Struct({
	/** What the chart is: "Birchwood". */
	label: Schema.String,
	people: Schema.Array(OrgPerson),
	/** Levels shown at the start: 1 shows the top alone; 2 by default. */
	depth: Schema.optional(Schema.Number),
	/** A person to start on, opened to and picked. */
	value: Schema.optional(Schema.NullOr(Schema.String)),
	/** Starts the ids inside it, unique on the page; "org" by default. */
	id: Schema.optional(Schema.String),
	/** For counts; the browser's by default. */
	locale: Schema.optional(Schema.String),
})
export type OrgChartProps = typeof OrgChartProps.Type

export const OrgChartEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** A person was picked. */
	RequestedChange: { value: Schema.String },
	/** Enter or a double-click on a person. */
	RequestedOpen: { id: Schema.String },
})

export const OrgChartMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	PressedKey: { key: Schema.String },
	ClickedPerson: { id: Schema.String },
	OpenedPerson: { id: Schema.String },
	ClickedToggle: { id: Schema.String },
	UpdatedQuery: { text: Schema.String },
	PressedQueryKey: { key: Schema.String, shift: Schema.Boolean },
	ClickedExpandAll: {},
	ClickedCollapseAll: {},
})

/** Everyone with reports, down to a depth: what opens at the start. */
const openTo = (tree: ReadonlyMap<string | null, ReadonlyArray<OrgPerson>>, depth: number): ReadonlyArray<string> => {
	const out: Array<string> = []
	const walk = (parent: string | null, level: number) => {
		for (const p of tree.get(parent) ?? []) {
			if (level < depth && (tree.get(p.id) ?? []).length > 0) {
				out.push(p.id)
				walk(p.id, level + 1)
			}
		}
	}
	walk(null, 1)
	return out
}

/** The cards shown, top to bottom and left to right, with their level. */
export const shown = (tree: ReadonlyMap<string | null, ReadonlyArray<OrgPerson>>, open: ReadonlySet<string>) => {
	const out: Array<{ readonly person: OrgPerson; readonly level: number }> = []
	const walk = (parent: string | null, level: number) => {
		for (const p of tree.get(parent) ?? []) {
			out.push({ person: p, level })
			if (open.has(p.id)) walk(p.id, level + 1)
		}
	}
	walk(null, 1)
	return out
}

export const matches = (people: ReadonlyArray<OrgPerson>, query: string) => {
	const q = query.trim().toLocaleLowerCase()
	return q === "" ? [] : people.filter((p) => `${p.name} ${p.title} ${p.team ?? ""}`.toLocaleLowerCase().includes(q)).map((p) => p.id)
}

const definition = /* @__PURE__ */ Component.define({
	name: "OrgChart",
	props: OrgChartProps,
	model: Schema.Struct({
		open: Schema.Array(Schema.String),
		focus: Schema.NullOr(Schema.String),
		query: Schema.String,
		hit: Schema.Number,
	}),
	message: OrgChartMessage,
	events: OrgChartEvents,
	reads: { locale: localeSource, direction: directionSource, theme: themeSource },
})

export const OrgChartLogic = /* @__PURE__ */ definition.logic({
	init: ({ props }) => {
		const tree = reportsOf(props.people)
		const start = props.value ?? null
		const open = [...new Set([...openTo(tree, props.depth ?? 2), ...(start === null ? [] : chainTo(props.people, start))])]
		return { open, focus: start ?? tree.get(null)?.[0]?.id ?? null, query: "", hit: 0 }
	},
	update: {
		ClickedPerson: ($, { id }) => $.evolve({ focus: id }).emit(OrgChartEvents.RequestedChange({ value: id })),
		OpenedPerson: ($, { id }) => $.evolve({ focus: id }).emit(OrgChartEvents.RequestedOpen({ id })),
		ClickedToggle: ($, { id }) =>
			$.evolve({ open: $.model.open.includes(id) ? $.model.open.filter((x) => x !== id) : [...$.model.open, id] }),
		ClickedExpandAll: ($) => {
			const tree = reportsOf($.props.people)
			return $.evolve({ open: $.props.people.filter((p) => (tree.get(p.id) ?? []).length > 0).map((p) => p.id) })
		},
		ClickedCollapseAll: ($) => {
			// the focus moves up to a card still shown
			const top = $.model.focus === null ? null : chainTo($.props.people, $.model.focus)[0] ?? $.model.focus
			return $.evolve({ open: [], focus: top })
		},
		UpdatedQuery: ($, { text }) => {
			const found = matches($.props.people, text)
			const open = [...new Set([...$.model.open, ...found.flatMap((id) => chainTo($.props.people, id))])]
			return $.evolve({ query: text, hit: 0, open, focus: found[0] ?? $.model.focus })
		},
		PressedQueryKey: ($, { key, shift }) => {
			const found = matches($.props.people, $.model.query)
			if (key === "Escape") return $.evolve({ query: "", hit: 0 })
			if (key !== "Enter" || found.length === 0) return $.model
			const hit = (($.model.hit + (shift ? -1 : 1)) % found.length + found.length) % found.length
			const id = found[hit]!
			return $.evolve({ hit, focus: id })
		},
		PressedKey: ($, { key }) => {
			const tree = reportsOf($.props.people)
			const open = new Set($.model.open)
			const list = shown(tree, open)
			const at = list.findIndex((x) => x.person.id === $.model.focus)
			const current = list[at]
			const go = (id: string | undefined) =>
				id === undefined ? $.model : $.evolve({ focus: id })
			const k = inlineKey(key, readingDirection($.reads))
			if (k === "ArrowDown") return go(list[Math.min(list.length - 1, at + 1)]?.person.id)
			if (k === "ArrowUp") return go(list[Math.max(0, at - 1)]?.person.id)
			if (k === "Home") return go(list[0]?.person.id)
			if (k === "End") return go(list.at(-1)?.person.id)
			if (current === undefined) return go(list[0]?.person.id)
			const id = current.person.id
			const reports = tree.get(id) ?? []
			if (k === "ArrowRight") {
				if (reports.length === 0) return $.model
				return open.has(id) ? go(reports[0]!.id) : $.evolve({ open: [...$.model.open, id] })
			}
			if (k === "ArrowLeft") {
				if (open.has(id)) return $.evolve({ open: $.model.open.filter((x) => x !== id) })
				return go(current.person.manager ?? undefined)
			}
			if (k === "Enter") return $.emit(OrgChartEvents.RequestedOpen({ id }))
			if (k === " ") return $.emit(OrgChartEvents.RequestedChange({ value: id }))
			if (k === "*") {
				const peers = list.filter((x) => x.person.manager === current.person.manager && (tree.get(x.person.id) ?? []).length > 0).map((x) => x.person.id)
				return $.evolve({ open: [...new Set([...$.model.open, ...peers])] })
			}
			if (k.length === 1 && /\p{L}/u.test(k)) {
				const lower = k.toLocaleLowerCase()
				for (let step = 1; step <= list.length; step++) {
					const next = list[(at + step) % list.length]!
					if (next.person.name.toLocaleLowerCase().startsWith(lower)) return go(next.person.id)
				}
			}
			return $.model
		},
	},
})
