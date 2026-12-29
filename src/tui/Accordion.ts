import type { OpenTui } from "@effect/ui-opentui"
import { type AccordionItemData, sections } from "../Accordion.core.ts"
import { actionRow, type Cursor } from "./Actions.ts"
import { windowAround } from "./tone.ts"

export const accordionItems = <M, I extends AccordionItemData>(options: Parameters<typeof sections<M, I>>[0]) => ({
	items: sections(options).map((section, y) => ({ ...section, id: section.item.value, x: 0, y, disabled: !!section.item.disabled, activate: section.toggle })),
})

/** Window the headers, not the content. The owner supplies bounded panels in short panes. */
export const Accordion = <M, I extends AccordionItemData, R = never>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof accordionItems<M, I>>,
	visible: number, panel: (item: I) => OpenTui.NoTextInput<M, R>) => {
	const index = list.items.findIndex((item) => item.id === at.focus.last[at.block])
	const { start, end } = windowAround(list.items.length, Math.max(0, index), Math.max(1, visible))
	return h.box.style({ flexDirection: "column", minWidth: 0 }).children(list.items.slice(start, end).map((item) =>
		h.box.key(item.id).style({ flexDirection: "column", minWidth: 0 }).children(actionRow(h, at, item, item.label), item.expanded && panel(item.item))))
}
