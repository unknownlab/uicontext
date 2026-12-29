import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { TabStripEvents as Msg, TabStripProps, tabRequest } from "../TabStrip.core.ts"
import { labels } from "../locale/labels.ts"
import { localeSource } from "../locale/key.ts"
import { tabStripLabels } from "../locale/en/tabStrip.ts"
import { lineItemsLabels } from "../locale/en/lineItems.ts"
import { Button } from "./Button.ts"
import { themeOf, themeSource } from "./Theme.ts"

export { closeTab, moveTab, TabStripEvents, TabStripProps } from "../TabStrip.core.ts"
const { t } = labels({ ...tabStripLabels, ...lineItemsLabels })

/** A vertical switcher keeps the active tab's actions in reach without dragging. */
export const TabStrip = Native.component({
	name: "TabStrip", props: TabStripProps, events: Msg, message: Msg, model: Schema.Struct({}), reads: { locale: localeSource, theme: themeSource },
}).make({
	init: () => ({}),
	update: ($, message) => tabRequest($.props, message) ? $.emit(message) : $.model,
	view: (h) => {
		const props = h.props
		const theme = themeOf(h)
		return h.view.style({ gap: theme.space.sm }).children(
			h.scroll.prop("role", "list").prop("accessibilityLabel", props.label).style({ maxHeight: 320 }).children(props.tabs.map((tab, i) => {
				const id = tab.id
				const active = props.current === id
				const name = (tab.title ?? tab.label) + (tab.dirty ? t(h, "tabStrip.edited") : "")
				return h.view.key(id).style({ gap: theme.space.xs, paddingVertical: theme.space.xs }).children(
					Button(h, { label: tab.dirty ? `${tab.label} •` : tab.label, accessibilityLabel: name, emphasis: active ? "solid" : "soft", onPress: Msg.RequestedSelect({ id }) }, { selected: active }),
					active && h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
						props.tabs.length > 1 && Button(h, { label: "↑", accessibilityLabel: t(h, "lineItems.moveNameUp", { name }), disabled: i === 0, onPress: Msg.RequestedMove({ id, index: i - 1 }) }),
						props.tabs.length > 1 && Button(h, { label: "↓", accessibilityLabel: t(h, "lineItems.moveNameDown", { name }), disabled: i === props.tabs.length - 1, onPress: Msg.RequestedMove({ id, index: i + 1 }) }),
						tab.closable !== false && Button(h, { label: t(h, "tabStrip.closeLabel", { label: tab.label }), emphasis: "ghost", onPress: Msg.RequestedClose({ id }) })),
				)
			})),
			!!props.addLabel && Button(h, { label: props.addLabel, onPress: Msg.RequestedNew() }),
		)
	},
})
