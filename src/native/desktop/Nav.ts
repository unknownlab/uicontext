import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { inlineKey, readingDirection } from "../../direction/key.ts"
import { isCurrent, NavLogic, NavMessage, openItems, rowsOf } from "../../Nav.core.ts"
import { labels } from "../../locale/labels.ts"
import { navLabels } from "../../locale/en/nav.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopField } from "./TextField.ts"
import { MenuPanel } from "./MenuPanel.ts"
import { list, reveal } from "./Reveal.ts"
import { desktop } from "../tokens.ts"

const { t } = labels(navLabels)
const Msg = UiSchema.TaggedEnum({ Search: { text: Schema.String }, Highlight: { id: Schema.String, row: Schema.Int }, Actions: { id: Schema.NullOr(Schema.String) } })
const model = Schema.Struct({ query: Schema.String, active: Schema.NullOr(Schema.String), actions: Schema.NullOr(Schema.String) })

/** Filtering includes children of closed folders, but never changes the saved expansion.
 * As on the Web, ids identify placements, links identify destinations. */
export const DesktopNav = Native.component(NavLogic, { message: Msg, model }).make({
	init: () => ({ query: "", active: null, actions: null }),
	update: {
		Search: ($, { text }) => $.evolve({ query: text, active: null, actions: null }).run(reveal.make({ y: 0 })),
		Highlight: ($, { id, row }) => $.evolve({ active: id }).run(reveal.make({ y: Math.max(0, row - 2) * desktop.row })),
		Actions: ($, { id }) => $.evolve({ actions: id }),
		PickedAction: ($) => $.evolve({ actions: null }),
	},
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const query = model.query.trim().toLocaleLowerCase()
		const direction = readingDirection(h.reads)
		const open = openItems(props, model)
		const groups = props.sections.map((section) => ({ section, rows: query
			? rowsOf(section, section.items.map((item) => item.id)).filter(({ item }) => item.label.toLocaleLowerCase().includes(query))
			: model.closed.includes(section.id) ? [] : rowsOf(section, open) }))
		const rows = groups.flatMap((group) => group.rows)
		const active = rows.find((r) => r.item.id === model.active) ?? rows.find((r) => isCurrent(props, r.item)) ?? rows[0]
		const owner = rows.find((r) => r.item.id === model.actions)?.item
		const arrow = direction === "rtl" ? "‹" : "›"
		const actions = (id: string) => Msg.Actions({ id })
		return h.view.style({ flex: 1, minHeight: 0, backgroundColor: theme.color.sidebar }).prop("accessibilityLabel", props.label).children(
			DesktopField(h, { id: "sidebar-search", label: props.label, placeholder: props.label, value: model.query, hint: active?.item.label,
				onChange: (text) => Msg.Search({ text }), onSubmit: active && NavMessage.ActivatedItem({ id: active.item.id }), onKey: (physical) => {
					if (physical === "Escape") return Msg.Search({ text: "" })
					if (!active) return
					const id = active.item.id
					const key = inlineKey(physical, direction)
					if (key === "F2" && active.item.actions?.length) return actions(id)
					if (!query && active.expandable && key === (active.expanded ? "ArrowLeft" : "ArrowRight")) return NavMessage.ToggledItem({ id })
					if (key !== "ArrowUp" && key !== "ArrowDown") return
					const index = rows.indexOf(active) + (key === "ArrowDown" ? 1 : -1)
					const next = rows[index]
					const headers = groups.slice(0, groups.findIndex((g) => g.section === next?.section) + 1).filter((g) => g.section.title !== undefined).length
					return next && Msg.Highlight({ id: next.item.id, row: index + headers })
				} }),
			owner?.actions && MenuPanel(h, { key: owner.id, props: { label: owner.label, submenu: null,
				entries: owner.actions.map((a) => ({ _tag: "Item", label: a.label, value: a.id, disabled: a.disabled !== undefined, description: a.disabled })) },
				onEmit: { Pick: ({ value }) => NavMessage.PickedAction({ id: owner.id, action: value }), Close: () => Msg.Actions({ id: null }),
					Traverse: () => undefined, Change: () => undefined, Submenu: () => undefined } }),
			h.scroll.ref(list).style({ flex: 1 }).children(groups.map(({ section, rows }) => h.view.key(section.id).children(
				section.title !== undefined && h.view.style({ flexDirection: "row", height: desktop.row }).children(
					DesktopButton(h, { label: section.title, disabled: !!query, emphasis: "ghost", onPress: NavMessage.ClickedSection({ section: section.id }) },
						{ expanded: !!query || !model.closed.includes(section.id) }).style({ flex: 1, justifyContent: "flex-start" }),
					section.add !== undefined && DesktopButton(h, { label: "+", accessibilityLabel: section.add, onPress: NavMessage.ClickedSectionAdd({ section: section.id }) })),
				rows.map((row) => {
					const { item } = row
					const id = item.id
					const more = !!item.actions?.length
					return h.view.key(id).style({ flexDirection: "row", paddingStart: (row.level - 1) * theme.space.md, height: desktop.row })
						.on("pointerDown", ({ button }) => more && button === 2 ? actions(id) : undefined).children(
							!query && row.expandable && DesktopButton(h, { label: row.expanded ? "⌄" : arrow, accessibilityLabel: item.label,
								emphasis: "ghost", onPress: NavMessage.ToggledItem({ id }) }, { expanded: row.expanded }),
							DesktopButton(h, { label: [item.label, item.badge, item.count, item.loading ? t(h, "nav.loading") : undefined].filter((s) => s != null).join("  "),
								testID: `nav-${id}`, emphasis: "ghost", hovered: row === active, onPress: NavMessage.ActivatedItem({ id }) }, { selected: isCurrent(props, item) })
								.style({ flex: 1, justifyContent: "flex-start", ...(isCurrent(props, item) && { backgroundColor: theme.color.selected }) }),
							more && DesktopButton(h, { label: "…", emphasis: "ghost", accessibilityLabel: t(h, "nav.actionsForLabel", { label: item.label }), onPress: actions(id) }),
						)
				}),
			))),
		)
	},
})
