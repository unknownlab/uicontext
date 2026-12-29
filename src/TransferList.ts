import { Component } from "effect/ui"
import { Html, HtmlCommand } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { buttonStyle } from "./Button.ts"
import { Input } from "./FormControls.ts"
import { liveRegion, sx } from "./Sx.ts"
import { Typeahead } from "./Typeahead.core.ts"
import { color, corner, density, font, motion, space, stroke, weight } from "./tokens.stylex.ts"
import { labels } from "./Locale.ts"
import { transferListLabels } from "./locale/en/transferList.ts"
import { transferLabels, transferPanel, TransferListLogic, TransferListMessage, type Side } from "./TransferList.core.ts"
export { moved, sideOf, TransferItem, TransferListProps, TransferListEvents } from "./TransferList.core.ts"

const { t } = labels(transferListLabels)

// TransferList: two lists side by side, what's available and what's chosen, and buttons between
// them that move the ticked items across: a role's permissions, a report's columns, a team's
// members, the fields a form shows. Each list searches on its own and ticks all at once; a double
// click or Enter moves an item straight over. The caller keeps which are chosen:
//
//   TransferList(h, { props: { items: permissions, chosen: model.granted, titles: ["Available", "Granted"] },
//     onEmit: { RequestedChange: ({ chosen }) => Msg.Granted({ chosen }) } })
//
// Chosen items keep the order they were moved in, so a column picker's order is the order picked.
// Side by side on a wide screen; on a phone the lists stack and the arrows point down and up.

const styles = stylex.create({
	root: {
		containerType: "inline-size",
		display: "grid",
		gridTemplateColumns: { default: "minmax(0, 1fr)", "@container (min-width: 36rem)": "minmax(0, 1fr) auto minmax(0, 1fr)" },
		gap: space.md,
		alignItems: "stretch",
		color: color.fg,
		fontSize: font.sm,
	},
	panel: {
		display: "grid",
		gridTemplateRows: "auto auto minmax(0, 1fr)",
		gridTemplateColumns: "minmax(0, 1fr)",
		minInlineSize: 0,
		blockSize: { default: "17rem", "@container (min-width: 36rem)": "22rem" },
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.panel,
		overflow: "hidden",
	},
	head: {
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		minBlockSize: density.control,
		paddingInline: space.sm,
		borderBlockEndWidth: stroke.hairline,
		borderBlockEndStyle: "solid",
		borderBlockEndColor: color.line,
	},
	all: { position: "relative", display: "inline-grid", placeItems: "center", inlineSize: { default: 28, "@media (pointer: coarse)": 44 }, blockSize: { default: 28, "@media (pointer: coarse)": 44 }, cursor: "pointer", flexShrink: 0, borderRadius: corner.tag, outlineOffset: `calc(-1 * ${stroke.focusGap})` },
	title: { margin: 0, flexGrow: 1, minInlineSize: 0, fontSize: font.sm, fontWeight: weight.semibold, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	count: { flexShrink: 0, color: color.muted, fontVariantNumeric: "tabular-nums" },
	search: { padding: space.sm, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	list: { margin: 0, padding: space.xs, listStyle: "none", overflowY: "auto", overscrollBehavior: "contain", minBlockSize: 0, outline: "none" },
	item: {
		display: "flex",
		alignItems: "center",
		gap: space.sm,
		minBlockSize: { default: density.control, "@media (pointer: coarse)": 44 },
		paddingInline: space.sm,
		paddingBlock: space.xxs,
		borderRadius: corner.control,
		cursor: "pointer",
		userSelect: "none",
		backgroundColor: {
			default: "transparent",
			":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover },
			":is([aria-selected=true])": color.selected,
		},
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
		outlineOffset: `calc(-1 * ${stroke.focusGap})`,
	},
	itemOff: { color: color.faint, cursor: "not-allowed" },
	box: {
		boxSizing: "border-box",
		display: "inline-grid",
		placeItems: "center",
		flexShrink: 0,
		inlineSize: 16,
		blockSize: 16,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.controlLine,
		borderRadius: `calc(${corner.tag} - 2px)`,
		backgroundColor: color.panel,
		color: color.accentFg,
	},
	boxOn: { borderColor: color.accent, backgroundColor: color.accent },
	mark: { inlineSize: 12, blockSize: 12, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" },
	text: { display: "grid", minInlineSize: 0 },
	label: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	description: { color: color.muted, fontSize: font.xs, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
	empty: { paddingBlock: space.xl, paddingInline: space.md, textAlign: "center", color: color.muted },
	moves: {
		display: "flex",
		flexDirection: { default: "row", "@container (min-width: 36rem)": "column" },
		justifyContent: "center",
		alignItems: "center",
		gap: space.sm,
	},
	move: { minInlineSize: 44, minBlockSize: { default: null, "@media (pointer: coarse)": 44 }, paddingInline: space.sm },
	// on a phone the lists stack: the arrows point down and up. Right to left, the text already
	// mirrors ‹ and ›, so they turn the other way
	arrow: { display: "inline-block", rotate: { default: "90deg", ":dir(rtl)": { default: "-90deg", "@container (min-width: 36rem)": "0deg" }, "@container (min-width: 36rem)": "0deg" }, transitionProperty: "rotate", transitionDuration: motion.fast },
})

const ItemRef = /* @__PURE__ */ Html.ref("TransferList.item", "li")
const silent = () => Component.noop

const Check = <M>(h: Html.H<M>, state: "true" | "false" | "mixed") =>
	h.span.attrs({ "aria-hidden": "true", ...sx(styles.box, state !== "false" && styles.boxOn) }).children(
		state === "false" ? null : h.svg.attrs({ viewBox: "0 0 12 12", ...sx(styles.mark) }).children(h.path.attrs({ d: state === "mixed" ? "M2.5 6h7" : "M2.25 6.25l2.5 2.5 5-5.5" })),
	)

/** Two lists, available and chosen, with buttons between that move the ticked items across. */
export const TransferList = /* @__PURE__ */ Html.component(TransferListLogic).make({
	update: {
		PressedKey: ($, { side, id }) => {
			const target = $.model.focus[side]
			return target === null || target === id ? $.model : $.run(HtmlCommand.focus(ItemRef.at(`${side}\u0001${target}`), silent))
		},
		Refreshed: ($) => {
			const target = $.model.restore
			return target === null ? $.model : $.run(HtmlCommand.focus(ItemRef.at(`${target.side}\u0001${target.id}`), silent))
		},
	},
	view: (h, model) => {
		const props = h.props
		const base = props.id ?? "transfer"
		const names = { available: transferLabels(h, props, "available"), chosen: transferLabels(h, props, "chosen") }
		const searchable = props.searchable !== false
		const project = (side: Side) => transferPanel(props, side, model.queries[side], model.ticked[side])
		const panels = { available: project("available"), chosen: project("chosen") }
		const panel = (side: Side) => {
			const name = names[side]
			const { all, shown, movable, ticked, allState, checked } = panels[side]
			const stop = shown.find((i) => i.id === model.focus[side])?.id ?? shown[0]?.id
			const titleId = `${base}-${side}-title`
			return h.section.key(side).attrs({ "aria-labelledby": titleId, ...sx(styles.panel) }).children(
				h.div.attrs(sx(styles.head)).children(
					h.span
						.attrs({ role: "checkbox", tabindex: "0", "aria-checked": allState, "aria-label": name.select, "aria-disabled": movable.size === 0 ? "true" : undefined, ...sx(styles.all) })
						.on("click", TransferListMessage.ClickedSelectAll({ side }))
						.on("keydown", ({ key }) => (key === " " ? TransferListMessage.ClickedSelectAll({ side }) : undefined), { preventDefault: true })
						.children(Check(h, allState)),
					h.h3.attrs({ id: titleId, dir: "auto", ...sx(styles.title) }).children(name.title),
					h.span.attrs(sx(styles.count)).children(name.count(ticked.length, all.length)),
				),
				searchable
					? h.div.attrs(sx(styles.search)).children(
						Input(h, { size: "sm" })
							.attrs({ type: "search", "aria-label": name.search, placeholder: name.placeholder, "aria-controls": `${base}-${side}-list` })
							.value(model.queries[side])
							.on("input", ({ value }) => TransferListMessage.UpdatedQuery({ side, query: value })),
					)
					: h.div,
				shown.length === 0
					? h.p.attrs(sx(styles.empty)).children(name.empty(all.length))
					: h.ul
						.attrs({ id: `${base}-${side}-list`, role: "listbox", "aria-multiselectable": "true", "aria-labelledby": titleId, ...sx(styles.list) })
						.children(
							shown.map((item) => {
								const on = checked.has(item.id)
								return h.li
									.key(item.id)
									.ref(ItemRef.at(`${side}\u0001${item.id}`))
									.attrs({
										role: "option",
										"aria-selected": on ? "true" : "false",
										"aria-disabled": item.disabled === true ? "true" : undefined,
										tabindex: item.id === stop ? "0" : "-1",
										...sx(styles.item, item.disabled && styles.itemOff),
									})
									.on("click", ({ shift }) => TransferListMessage.ClickedItem({ side, id: item.id, shift }))
									.on("dblclick", TransferListMessage.ClickedMove({ from: side, all: false, id: item.id, single: true }))
									.on("focus", TransferListMessage.FocusedItem({ side, id: item.id }))
									.on("blur", TransferListMessage.BlurredItem({ side, id: item.id }))
									.on("keydown", ({ key, shift, ctrl, meta, alt }) =>
										key === "ArrowDown" || key === "ArrowUp" || key === "Home" || key === "End" || key === "Enter" || (key.length === 1 && !alt && (!(ctrl || meta) || key.toLowerCase() === "a"))
											? key === "Enter" ? TransferListMessage.ClickedMove({ from: side, id: item.id, all: false })
												: key === " " && !Typeahead.isTyping(model.typeahead) ? TransferListMessage.ClickedItem({ side, id: item.id, shift: false })
												: TransferListMessage.PressedKey({ side, id: item.id, key, shift, mod: ctrl || meta })
											: undefined, { preventDefault: true })
									.children(
										Check(h, on ? "true" : "false"),
										h.span.attrs(sx(styles.text)).children(
											h.span.attrs({ dir: "auto", title: item.label, ...sx(styles.label) }).children(item.label),
											item.description === undefined ? null : h.span.attrs({ dir: "auto", ...sx(styles.description) }).children(item.description),
										),
									)
							}),
						),
			)
		}
		const moveButton = (from: Side, all: boolean) => {
			const label = all ? names[from].moveAll : names[from].move
			const count = all ? panels[from].movable.size : panels[from].selected.length
			const glyph = from === "available" ? (all ? "»" : "›") : all ? "«" : "‹"
			return h.button
				.key(`${from}-${all}`)
				.attrs({
					type: "button",
					"aria-label": label,
					title: label,
					...sx(...buttonStyle({ size: "sm" }), styles.move),
				})
				.disabled(count === 0)
				.on("click", TransferListMessage.ClickedMove({ from, all }))
				// the glyph points along the reading direction, and turns when the lists stack
				.children(h.span.attrs({ "aria-hidden": "true", ...sx(styles.arrow) }).children(glyph))
		}
		return h.div.attrs(sx(styles.root)).children(
			panel("available"),
			h.div.attrs({ role: "group", "aria-label": t(h, "transferList.moveItems"), ...sx(styles.moves) }).children(
				moveButton("available", false),
				moveButton("available", true),
				moveButton("chosen", false),
				moveButton("chosen", true),
			),
			panel("chosen"),
			h.p.attrs({ role: "status", ...sx(liveRegion.quiet) }).children(model.said),
		)
	},
})
