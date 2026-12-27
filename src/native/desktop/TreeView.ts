import { Pressable } from "@effect/ui-native/kit/Pressable"
import { VirtualList } from "@effect/ui-native/kit/VirtualList"
import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { pressRow, treeKey, TreeViewEvents, TreeViewProps, visibleRows, type TreeRow } from "../../TreeView.core.ts"
import { Typeahead } from "../../Typeahead.core.ts"
import { directionSource, inlineKey, readingDirection } from "../../direction/key.ts"
import { localeSource } from "../../locale/key.ts"
import { treeViewLabels } from "../../locale/en/treeView.ts"
import { labels } from "../../locale/labels.ts"
import { a11yState } from "../AccessibilityState.ts"
import { GlyphView } from "../Glyph.ts"
import { desktop } from "../tokens.ts"
import { themeOf, themeSource } from "../Theme.ts"
import { keyReceiver } from "./Keys.ts"
import { focusEditor } from "./Reveal.ts"

const { t } = labels(treeViewLabels)
const Msg = UiSchema.TaggedEnum({ Press: { id: Schema.String }, Focus: { inside: Schema.Boolean }, Key: { id: Schema.String, key: Schema.String },
	Pause: {}, Hover: { id: Schema.NullOr(Schema.String) } })
export const DesktopTreeView = Native.component({
	name: "DesktopTreeView", props: TreeViewProps, events: TreeViewEvents, message: Msg,
	model: Schema.Struct({ focus: Schema.NullOr(Schema.String), inside: Schema.Boolean, hovered: Schema.NullOr(Schema.String), typeahead: Typeahead.State }),
	reads: { theme: themeSource, locale: localeSource, direction: directionSource },
}).make({
	init: () => ({ focus: null, inside: false, hovered: null, typeahead: Typeahead.initial }),
	update: {
		Press: ($, { id }) => {
			const requests = pressRow($.props, id)
			return requests.length ? $.evolve({ focus: id, typeahead: Typeahead.initial }).run(focusEditor.make({})).emit(...requests) : $.model
		},
		Hover: ($, { id }) => $.evolve({ hovered: id }),
		Focus: ($, { inside }) => $.evolve({ inside, typeahead: Typeahead.initial }),
		Pause: ($) => $.evolve({ typeahead: Typeahead.initial }),
		Key: ($, { id, key }) => {
			const p = $.props
			const rows = visibleRows(p.nodes, p.expanded)
			const result = treeKey(rows, p.expanded, id, inlineKey(key, readingDirection($.reads)), $.model.typeahead)
			let next = $.evolve({ focus: result.focus ?? id, typeahead: result.typeahead ?? Typeahead.initial })
			if (result.typeahead) next = next.run(Typeahead.waitReset(Msg.Pause))
			if (result.expanded) return next.emit(TreeViewEvents.RequestedExpanded({ expanded: result.expanded }))
			return result.select !== undefined ? next.emit(TreeViewEvents.RequestedSelect({ id: result.select })) : next
		},
	},
	view: (h, model) => {
		const p = h.props
		const theme = themeOf(h)
		const rows = visibleRows(p.nodes, p.expanded)
		const enabled = rows.filter((r) => !r.node.disabled)
		const active = enabled.find((r) => r.node.id === model.focus) ?? enabled.find((r) => r.node.id === p.selected) ?? enabled[0]
		const arrow = readingDirection(h.reads) === "rtl" ? "‹" : "›"
		const item = (row: TreeRow) => {
			const { node, open } = row
			const selected = node.id === p.selected
			const focused = model.inside && active === row
			return Pressable(h, node.disabled ? {} : { onPress: Msg.Press({ id: node.id }), onHoverIn: Msg.Hover({ id: node.id }), onHoverOut: Msg.Hover({ id: null }) })
				.key(node.id).prop("testID", `tree-${node.id}`).prop("accessibilityLabel", node.label).prop("role", "button")
				.prop("accessibilityState", a11yState({ selected, disabled: !!node.disabled, busy: row.loading, ...(open === null ? {} : { expanded: open }) }))
				.style({ flexDirection: "row", height: desktop.row, alignItems: "center", gap: theme.space.sm, paddingStart: row.level * theme.space.md,
					borderWidth: 1, borderColor: focused ? theme.color.accent : "transparent", cursor: node.disabled ? "auto" : "pointer",
					backgroundColor: selected ? theme.color.selected : model.hovered === node.id ? theme.color.hover : theme.color.panel }).children(
					h.text.style({ color: theme.color.muted }).children(open === null ? "" : open ? "⌄" : arrow),
					!p.plain && node.glyph && GlyphView(h, node.glyph),
					h.text.prop("numberOfLines", 1).style({ ...theme.type.control, flex: 1, color: node.disabled ? theme.color.faint : theme.color.fg }).children(node.label),
					h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(row.loading ? t(h, "treeView.loading") : node.meta ?? ""),
				)
		}
		if (!rows.length) return h.text.style({ color: theme.color.muted }).children(t(h, "treeView.nothingHereYet"))
		return h.view.style({ flex: 1, minHeight: 0 }).children(
			keyReceiver(h, "tree-keys", (key) => active && Msg.Key({ id: active.node.id, key }), (inside) => Msg.Focus({ inside })),
			VirtualList(h, { props: { keys: rows.map((r) => r.node.id), itemSize: desktop.row, measure: false,
				...(active && model.inside ? { scrollTo: { target: { _tag: "Index", index: rows.indexOf(active) }, align: "center" } } : {}) },
				view: (window) => window.list(h.scroll.prop("accessibilityLabel", p.label).style({ flex: 1 })).children(
					window.items.map((index) => {
						const row = rows[index]
						return row && window.item({ element: item(row), index })
					})),
			}),
		)
	},
})
