import type * as Native from "@effect/ui-native/Native"
import { snoozeChoices, type SnoozeOptions } from "../../SnoozePicker.core.ts"
import { themeOf } from "../Theme.ts"
import { Choices } from "./Choices.ts"

export const DesktopSnoozePicker = <M>(h: Native.H<M>, options: SnoozeOptions<M> & { readonly id: string; readonly autoFocus?: boolean; readonly onClose?: M }) => {
	const theme = themeOf(h)
	const { rows, pick, label, placeholder, error } = snoozeChoices(h, options)
	return h.view.style({ gap: theme.space.xs }).children(
		options.subject !== undefined && h.text.prop("role", "heading").style({ ...theme.type.control, color: theme.color.fg }).children(options.subject),
		Choices(h, { props: { id: options.id, label, placeholder, open: true, autoFocus: options.autoFocus, text: options.text, selected: [], empty: error ?? label,
			typed: rows.find((row) => row.until === pick)?.key ?? null,
			items: rows.map((row) => ({ value: row.key, label: row.label, description: row.when })) },
			onEmit: { Open: () => undefined, Close: () => options.onClose, Change: ({ text }) => options.onText(text), Choose: ({ value }) => {
				const row = rows.find((item) => item.key === value)
				return row && options.onChange(row.until)
			} } }),
		error !== undefined && rows.length > 0 && h.text.prop("role", "status").style({ ...theme.type.meta, color: theme.color.muted }).children(error),
	)
}
