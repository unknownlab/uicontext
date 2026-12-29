import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { TabStripProps, TabStripEvents, tabRequest } from "../../TabStrip.core.ts"
import { directionSource, inlineKey, readingDirection } from "../../direction/key.ts"
import { localeSource } from "../../locale/key.ts"
import { labels } from "../../locale/labels.ts"
import { tabStripLabels } from "../../locale/en/tabStrip.ts"
import { themeOf, themeSource } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { keyReceiver } from "./Keys.ts"
import { focusEditor } from "./Reveal.ts"

export { closeTab, moveTab } from "../../TabStrip.core.ts"
const { t } = labels(tabStripLabels)
const Msg = UiSchema.TaggedEnum({ Pick: { id: Schema.String }, Close: { id: Schema.String }, Move: { id: Schema.String, index: Schema.Int },
	New: {}, Hover: { id: Schema.NullOr(Schema.String) }, Focus: { inside: Schema.Boolean } })

/** Wrap instead of hiding the active file beyond the right edge. Close and reorder are
 * requests: the screen can first ask about unsaved changes. */
export const DesktopTabStrip = Native.component({
	name: "DesktopTabStrip", props: TabStripProps, events: TabStripEvents, message: Msg,
	model: Schema.Struct({ hovered: Schema.NullOr(Schema.String), focused: Schema.Boolean }),
	reads: { theme: themeSource, locale: localeSource, direction: directionSource },
}).make({
	init: () => ({ hovered: null, focused: false }),
	update: {
		Focus: ($, { inside }) => $.evolve({ focused: inside }), Hover: ($, { id }) => $.evolve({ hovered: id }),
		Pick: ($, { id }) => {
			const next = $.set($.model).run(focusEditor.make({}))
			return id === $.props.current ? next : next.emit(TabStripEvents.RequestedSelect({ id }))
		},
		Close: ($, { id }) => {
			const request = TabStripEvents.RequestedClose({ id })
			return tabRequest($.props, request) ? $.emit(request) : $.model
		},
		Move: ($, { id, index }) => {
			const request = TabStripEvents.RequestedMove({ id, index })
			return tabRequest($.props, request) ? $.emit(request) : $.model
		},
		New: ($) => $.props.addLabel ? $.emit(TabStripEvents.RequestedNew()) : $.model,
	},
	view: (h, model) => {
		const p = h.props
		const theme = themeOf(h)
		const index = Math.max(0, p.tabs.findIndex((tab) => tab.id === p.current))
		const current = p.tabs[index]
		return h.view.prop("role", "tablist").prop("accessibilityLabel", p.label).style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
			keyReceiver(h, "strip-keys", (physical) => {
				const key = inlineKey(physical, readingDirection(h.reads))
				if (key === "+") return Msg.New()
				if (!current) return
				const id = current.id
				if (key === "Delete" || key === "Backspace") return Msg.Close({ id })
				if (key === "PageUp" || key === "PageDown") return Msg.Move({ id, index: index + (key === "PageUp" ? -1 : 1) })
				const next = key === "Home" ? 0 : key === "End" ? p.tabs.length - 1 : key === "ArrowLeft" ? index - 1 : key === "ArrowRight" ? index + 1 : undefined
				const tab = next === undefined ? undefined : p.tabs[(next + p.tabs.length) % p.tabs.length]
				return tab && Msg.Pick({ id: tab.id })
			}, (inside) => Msg.Focus({ inside })),
			p.tabs.map(({ id, label, title, dirty, closable }) => {
				const selected = id === p.current
				return h.view.key(id).style({ flexDirection: "row", maxWidth: "100%", backgroundColor: selected ? theme.color.selected : theme.color.panel })
					.on("pointerEnter", Msg.Hover({ id })).on("pointerLeave", Msg.Hover({ id: null })).children(
						DesktopButton(h, { label: dirty ? `${label} •` : label, accessibilityLabel: (title ?? label) + (dirty ? t(h, "tabStrip.edited") : ""),
							testID: `tab-${id}`, onPress: Msg.Pick({ id }), emphasis: "ghost", hovered: model.hovered === id }, { selected })
							.prop("role", "tab").style({ flexShrink: 1, ...(model.focused && selected ? { borderWidth: 1, borderColor: theme.color.accent } : {}) })
							.on("pointerUp", ({ button }) => button === 1 ? Msg.Close({ id }) : undefined),
						closable !== false && DesktopButton(h, { label: "×", emphasis: "ghost", accessibilityLabel: t(h, "tabStrip.closeLabel", { label }), onPress: Msg.Close({ id }) }),
					)
			}),
			p.addLabel !== undefined && DesktopButton(h, { label: "+", accessibilityLabel: p.addLabel, onPress: Msg.New() }),
		)
	},
})
