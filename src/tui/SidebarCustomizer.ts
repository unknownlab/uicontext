import type { OpenTui } from "@effect/ui-opentui"
import { sidebarControls, type SidebarLayout } from "../domain/SidebarLayout.ts"
import type { FrameSection } from "../frame.ts"
import { type LabelOwner, labels } from "../locale/labels.ts"
import { sidebarCustomizerLabels } from "../locale/en/sidebarCustomizer.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

const { t } = labels(sidebarCustomizerLabels)
export const sidebarItems = <M>(h: LabelOwner, sections: readonly FrameSection[], layout: SidebarLayout, onChange: (layout: SidebarLayout) => M) => {
	const items: Action<M>[] = []
	const add = (id: string, label: string, next?: () => SidebarLayout) => items.push({ id, label, x: 0, y: items.length, disabled: !next,
		...(next ? { activate: () => onChange(next()) } : {}) })
	const dot = layout.badge === "dot"
	add("badge", `${t(h, "sidebarCustomizer.countsAs")}: ${t(h, dot ? "sidebarCustomizer.dot" : "sidebarCustomizer.number")}`,
		() => ({ ...layout, badge: dot ? "count" : "dot" }))
	for (const section of sidebarControls(sections, layout)) for (const { link, show, choose, up, down } of section.links) {
		const label = `${section.label ?? t(h, "sidebarCustomizer.top")} · ${link.label}`
		const next = show === "always" ? "badged" : show === "badged" ? "never" : "always"
		add(`show:${link.id}`, `${label}: ${t(h, `sidebarCustomizer.${show}`)} → ${t(h, `sidebarCustomizer.${next}`)}`, () => choose(next))
		add(`up:${link.id}`, t(h, "sidebarCustomizer.moveUp", { label }), up)
		add(`down:${link.id}`, t(h, "sidebarCustomizer.moveDown", { label }), down)
	}
	return { items }
}

export const SidebarCustomizer = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof sidebarItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.muted }).children(t(h, "sidebarCustomizer.title")),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.label), visible))
