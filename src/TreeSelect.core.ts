import { Component, UiSchema } from "effect/ui"
import { directionSource, inlineKey, readingDirection } from "./direction/key.ts"
import { localeSource } from "./locale/key.ts"
import { themeSource } from "./theme/key.ts"
import { Schema } from "effect"
export const TreeNode = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	label: Schema.String,
	/** The node it sits under; null at the top. */
	parent: Schema.NullOr(Schema.String),
	/** A quieter word after it: a count, a code. */
	detail: Schema.optional(Schema.String),
})
export type TreeNode = typeof TreeNode.Type

export const kidsOf = (nodes: ReadonlyArray<TreeNode>) => {
	const kids = new Map<string | null, Array<TreeNode>>()
	for (const n of nodes) kids.set(n.parent, [...(kids.get(n.parent) ?? []), n])
	return kids
}

export const under = (kids: ReadonlyMap<string | null, ReadonlyArray<TreeNode>>, id: string): ReadonlyArray<string> =>
	(kids.get(id) ?? []).flatMap((k) => [k.id, ...under(kids, k.id)])

/** The labels from the top down to a node. */
export const pathTo = (nodes: ReadonlyArray<TreeNode>, id: string): ReadonlyArray<string> => {
	const byId = new Map(nodes.map((n) => [n.id, n]))
	const out: Array<string> = []
	for (let n = byId.get(id); n !== undefined && out.length <= nodes.length; n = n.parent === null ? undefined : byId.get(n.parent)) out.unshift(n.label)
	return out
}

/** The fewest nodes that cover a selection: a parent whose whole branch is ticked stands for it. */
export const coveringSelection = (nodes: ReadonlyArray<TreeNode>, value: ReadonlyArray<string>): ReadonlyArray<string> => {
	const set = new Set(value)
	const byId = new Map(nodes.map((n) => [n.id, n]))
	return nodes.filter((n) => set.has(n.id) && (n.parent === null || !set.has(n.parent) || !byId.has(n.parent))).map((n) => n.id)
}

// ticks or unticks a node and its branch, then settles parents: on when all their children are
const ticked = (nodes: ReadonlyArray<TreeNode>, value: ReadonlyArray<string>, id: string, on: boolean): ReadonlyArray<string> => {
	const kids = kidsOf(nodes)
	const set = new Set(value)
	for (const x of [id, ...under(kids, id)]) {
		if (on) set.add(x)
		else set.delete(x)
	}
	const settle = (n: TreeNode): boolean => {
		const children = kids.get(n.id) ?? []
		if (children.length === 0) return set.has(n.id)
		const all = children.map(settle).every(Boolean)
		if (all) set.add(n.id)
		else set.delete(n.id)
		return all
	}
	for (const top of kids.get(null) ?? []) settle(top)
	return nodes.filter((n) => set.has(n.id)).map((n) => n.id)
}

export const TreeSelectProps = /* @__PURE__ */ Schema.Struct({
	label: Schema.String,
	nodes: Schema.Array(TreeNode),
	/** The ids picked; with `multiple`, every ticked node, branches included. */
	value: Schema.Array(Schema.String),
	/** Tick any number, with boxes; one at a time by default. */
	multiple: Schema.optional(Schema.Boolean),
	placeholder: Schema.optional(Schema.String),
	/** Only nodes with nothing under them can be picked, one at a time: a file's folder can be any, a product's category only the last. */
	leavesOnly: Schema.optional(Schema.Boolean),
	/** Starts the ids inside it, unique on the page; "tree" by default. */
	id: Schema.optional(Schema.String),
})
export type TreeSelectProps = typeof TreeSelectProps.Type

export const TreeSelectEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** The ids picked now. */
	RequestedChange: { value: Schema.Array(Schema.String) },
})

export const TreeSelectMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	ChangedOpen: { open: Schema.Boolean },
	TypedQuery: { query: Schema.String },
	PressedSearchKey: { key: Schema.String },
	PressedKey: { key: Schema.String, id: Schema.String },
	ClickedRow: { id: Schema.String },
	ClickedToggle: { id: Schema.String },
	ClickedClear: {},
})

// the nodes whose label holds the search, and the way to each
export const matching = (nodes: ReadonlyArray<TreeNode>, q: string): ReadonlySet<string> => {
	const keep = new Set<string>()
	if (q === "") return keep
	const byId = new Map(nodes.map((n) => [n.id, n]))
	for (const n of nodes) {
		if (!n.label.toLocaleLowerCase().includes(q)) continue
		for (let x: TreeNode | undefined = n; x !== undefined && !keep.has(x.id); x = x.parent === null ? undefined : byId.get(x.parent)) keep.add(x.id)
	}
	return keep
}

// the rows shown, in order, with their level: matches and the way to them while searching
export const visible = (props: TreeSelectProps, model: { readonly query: string; readonly expanded: ReadonlyArray<string> }): ReadonlyArray<{ readonly node: TreeNode; readonly level: number }> => {
	const kids = kidsOf(props.nodes)
	const q = model.query.trim().toLocaleLowerCase()
	const keep = matching(props.nodes, q)
	const out: Array<{ node: TreeNode; level: number }> = []
	const walk = (parent: string | null, level: number) => {
		for (const n of kids.get(parent) ?? []) {
			if (q !== "" && !keep.has(n.id)) continue
			out.push({ node: n, level })
			if (q !== "" || model.expanded.includes(n.id)) walk(n.id, level + 1)
		}
	}
	walk(null, 1)
	return out
}

export const selectRows = (props: TreeSelectProps, model: { readonly query: string; readonly expanded: readonly string[] }) => {
	const kids = kidsOf(props.nodes)
	const chosen = new Set(props.value)
	const searching = model.query.trim() !== ""
	return visible(props, model).map(({ node, level }) => {
		const branch = kids.has(node.id)
		const checked = chosen.has(node.id)
		return { node, level, checked, branch, open: branch && (searching || model.expanded.includes(node.id)),
			mixed: !!props.multiple && !checked && under(kids, node.id).some((id) => chosen.has(id)),
			pickable: !branch || !!props.multiple || !props.leavesOnly, toggle: branch && !searching }
	})
}

/** Flat keyboard hosts give disclosure its own action rather than overloading selection. */
export const treeActions = (props: TreeSelectProps, model: { readonly query: string; readonly expanded: readonly string[] }) =>
	selectRows(props, model).flatMap(({ node, level, toggle, open, mixed, checked, pickable }) => {
		const prefix = "  ".repeat(Math.min(5, level - 1))
		const mark = props.multiple ? mixed ? "[-] " : checked ? "[x] " : "[ ] " : checked ? "✓ " : ""
		const disclosure = { value: `toggle:${node.id}`, label: `${prefix}${open ? "−" : "+"} ${node.label}`, disabled: !toggle,
			message: TreeSelectMessage.ClickedToggle({ id: node.id }) }
		const pick = { value: `pick:${node.id}`, label: prefix + mark + node.label, description: node.detail,
			message: TreeSelectMessage.ClickedRow({ id: node.id }) }
		return [...(toggle || !pickable ? [disclosure] : []), ...(pickable ? [pick] : [])]
	})

export const pickTree = (props: TreeSelectProps, id: string) => props.multiple
	? ticked(props.nodes, props.value, id, !props.value.includes(id)) : [id]

export const treeSummary = (props: TreeSelectProps) => {
	const byId = new Map(props.nodes.map((n) => [n.id, n]))
	const covering = coveringSelection(props.nodes, props.value)
	const summary = props.multiple ? covering.slice(0, 2).map((id) => byId.get(id)?.label ?? id).join(", ")
		: props.value[0] === undefined ? "" : pathTo(props.nodes, props.value[0]).join(" › ")
	return { covering, summary, extra: props.multiple ? covering.length - 2 : 0 }
}

const definition = /* @__PURE__ */ Component.define({
	name: "TreeSelect",
	props: TreeSelectProps,
	model: Schema.Struct({
		open: Schema.Boolean,
		query: Schema.String,
		expanded: Schema.Array(Schema.String),
		// the row that's the tree's tab stop
		focus: Schema.NullOr(Schema.String),
	}),
	message: TreeSelectMessage,
	events: TreeSelectEvents,
	reads: { locale: localeSource, direction: directionSource, theme: themeSource },
})

export const TreeSelectLogic = /* @__PURE__ */ definition.logic({
	init: ({ props }) => {
		// the way to what's picked starts open
		const byId = new Map(props.nodes.map((n) => [n.id, n]))
		const expanded = new Set<string>()
		for (const id of props.value) for (let n = byId.get(id); n?.parent != null && !expanded.has(n.parent); n = byId.get(n.parent)) expanded.add(n.parent)
		return { open: false, query: "", expanded: [...expanded], focus: props.value[0] ?? null }
	},
	update: {
		ChangedOpen: ($, { open }) => {
			if (!open) return $.evolve({ open, query: "" })
			const rows = visible($.props, { ...$.model, query: "" })
			const focus = $.model.focus !== null && rows.some((r) => r.node.id === $.model.focus) ? $.model.focus : rows[0]?.node.id ?? null
			return $.evolve({ open, focus })
		},
		TypedQuery: ($, { query }) => {
			const rows = visible($.props, { ...$.model, query })
			return $.evolve({ query, focus: rows[0]?.node.id ?? $.model.focus })
		},
		PressedSearchKey: ($, { key }) => {
			if (key !== "ArrowDown" && key !== "Enter") return $.model
			const rows = visible($.props, $.model)
			const id = $.model.focus !== null && rows.some((r) => r.node.id === $.model.focus) ? $.model.focus : rows[0]?.node.id
			return id === undefined ? $.model : $.evolve({ focus: id })
		},
		PressedKey: ($, { key, id }) => {
			const kids = kidsOf($.props.nodes)
			const rows = visible($.props, $.model)
			const i = rows.findIndex((r) => r.node.id === id)
			const node = rows[i]?.node
			if (node === undefined) return $.model
			const hasKids = (kids.get(id) ?? []).length > 0
			const open = $.model.query.trim() !== "" || $.model.expanded.includes(id)
			const go = (to: string | undefined) => (to === undefined ? $.model : $.evolve({ focus: to }))
			const k = inlineKey(key, readingDirection($.reads))
			if (k === "ArrowDown") return go(rows[i + 1]?.node.id)
			if (k === "ArrowUp") return i === 0 ? $.model : go(rows[i - 1]?.node.id)
			if (k === "Home") return go(rows[0]?.node.id)
			if (k === "End") return go(rows[rows.length - 1]?.node.id)
			if (k === "ArrowRight") return !hasKids ? $.model : open ? go(rows[i + 1]?.node.parent === id ? rows[i + 1]?.node.id : undefined) : $.evolve({ expanded: [...$.model.expanded, id] })
			if (k === "ArrowLeft") return hasKids && open && $.model.query.trim() === "" ? $.evolve({ expanded: $.model.expanded.filter((x) => x !== id) }) : go(node.parent ?? undefined)
			return $.model
		},
		ClickedToggle: ($, { id }) => $.model.query.trim() ? $.model : $.evolve({ expanded: $.model.expanded.includes(id) ? $.model.expanded.filter((x) => x !== id) : [...$.model.expanded, id], focus: id }),
		ClickedRow: ($, { id }) => {
			const kids = kidsOf($.props.nodes)
			if (!visible($.props, $.model).some((r) => r.node.id === id)) return $.model
			const leaf = (kids.get(id) ?? []).length === 0
			if ($.props.multiple === true) {
				const value = pickTree($.props, id)
				return $.evolve({ focus: id }).emit(TreeSelectEvents.RequestedChange({ value }))
			}
			// a branch that can't be picked opens instead
			if ($.props.leavesOnly === true && !leaf) return $.model.query.trim() ? $.model : $.evolve({ expanded: $.model.expanded.includes(id) ? $.model.expanded.filter((x) => x !== id) : [...$.model.expanded, id], focus: id })
			return $.evolve({ focus: id, open: false, query: "" }).emit(TreeSelectEvents.RequestedChange({ value: [id] }))
		},
		ClickedClear: ($) => $.emit(TreeSelectEvents.RequestedChange({ value: [] })),
	},
})
