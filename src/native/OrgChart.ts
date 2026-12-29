import * as Native from "@effect/ui-native/Native"
import { chainTo, matches, OrgChartLogic, OrgChartMessage as Msg, reportsOf, shown } from "../OrgChart.core.ts"
import { labels, localeRead } from "../locale/labels.ts"
import { formatNumber } from "../domain/Format.ts"
import { orgChartLabels } from "../locale/en/orgChart.ts"
import { fileBrowserLabels } from "../locale/en/fileBrowser.ts"
import { Button } from "./Button.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

export { chainTo, OrgChartEvents, OrgChartProps, OrgPerson, reportsOf } from "../OrgChart.core.ts"
const { t } = labels({ ...orgChartLabels, ...fileBrowserLabels })
type Message = typeof Msg.Type
interface Search {
	readonly id: string
	readonly label: string
	readonly value: string
	readonly placeholder: string
	readonly onChange: (value: string) => Message
	readonly onSubmit: Message
	readonly onKey: (key: string) => Message | undefined
}

/** A linear reporting tree with explicit profile and disclosure controls. During search put the
 * active match and its management chain first, rather than scrolling a wide chart sideways. */
export const reportingTree = (button: typeof Button, search: (h: Native.H<Message>, field: Search) => Native.NoTextInput<Message>) => Native.component(OrgChartLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const tree = reportsOf(props.people)
		const open = new Set(model.open)
		const found = matches(props.people, model.query)
		const query = model.query.trim()
		const byId = new Map(props.people.map((person) => [person.id, person]))
		const rows = query ? [...found.slice(model.hit), ...found.slice(0, model.hit)].flatMap((id) => {
			const person = byId.get(id)
			return person ? [{ person, level: 1 }] : []
		}) : shown(tree, open)
		return h.view.style({ gap: theme.space.sm }).children(
			search(h, { id: `${props.id ?? "org"}-search`, label: t(h, "orgChart.searchLabel", { label: props.label }), value: model.query,
				placeholder: t(h, "orgChart.searchPeopleTitlesTeams"), onChange: (text) => Msg.UpdatedQuery({ text }),
				onSubmit: Msg.PressedQueryKey({ key: "Enter", shift: false }), onKey: (key) => key === "Escape" ? Msg.PressedQueryKey({ key, shift: false }) : undefined }),
			!query && h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
				button(h, { label: t(h, "orgChart.openAll"), onPress: Msg.ClickedExpandAll() }), button(h, { label: t(h, "orgChart.closeAll"), onPress: Msg.ClickedCollapseAll() })),
			!rows.length && h.text.prop("role", "status").style({ color: theme.color.muted }).children(t(h, query ? "orgChart.noOneFound" : "orgChart.noPeopleYet")),
			h.scroll.keyboardShouldPersistTaps("handled").prop("role", "list").prop("accessibilityLabel", props.label).style({ maxHeight: 420 }).children(
				rows.map(({ person, level }) => {
					const { id, name, title, team, note } = person
					const count = tree.get(id)?.length ?? 0
					const selected = props.value === id
					const label = person.open ? t(h, "orgChart.openRoleName", { name }) : name
					const path = query ? chainTo(props.people, id).map((parent) => byId.get(parent)?.name).join(" › ") : ""
					return h.view.key(id).style({ paddingStart: Math.max(0, Math.min(5, level - 1)) * theme.space.md, gap: theme.space.xs, paddingVertical: theme.space.sm }).children(
						!!path && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(path),
						button(h, { label, emphasis: selected ? "solid" : "soft", onPress: Msg.ClickedPerson({ id }) }, { selected }),
						h.text.style({ ...theme.type.body, color: theme.color.fg }).children([title, team, note].filter(Boolean).join(" · ")),
						h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs }).children(
							!query && count > 0 && button(h, { label: `${t(h, open.has(id) ? "orgChart.hideReports" : "orgChart.showReports")} · ${formatNumber(count, props.locale ?? localeRead(h)?.locale)}`,
								onPress: Msg.ClickedToggle({ id }), emphasis: "ghost" }, { expanded: open.has(id) }),
							button(h, { label: t(h, "fileBrowser.open"), accessibilityLabel: `${t(h, "fileBrowser.open")} ${label}`, emphasis: "ghost", onPress: Msg.OpenedPerson({ id }) })))
				})),
		)
	},
})

export const OrgChart = reportingTree(Button, (h, field) => TextField(h, { ...field, testID: field.id, autoCorrect: false, hideLabel: true }))
