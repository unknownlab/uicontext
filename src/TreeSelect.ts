import { Component, type View } from "effect/ui"
import { Html, HtmlCommand } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { mirrorInRtl } from "./Direction.ts"
import { kidsOf, matching, TreeSelectLogic, TreeSelectMessage, treeSummary, under, visible } from "./TreeSelect.core.ts"
import { Input } from "./FormControls.ts"
import { Popover, PopoverTrigger } from "./Popover.ts"
import { sx, liveRegion } from "./Sx.ts"
import { color, corner, density, font, motion, space, stroke, weight } from "./tokens.stylex.ts"
import { labels } from "./Locale.ts"
export { coveringSelection, pathTo, TreeNode, TreeSelectEvents, TreeSelectProps } from "./TreeSelect.core.ts"
import { treeSelectLabels } from "./locale/en/treeSelect.ts"

const { t } = labels(treeSelectLabels)

// TreeSelect: a field that picks from a tree: a folder to move a file to, a category for a product,
// the teams a rule applies to, a region inside a country. It opens a tree with a search: typing
// shows the matches with the way to them open. One at a time, the field shows the path to it
// ("Engineering › Platform"). With `multiple`, each row has a box; ticking a parent ticks
// everything under it and a parent with some ticked shows mixed, while the field names the fewest
// that cover the choice ("Design, Platform +2"). Arrows walk the tree, Right opens, Left closes or
// goes up, Space ticks or picks, and Escape closes.
//
//   TreeSelect(h, { props: { label: "Teams", nodes, value: model.teams, multiple: true },
//     onEmit: { RequestedChange: ({ value }) => Msg.PickedTeams({ value }) } })
//
// `coveringSelection` and `pathTo` work alone.

const Row = /* @__PURE__ */ Html.ref("TreeSelect.row", "div")
const Search = /* @__PURE__ */ Html.ref("TreeSelect.search", "input")
const silent = () => Component.noop

const styles = stylex.create({
	field: { display: "grid", gap: space.sm, minInlineSize: 0 },
	label: { fontSize: font.sm, fontWeight: weight.medium, color: color.fg },
	trigger: {
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		inlineSize: "100%",
		minBlockSize: { default: density.control, "@media (pointer: coarse)": 44 },
		paddingInline: space.md,
		borderWidth: stroke.control,
		borderStyle: "solid",
		borderColor: color.controlLine,
		borderRadius: corner.control,
		backgroundColor: color.panel,
		color: color.fg,
		fontFamily: "inherit",
		fontSize: font.sm,
		textAlign: "start",
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
		outlineOffset: stroke.focusGap,
	},
	triggerText: { flexGrow: 1, minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	placeholder: { color: color.muted },
	more: { flexShrink: 0, fontSize: font.xs, color: color.muted },
	chevron: { flexShrink: 0, color: color.muted },
	panel: { display: "grid", gap: space.xs, inlineSize: "min(22rem, calc(100vw - 2rem))", padding: space.xs },
	search: { inlineSize: "100%" },
	tree: { maxBlockSize: "min(20rem, 50svh)", overflowY: "auto", overscrollBehavior: "contain", margin: 0, padding: 0 },
	row: {
		display: "flex",
		alignItems: "center",
		gap: space.xs,
		minBlockSize: { default: density.control, "@media (pointer: coarse)": 44 },
		paddingInlineEnd: space.sm,
		borderRadius: `calc(${corner.control} - 2px)`,
		backgroundColor: {
			default: "transparent",
			":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover },
			":focus-visible": color.hover,
		},
		color: color.fg,
		fontSize: font.sm,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
		outlineOffset: `calc(-1 * ${stroke.focusGap})`,
		userSelect: "none",
	},
	rowOff: { color: color.muted, cursor: "default" },
	indent: (level: number) => ({ paddingInlineStart: `calc(${space.xs} + ${level - 1} * ${space.xl})` }),
	twisty: {
		display: "inline-grid",
		placeItems: "center",
		flexShrink: 0,
		inlineSize: space.xl,
		blockSize: space.xl,
		color: color.muted,
		transitionProperty: "rotate",
		transitionDuration: motion.fast,
	},
	twistyRtlOpen: { rotate: { default: "90deg", ":dir(rtl)": "-90deg" } },
	box: {
		display: "inline-grid",
		placeItems: "center",
		flexShrink: 0,
		inlineSize: 16,
		blockSize: 16,
		borderWidth: stroke.control,
		borderStyle: "solid",
		borderColor: color.controlLine,
		borderRadius: corner.tag,
		backgroundColor: color.panel,
		color: color.accentFg,
	},
	boxOn: { borderColor: color.accent, backgroundColor: color.accent },
	tick: { flexShrink: 0, color: color.accent },
	text: { flexGrow: 1, minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	match: { fontWeight: weight.semibold },
	detail: { flexShrink: 0, fontSize: font.xs, color: color.muted },
	empty: { margin: 0, paddingBlock: space.lg, fontSize: font.sm, color: color.muted, textAlign: "center" },
	foot: { display: "flex", alignItems: "center", gap: space.sm, paddingBlockStart: space.xs, borderBlockStartWidth: stroke.hairline, borderBlockStartStyle: "solid", borderBlockStartColor: color.line },
	count: { flexGrow: 1, fontSize: font.xs, color: color.muted, paddingInlineStart: space.sm },
	small: {
		minBlockSize: { default: `calc(${density.control} - 4px)`, "@media (pointer: coarse)": 44 },
		paddingInline: space.md,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.control,
		backgroundColor: { default: color.panel, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.fg,
		fontFamily: "inherit",
		fontSize: font.xs,
		fontWeight: weight.medium,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
		transform: { default: "none", ":active": `scale(${motion.press})` },
		transitionProperty: "transform, background-color",
		transitionDuration: motion.fast,
	},
	primary: { borderColor: "transparent", backgroundColor: { default: color.accent, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.accent } }, color: color.accentFg },
})

/** A field that picks one node of a tree, or ticks branches of it, from a searchable tree in a popover. */
export const TreeSelect = /* @__PURE__ */ Html.component(TreeSelectLogic).make({
	update: {
		ChangedOpen: ($, { open }) => open ? $.run(HtmlCommand.focus(Search, silent)) : $.model,
		PressedSearchKey: ($, { key }) => {
			const target = $.model.focus
			return (key === "ArrowDown" || key === "Enter") && target !== null && visible($.props, $.model).some((r) => r.node.id === target)
				? $.run(HtmlCommand.focus(Row.at(target), silent)) : $.model
		},
		PressedKey: ($, { id, key }) => {
			if (key === "ArrowUp" && visible($.props, $.model)[0]?.node.id === id) return $.run(HtmlCommand.focus(Search, silent))
			const target = $.model.focus
			return target === null || target === id ? $.model : $.run(HtmlCommand.focus(Row.at(target), silent))
		},
	},
	view: (h, model) => {
		const props = h.props
		const base = props.id ?? "tree"
		const multiple = props.multiple === true
		const kids = kidsOf(props.nodes)
		const set = new Set(props.value)
		const q = model.query.trim().toLocaleLowerCase()
		const keep = matching(props.nodes, q)
		const state = (id: string): "on" | "off" | "mixed" => {
			if (set.has(id)) return "on"
			return under(kids, id).some((x) => set.has(x)) ? "mixed" : "off"
		}
		const { covering, summary, extra } = treeSummary(props)
		const highlight = (label: string) => {
			const at = q === "" ? -1 : label.toLocaleLowerCase().indexOf(q)
			return at < 0 ? [label] : [label.slice(0, at), h.mark.key("m").attrs(sx(styles.match)).children(label.slice(at, at + q.length)), label.slice(at + q.length)]
		}
		const branch = (parent: string | null, level: number): Array<View.Content<typeof TreeSelectMessage.Type>> =>
			(kids.get(parent) ?? []).flatMap((n) => {
				if (q !== "" && !keep.has(n.id)) return []
				const children = kids.get(n.id) ?? []
				const open = children.length > 0 && (q !== "" || model.expanded.includes(n.id))
				const st = multiple ? state(n.id) : set.has(n.id) ? "on" : "off"
				const pickable = multiple || props.leavesOnly !== true || children.length === 0
				const row = h.div
					.key(n.id)
					.ref(Row.at(n.id))
					.attrs({
						role: "treeitem",
						id: `${base}-${n.id}`,
						"aria-level": String(level),
						"aria-expanded": children.length === 0 ? undefined : open ? "true" : "false",
						...(multiple ? { "aria-checked": st === "mixed" ? "mixed" : st === "on" ? "true" : "false" } : { "aria-selected": st === "on" ? "true" : "false" }),
						tabindex: model.focus === n.id ? "0" : "-1",
						...sx(styles.row, styles.indent(level), !pickable && styles.rowOff),
					})
					.on("click", TreeSelectMessage.ClickedRow({ id: n.id }))
					.on("keydown", ({ key }) =>
						key === " " || key === "Enter"
							? TreeSelectMessage.ClickedRow({ id: n.id })
							: key.startsWith("Arrow") || key === "Home" || key === "End"
							? TreeSelectMessage.PressedKey({ key, id: n.id })
							: undefined, { preventDefault: true })
					.children(
						children.length === 0
							? h.span.attrs({ "aria-hidden": "true", ...sx(styles.twisty) })
							: h.span
								.attrs({ "aria-hidden": "true", ...sx(styles.twisty, open && styles.twistyRtlOpen) })
								.on("click", TreeSelectMessage.ClickedToggle({ id: n.id }))
								.children(
									h.svg.attrs({ viewBox: "0 0 16 16", width: "12", height: "12", fill: "none", ...sx(mirrorInRtl) }).children(
										h.path.attrs({ d: "M6 4l4 4-4 4", stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round", "stroke-linejoin": "round" }),
									),
								),
						multiple
							? h.span.attrs({ "aria-hidden": "true", ...sx(styles.box, st !== "off" && styles.boxOn) }).children(
								st === "off" ? null : h.svg.attrs({ viewBox: "0 0 12 12", width: "10", height: "10", fill: "none" }).children(
									h.path.attrs({ d: st === "mixed" ? "M2.5 6h7" : "M2.25 6.25l2.5 2.5 5-5.5", stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round" }),
								),
							)
							: null,
						h.span.attrs(sx(styles.text)).children(...highlight(n.label)),
						n.detail === undefined ? null : h.span.attrs(sx(styles.detail)).children(n.detail),
						!multiple && st === "on"
							? h.svg.attrs({ viewBox: "0 0 16 16", width: "14", height: "14", fill: "none", "aria-hidden": "true", ...sx(styles.tick) }).children(
								h.path.attrs({ d: "M3.5 8.5l3 3 6-7", stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round", "stroke-linejoin": "round" }),
							)
							: null,
					)
				return open ? [row, h.div.key(`${n.id}-group`).attrs({ role: "group" }).children(...branch(n.id, level + 1))] : [row]
			})
		const rows = branch(null, 1)
		const popId = `${base}-pop`
		return h.div.attrs(sx(styles.field)).children(
			h.span.attrs({ id: `${base}-label`, ...sx(styles.label) }).children(props.label),
			PopoverTrigger(h, { target: popId, style: styles.trigger })
				.attrs({ "aria-labelledby": `${base}-label ${base}-value`, "aria-haspopup": "tree", "aria-expanded": model.open ? "true" : "false" })
				.children(
					h.span.attrs({ id: `${base}-value`, ...sx(styles.triggerText, summary === "" && styles.placeholder) }).children(summary === "" ? (props.placeholder ?? t(h, "treeSelect.choose")) : summary),
					extra > 0 ? h.span.attrs(sx(styles.more)).children(`+${extra}`) : null,
					h.svg.attrs({ viewBox: "0 0 16 16", width: "14", height: "14", fill: "none", "aria-hidden": "true", ...sx(styles.chevron) }).children(
						h.path.attrs({ d: "M4 6l4 4 4-4", stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round", "stroke-linejoin": "round" }),
					),
				),
			Popover(h, {
				id: popId,
				open: model.open,
				label: props.label,
				onOpenChange: (open) => TreeSelectMessage.ChangedOpen({ open }),
				style: styles.panel,
				children: [
					Input(h, { size: "sm", style: styles.search })
						.ref(Search)
						.attrs({ type: "search", placeholder: t(h, "treeSelect.search"), "aria-label": t(h, "treeSelect.searchLabel", { label: props.label.toLocaleLowerCase() }), "aria-controls": `${base}-tree` })
						.value(model.query)
						.on("input", ({ value }) => TreeSelectMessage.TypedQuery({ query: value }))
						.on("keydown", ({ key }) => (key === "ArrowDown" || key === "Enter" ? TreeSelectMessage.PressedSearchKey({ key }) : undefined), { preventDefault: true }),
					h.p.attrs({ role: "status", ...sx(liveRegion.quiet, styles.empty) }).children(rows.length === 0 ? t(h, "treeSelect.nothingMatchesQuery", { query: model.query.trim() }) : null),
					!(rows.length === 0) && h.div.attrs({ role: "tree", id: `${base}-tree`, "aria-label": props.label, "aria-multiselectable": multiple ? "true" : undefined, ...sx(styles.tree) }).children(...rows),
					multiple
						? h.div.attrs(sx(styles.foot)).children(
							h.span.attrs({ "aria-live": "polite", ...sx(styles.count) }).children(props.value.length === 0 ? t(h, "treeSelect.noneTicked") : t(h, "treeSelect.lengthChosen", { length: covering.length })),
							props.value.length === 0 ? null : h.button.attrs({ type: "button", ...sx(styles.small) }).on("click", TreeSelectMessage.ClickedClear()).children(t(h, "treeSelect.clear")),
							h.button.attrs({ type: "button", popovertarget: popId, popovertargetaction: "hide", ...sx(styles.small, styles.primary) }).children(t(h, "treeSelect.done")),
						)
						: null,
				],
			}),
		)
	},
})
