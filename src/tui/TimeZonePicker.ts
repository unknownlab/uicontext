import type { OpenTui } from "@effect/ui-opentui"
import { localZoneOf, type TimeZonePickerProps, zoneMatches, zoneName } from "../TimeZonePicker.core.ts"
import { timeZonePickerLabels } from "../locale/en/timeZonePicker.ts"
import { labels } from "../locale/labels.ts"
import type { Cursor } from "./Actions.ts"
import { type SearchActions, searchItems, SearchList } from "./SearchList.ts"
import { tone } from "./tone.ts"

const { t } = labels(timeZonePickerLabels)
export const timeZoneItems = <M>(props: TimeZonePickerProps, actions: SearchActions<M>) => {
	const local = localZoneOf(props)
	const items = zoneMatches(props, actions.query).map((zone) => ({ value: zone.zone, label: zoneName(zone), detail: zone.zone }))
	return { ...searchItems({ label: `${props.label}: ${props.value}`, selected: props.value, filter: "none", items },
		{ ...actions, disabled: props.disabled }), local, description: props.description }
}

export const TimeZonePicker = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof timeZoneItems<M>>, visible: number) => {
	const rows = list.rows.map((row) => row.id !== `result:${list.local}` ? row : { ...row, label: `${row.label} · ${t(h, "timeZonePicker.yourTimeZone")}` })
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		SearchList(h, at, { ...list, rows, field: { ...list.field, placeholder: t(h, "timeZonePicker.cityZoneOrOffset") },
			props: { ...list.props, empty: t(h, "timeZonePicker.noTimeZoneMatches", { query: list.field.value }) } }, visible),
		list.description !== undefined && h.text.style({ fg: tone.muted }).children(list.description),
	)
}
