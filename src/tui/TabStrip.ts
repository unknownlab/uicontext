import type { OpenTui } from "@effect/ui-opentui"
import { TabStripEvents as Msg, type TabStripProps, tabRequest } from "../TabStrip.core.ts"
import { labels } from "../locale/labels.ts"
import { tabStripLabels } from "../locale/en/tabStrip.ts"
import { lineItemsLabels } from "../locale/en/lineItems.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

const { t } = labels({ ...tabStripLabels, ...lineItemsLabels })
export const tabStripItems = <M>(props: TabStripProps, request: (event: typeof Msg.Type) => M) => {
	const items: Array<Action<M> & { readonly event: typeof Msg.Type }> = []
	const add = (id: string, label: string, event: typeof Msg.Type) => {
		if (tabRequest(props, event)) items.push({ id, label, event, x: 0, y: items.length, activate: () => request(event) })
	}
	props.tabs.forEach(({ id, label, dirty }, index) => {
		add(`tab:${id}`, dirty ? `${label} •` : label, Msg.RequestedSelect({ id }))
		if (props.current !== id) return
		add(`up:${id}`, label, Msg.RequestedMove({ id, index: index - 1 }))
		add(`down:${id}`, label, Msg.RequestedMove({ id, index: index + 1 }))
		add(`close:${id}`, label, Msg.RequestedClose({ id }))
	})
	if (props.addLabel) add("new", props.addLabel, Msg.RequestedNew())
	return { items, props }
}

export const TabStrip = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof tabStripItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.muted }).children(list.props.label),
		actionStrip(h, at, list.items, (item) => {
			const { event, label } = item
			const text = event._tag === "RequestedMove" ? t(h, item.id.startsWith("up:") ? "lineItems.moveNameUp" : "lineItems.moveNameDown", { name: label })
				: event._tag === "RequestedClose" ? t(h, "tabStrip.closeLabel", { label })
				: event._tag === "RequestedSelect" && event.id === list.props.current ? t(h, "tabStrip.labelOpen", { label }) : label
			return actionRow(h, at, item, text)
		}, visible, `tab:${list.props.current}`))
