import type { OpenTui } from "@effect/ui-opentui"
import { dateTimeFields, DateTimePickerMessage as Msg, type DateTimePickerProps } from "../DateTimePicker.core.ts"
import { labels, type LabelOwner } from "../locale/labels.ts"
import { datePickerLabels } from "../locale/en/datePicker.ts"
import { type Cursor } from "./Actions.ts"
import { type DateActions, dateItems, DatePicker } from "./DatePicker.ts"
import { timeItems, TimePicker } from "./TimePicker.ts"
import { timeZoneItems, TimeZonePicker } from "./TimeZonePicker.ts"
import { tone } from "./tone.ts"

const { t } = labels(datePickerLabels)
export const dateTimeItems = <M>(h: LabelOwner, props: DateTimePickerProps, model: Parameters<typeof dateTimeFields>[2],
	actions: Omit<DateActions<M>, "onChange"> & { readonly time: string; readonly query: string; readonly onTime: (value: string) => M;
		readonly onQuery: (query: string) => M; readonly send: (msg: typeof Msg.Type) => M }) => {
	const fields = dateTimeFields(h, props, model)
	const date = dateItems(h, fields.date, { ...actions, onChange: (value) => actions.send(Msg.PickedDate({ value })) })
	const time = timeItems({ ...fields.time, draft: actions.time, onDraft: actions.onTime, onChange: (value) => actions.send(Msg.PickedTime({ value })),
		clearLabel: t(h, "datePicker.clear"), empty: "—" })
	const zone = props.zonePicker ? timeZoneItems(fields.zone, { query: actions.query, onQuery: actions.onQuery,
		disabled: fields.zone.disabled, onSelect: (value) => actions.send(Msg.PickedZone({ value })) }) : null
	return { date, time, zone, label: props.label, notes: fields.notes }
}

/** Each column is a focus block. On a narrow terminal the owner can render only the active one. */
export const DateTimePicker = <M>(h: OpenTui.H<M>, cursors: { date: Cursor<M>; time: Cursor<M>; zone: Cursor<M> },
	list: ReturnType<typeof dateTimeItems<M>>, rows: number, active?: "date" | "time" | "zone") =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(h.text.children(list.label),
		h.box.style({ flexDirection: "row", minWidth: 0 }).children(
			(!active || active === "date") && h.box.style({ flexGrow: 1, minWidth: 0 }).children(DatePicker(h, cursors.date, list.date, rows)),
			(!active || active === "time") && h.box.style({ flexGrow: 1, minWidth: 0 }).children(TimePicker(h, cursors.time, list.time, Math.max(1, rows - 4))),
			list.zone && (!active || active === "zone") && h.box.style({ flexGrow: 1, minWidth: 0 }).children(TimeZonePicker(h, cursors.zone, list.zone, Math.max(1, rows - 4)))),
		list.notes.map(({ text, warn }) => h.text.key(text).style({ fg: warn ? tone.warning : tone.muted }).children(text)))
