import { Component, type View } from "effect/ui"
import { Html, HtmlCommand } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { countUnder, matches, OrgChartLogic, OrgChartMessage, reportsOf, shown } from "./OrgChart.core.ts"
export { chainTo, OrgChartEvents, OrgChartProps, OrgPerson, reportsOf } from "./OrgChart.core.ts"
import { initials } from "./domain/Format.ts"
import { Input } from "./FormControls.ts"
import { sx } from "./Sx.ts"
import { color, corner, density, elevation, font, motion, space, stroke, weight } from "./tokens.stylex.ts"
import { countLabel, labels, localeOf } from "./Locale.ts"
import { orgChartLabels } from "./locale/en/orgChart.ts"

const { t } = labels(orgChartLabels)

// OrgChart: who reports to whom: a company's people page, a team directory, the agents under an
// orchestrator. Cards in a top-down tree joined by lines; each with reports has a count to open or
// close it, and the chart starts with `depth` levels shown. In a narrow space it becomes an indented
// list. Search opens the way to every match and marks it; Enter in the field steps through them.
// It's a tree from the keyboard: Up and Down move through the cards shown, Right opens or goes to
// the first report, Left closes or goes to the manager, Home and End, * opens a card's peers, and
// a letter jumps to the next name. Enter opens a person, which the app shows.
//
//   OrgChart(h, { props: { label: "Birchwood", people },
//     onEmit: { RequestedOpen: ({ id }) => Msg.ShowPerson({ id }) } })
//
// `reportsOf` and `chainTo` work on the people alone.

const Card = /* @__PURE__ */ Html.ref("OrgChart.card", "div")
const silent = () => Component.noop

const styles = stylex.create({
	// a size container takes no width from its content, so it fills the space it's given
	root: { display: "grid", gap: space.md, inlineSize: "100%", minInlineSize: 0, containerType: "inline-size" },
	bar: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: space.sm },
	search: { inlineSize: "min(100%, 18rem)" },
	found: { fontSize: font.xs, color: color.muted, fontVariantNumeric: "tabular-nums" },
	grow: { flexGrow: 1 },
	action: {
		position: "relative",
		minBlockSize: { default: `calc(${density.control} - 4px)`, "@media (pointer: coarse)": 44 },
		paddingInline: space.sm,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.control,
		backgroundColor: { default: color.panel, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.fg,
		fontFamily: "inherit",
		fontSize: font.sm,
		cursor: "pointer",
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
		transform: { default: "none", ":active": `scale(${motion.press})` },
		transitionProperty: "transform, background-color",
		transitionDuration: motion.fast,
	},
	scroll: {
		overflow: "auto",
		overscrollBehavior: "contain",
		maxBlockSize: "70svh",
		padding: space.lg,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.card,
		backgroundColor: color.app,
	},
	// a group of peers: a row under their manager when wide, an indented list when narrow
	group: {
		display: { default: "flex", "@container (max-width: 560px)": "grid" },
		justifyContent: "center",
		margin: 0,
		padding: 0,
		paddingBlockStart: { default: 0, "@container (max-width: 560px)": space.xs },
		paddingInlineStart: { default: 0, "@container (max-width: 560px)": space.xl },
		listStyle: "none",
		position: "relative",
		gap: { default: 0, "@container (max-width: 560px)": space.xs },
	},
	top: { paddingBlockStart: 0, paddingInlineStart: 0, inlineSize: { default: "max-content", "@container (max-width: 560px)": "auto" }, marginInline: "auto" },
	node: {
		position: "relative",
		display: "flex",
		flexDirection: "column",
		alignItems: { default: "center", "@container (max-width: 560px)": "stretch" },
		paddingBlockStart: { default: space.lg, "@container (max-width: 560px)": 0 },
		paddingInline: { default: space.sm, "@container (max-width: 560px)": 0 },
	},
	// the lines are drawn as elements of their own, hidden from assistive technology
	// down from a manager to the row of reports
	stem: {
		display: { default: "block", "@container (max-width: 560px)": "none" },
		inlineSize: 0,
		blockSize: space.lg,
		borderInlineStartWidth: stroke.hairline,
		borderInlineStartStyle: "solid",
		borderInlineStartColor: color.controlLine,
	},
	// across the row, from the first report's middle to the last one's
	join: {
		display: { default: "block", "@container (max-width: 560px)": "none" },
		position: "absolute",
		insetBlockStart: 0,
		insetInlineStart: 0,
		insetInlineEnd: 0,
		borderBlockStartWidth: stroke.hairline,
		borderBlockStartStyle: "solid",
		borderBlockStartColor: color.controlLine,
	},
	joinFirst: { insetInlineStart: "50%" },
	joinLast: { insetInlineEnd: "50%" },
	// down into each card
	drop: {
		display: { default: "block", "@container (max-width: 560px)": "none" },
		position: "absolute",
		insetBlockStart: 0,
		insetInlineStart: "50%",
		blockSize: space.lg,
		borderInlineStartWidth: stroke.hairline,
		borderInlineStartStyle: "solid",
		borderInlineStartColor: color.controlLine,
	},
	card: {
		position: "relative",
		display: "grid",
		gridTemplateColumns: "auto minmax(0, 1fr)",
		alignItems: "center",
		columnGap: space.sm,
		inlineSize: { default: "13rem", "@container (max-width: 560px)": "auto" },
		boxSizing: "border-box",
		padding: space.sm,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: { default: color.line, ":is([aria-selected=true])": color.fg },
		borderRadius: corner.card,
		backgroundColor: { default: color.panel, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		boxShadow: elevation.card,
		cursor: "pointer",
		userSelect: "none",
		textAlign: "start",
		outline: { default: "none", ":focus-visible": `${stroke.focus} solid ${color.focusRing}` },
		outlineOffset: stroke.focusGap,
		transitionProperty: "background-color, border-color",
		transitionDuration: motion.fast,
	},
	vacant: { borderStyle: "dashed", backgroundColor: "transparent", boxShadow: "none" },
	hit: { backgroundColor: `color-mix(in srgb, ${color.warning} 14%, ${color.panel})` },
	avatar: {
		display: "inline-grid",
		placeItems: "center",
		inlineSize: density.control,
		blockSize: density.control,
		borderRadius: "50%",
		backgroundColor: color.raised,
		color: color.fg,
		fontSize: font.xs,
		fontWeight: weight.semibold,
	},
	vacantAvatar: { backgroundColor: "transparent", borderWidth: stroke.hairline, borderStyle: "dashed", borderColor: color.controlLine, color: color.muted },
	text: { display: "grid", minInlineSize: 0 },
	name: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: font.sm, fontWeight: weight.semibold, color: color.fg },
	title: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: font.xs, color: color.muted },
	note: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: font.xs, color: color.faint },
	team: {
		justifySelf: "start",
		marginBlockStart: space.xxs,
		paddingInline: space.xs,
		borderRadius: `calc(${corner.tag} / 2)`,
		backgroundColor: color.raised,
		fontSize: font.xs,
		color: color.muted,
	},
	toggle: {
		position: "relative",
		zIndex: 1,
		display: "inline-flex",
		alignItems: "center",
		gap: space.xxs,
		marginBlockStart: { default: `calc(${space.sm} * -1)`, "@container (max-width: 560px)": space.xxs },
		alignSelf: { default: "center", "@container (max-width: 560px)": "start" },
		minBlockSize: { default: `calc(${density.control} - 10px)`, "@media (pointer: coarse)": 44 },
		minInlineSize: { default: null, "@media (pointer: coarse)": 44 },
		justifyContent: "center",
		paddingInline: space.sm,
		borderWidth: stroke.hairline,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.pill,
		backgroundColor: { default: color.panel, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.hover } },
		color: color.muted,
		fontSize: font.xs,
		fontVariantNumeric: "tabular-nums",
		cursor: "pointer",
	},
	chevron: { transitionProperty: "transform", transitionDuration: motion.fast, transform: { default: "rotate(-90deg)", ":dir(rtl)": "rotate(90deg)" } },
	chevronOpen: { transform: "none" },
	plain: { unicodeBidi: "plaintext" },
	empty: { margin: 0, fontSize: font.sm, color: color.muted },
})

/** An org chart of cards joined by lines, opened and closed by level, searchable, and a tree from the keyboard. */
export const OrgChart = /* @__PURE__ */ Html.component(OrgChartLogic).make({
	update: {
		PressedQueryKey: ($, { key }) => {
			const id = $.model.focus
			return key !== "Enter" || id === null || !matches($.props.people, $.model.query).length ? $.model
				: $.run(HtmlCommand.scrollIntoView(Card.at(id), silent, { block: "nearest", inline: "center" }))
		},
		PressedKey: ($, { key }) => {
			const id = $.model.focus
			return id === null || key === "Enter" || key === " " || key === "*" ? $.model
				: $.run(HtmlCommand.focus(Card.at(id), silent), HtmlCommand.scrollIntoView(Card.at(id), silent, { block: "nearest", inline: "nearest" }))
		},
	},
	view: (h, model) => {
		const props = h.props
		const base = props.id ?? "org"
		const locale = localeOf(h, props.locale)
		const tree = reportsOf(props.people)
		const open = new Set(model.open)
		const found = matches(props.people, model.query)
		const foundSet = new Set(found)
		const visible = shown(tree, open)
		// one card in the tab order: the focus if it's shown, else the first
		const tabStop = visible.some((x) => x.person.id === model.focus) ? model.focus : visible[0]?.person.id ?? null
		const chevron = (isOpen: boolean) =>
			h.svg.attrs({ viewBox: "0 0 16 16", width: "12", height: "12", fill: "none", "aria-hidden": "true", ...sx(styles.chevron, isOpen && styles.chevronOpen) }).children(
				h.path.attrs({ d: "M4 6l4 4 4-4", stroke: "currentColor", "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round" }),
			)
		const branch = (parent: string | null, level: number): View.Content<typeof OrgChartMessage.Type> => {
			const peers = tree.get(parent) ?? []
			const list = h.ul
				.attrs({
					role: parent === null ? "tree" : "group",
					id: parent === null ? undefined : `${base}-group-${parent}`,
					"aria-label": parent === null ? props.label : undefined,
					...sx(styles.group, parent === null && styles.top),
				})
			// the keys belong to the tree as a whole; cards bubble them up
			const keyed = parent !== null ? list : list.on("keydown", ({ key }) => (key === "Tab" ? undefined : OrgChartMessage.PressedKey({ key })), { preventDefault: true })
			return keyed.children(
					peers.map((p, i) => {
						const reports = tree.get(p.id) ?? []
						const isOpen = open.has(p.id) && reports.length > 0
						const under = countUnder(tree, p.id)
						const only = peers.length === 1
						const vacant = p.open === true
						return h.li
							.key(p.id)
							.attrs({
								role: "none",
								...sx(styles.node),
							})
							.children(
								parent === null || only ? null : h.span.attrs({ "aria-hidden": "true", ...sx(styles.join, i === 0 && styles.joinFirst, i === peers.length - 1 && styles.joinLast) }),
								parent === null ? null : h.span.attrs({ "aria-hidden": "true", ...sx(styles.drop) }),
								h.div
									.ref(Card.at(p.id))
									.attrs({
										role: "treeitem",
										id: `${base}-${p.id}`,
										"aria-level": String(level),
										"aria-setsize": String(peers.length),
										"aria-posinset": String(i + 1),
										"aria-expanded": reports.length === 0 ? undefined : isOpen ? "true" : "false",
										"aria-owns": isOpen ? `${base}-group-${p.id}` : undefined,
										"aria-selected": model.focus === p.id ? "true" : "false",
										tabindex: tabStop === p.id ? "0" : "-1",
										...sx(styles.card, vacant && styles.vacant, foundSet.has(p.id) && styles.hit),
									})
									.on("click", OrgChartMessage.ClickedPerson({ id: p.id }))
									.on("dblclick", OrgChartMessage.OpenedPerson({ id: p.id }))
									.children(
										h.span.attrs({ "aria-hidden": "true", ...sx(styles.avatar, vacant && styles.vacantAvatar) }).children(vacant ? "+" : initials(p.name)),
										h.span.attrs(sx(styles.text)).children(
											h.span.attrs({ id: `${base}-${p.id}-name`, ...sx(styles.name) }).children(vacant ? t(h, "orgChart.openRoleName", { name: p.name }) : p.name),
											h.span.attrs({ id: `${base}-${p.id}-title`, ...sx(styles.title) }).children(p.title),
											p.note === undefined ? null : h.span.attrs(sx(styles.note)).children(p.note),
											p.team === undefined ? null : h.span.attrs(sx(styles.team)).children(p.team),
										),
									),
								reports.length === 0
									? null
									: h.span
										// for the pointer; keys open and close from the card, so this stays out of the tab order
										.attrs({ "aria-hidden": "true", title: isOpen ? t(h, "orgChart.hideReports") : t(h, "orgChart.showReports"), ...sx(styles.toggle) })
										.on("click", OrgChartMessage.ClickedToggle({ id: p.id }))
										.children(chevron(isOpen), h.span.attrs(sx(styles.plain)).children(countLabel(h, reports.length, "report", locale), under > reports.length ? ` · ${under}` : "")),
								isOpen ? h.span.attrs({ "aria-hidden": "true", ...sx(styles.stem) }) : null,
								isOpen ? branch(p.id, level + 1) : null,
							)
					}),
				)
		}
		return h.section.attrs({ "aria-label": props.label, ...sx(styles.root) }).children(
			h.div.attrs(sx(styles.bar)).children(
				Input(h, { style: styles.search })
					.attrs({ type: "search", "aria-label": t(h, "orgChart.searchLabel", { label: props.label }), placeholder: t(h, "orgChart.searchPeopleTitlesTeams"), autocomplete: "off", "aria-describedby": `${base}-found` })
					.value(model.query)
					.on("input", ({ value }) => OrgChartMessage.UpdatedQuery({ text: value }))
					.on("keydown", ({ key, shift }) => (key === "Enter" || key === "Escape" ? OrgChartMessage.PressedQueryKey({ key, shift }) : undefined)),
				h.span.attrs({ id: `${base}-found`, role: "status", ...sx(styles.found) }).children(
					model.query.trim() === "" ? "" : (found.length === 0 ? t(h, "orgChart.noOneFound") : t(h, "orgChart.minOfFormatcountEnter", { min: Math.min(model.hit + 1, found.length), formatCount: countLabel(h, found.length, "match", locale) })),
				),
				h.span.attrs(sx(styles.grow)),
				h.button.attrs({ type: "button", ...sx(styles.action) }).on("click", OrgChartMessage.ClickedExpandAll()).children(t(h, "orgChart.openAll")),
				h.button.attrs({ type: "button", ...sx(styles.action) }).on("click", OrgChartMessage.ClickedCollapseAll()).children(t(h, "orgChart.closeAll")),
			),
			h.div.attrs(sx(styles.scroll)).children(
				props.people.length === 0 ? h.p.attrs(sx(styles.empty)).children(t(h, "orgChart.noPeopleYet")) : branch(null, 1),
			),
		)
	},
})
