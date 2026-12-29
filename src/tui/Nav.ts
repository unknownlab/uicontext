import type { OpenTui } from "@effect/ui-opentui"
import { actionRequest, foldingSection, isCurrent, type NavOpened, NavEvents, type NavProps, openItems, openRequest, rowsOf, toggling } from "../Nav.core.ts"
import { labels } from "../locale/labels.ts"
import { navLabels } from "../locale/en/nav.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

const { t } = labels(navLabels)
export const navItems = <M>(props: NavProps, options: {
	readonly opened: NavOpened
	readonly closed: readonly string[]
	readonly query?: string
	readonly onFold: (closed: readonly string[]) => M
	readonly onRequest: (event: typeof NavEvents.Type, opened?: NavOpened) => M
}) => {
	const query = options.query?.trim().toLocaleLowerCase() ?? ""
	const expanded = openItems(props, options.opened)
	const items: Array<Action<M> & { readonly loading?: boolean; readonly attention?: boolean }> = []
	let current: string | undefined
	for (const section of props.sections) {
		const closed = !query && !!section.title && options.closed.includes(section.id)
		const rows = rowsOf(section, query ? section.items.map((item) => item.id) : expanded).filter(({ item }) => item.label.toLocaleLowerCase().includes(query))
		if (query && !rows.length) continue
		if (section.title) items.push({ id: `section:${section.id}`, x: 0, y: items.length, label: `${closed ? "+" : "−"} ${section.title}`,
			disabled: !!query, activate: () => options.onFold(foldingSection(options.closed, section.id)) })
		if (closed) continue
		if (!rows.length && section.empty) items.push({ id: `empty:${section.id}`, x: 0, y: items.length, label: section.empty, disabled: true })
		for (const { item, expandable, level, expanded: open } of rows) {
			const id = item.id
			const prefix = "  ".repeat(Math.max(0, Math.min(5, level - 1)))
			const disclosure = expandable && !query ? toggling(props, options.opened, id) : undefined
			if (disclosure) items.push({ id: `toggle:${id}`, label: `${prefix}${open ? "−" : "+"} ${item.label}`, x: 0, y: items.length,
				activate: () => options.onRequest(disclosure.event, disclosure.change) })
			const event = openRequest(props, id)
			if (!event) continue
			const active = isCurrent(props, item)
			if (active) current = `link:${id}`
			const detail = [item.badge, item.countLabel ?? item.count].filter((x) => x !== undefined).join(" · ")
			items.push({ id: `link:${id}`, x: 0, y: items.length, label: `${prefix}${active ? "✓ " : ""}${item.label}${detail ? ` · ${detail}` : ""}`,
				loading: !!item.loading, attention: !!item.attention, activate: () => options.onRequest(event) })
			for (const action of item.actions ?? []) {
				const request = actionRequest(props, id, action.id)
				items.push({ id: `action:${JSON.stringify([id, action.id])}`, x: 0, y: items.length, disabled: !request,
					label: `${prefix}  ${action.label}${action.disabled ? ` · ${action.disabled}` : ""}`, ...(request ? { activate: () => options.onRequest(request) } : {}) })
			}
		}
		if (section.add && !query) items.push({ id: `add:${section.id}`, x: 0, y: items.length, label: section.add,
			activate: () => options.onRequest(NavEvents.RequestedAdd({ section: section.id })) })
	}
	return { items, current, label: props.label }
}

export const Nav = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof navItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.muted }).children(list.label),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.label + (item.attention ? t(h, "nav.needsYou") : "")
			+ (item.loading ? ` · ${t(h, "nav.loading")}` : "")), visible, list.current))
