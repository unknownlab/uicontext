import type * as Native from "@effect/ui-native/Native"
import { type RowActions, rowLimits, rowWords } from "../forms/RepeatingFields.core.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

export interface RepeatingFieldsOptions<M, Row extends { readonly id: string }, R = never> extends RowActions<M, Row> {
	readonly row: (row: Row, index: number) => Native.NoTextInput<M, R>
	readonly footer?: Native.NoTextInput<M, R> | undefined
}

/** Each card owns its fields by row ID, not position. Disable supplied editors separately. */
export const repeatingFields = (button: typeof Button, compact: boolean) => <M, Row extends { readonly id: string }, R = never>(h: Native.H<M>, options: RepeatingFieldsOptions<M, Row, R>) => {
	const theme = themeOf(h)
	const { id, noun, rows, max, onMove } = options
	const limits = rowLimits(options)
	const words = rowWords(h, noun, limits.count, max)
	const gap = compact ? theme.space.sm : theme.space.md
	return h.view.prop("testID", id).style({ gap }).children(
		h.text.prop("role", "heading").style({ ...theme.type.section, color: theme.color.fg }).children(options.legend),
		options.description !== undefined && h.text.style({ ...theme.type.body, color: theme.color.muted }).children(options.description),
		h.text.prop("accessibilityLiveRegion", "polite").style({ ...theme.type.meta, color: theme.color.muted }).children(words.status),
		rows.map((row, i) => {
			const move = (to: number) => button(h, { label: to < i ? "↑" : "↓", accessibilityLabel: words.move(i, to < i),
				onPress: limits.move(to) ? onMove?.(row.id, to) : undefined, disabled: !limits.move(to), size: "sm" })
			return h.view.key(row.id).prop("testID", `${id}-${row.id}`).style({ gap, padding: gap, backgroundColor: theme.color.panel,
				borderColor: theme.color.line, borderWidth: theme.stroke.hairline, borderRadius: theme.corner.card }).children(
				options.row(row, i),
				h.view.style({ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: theme.space.sm }).children(
					onMove !== undefined && limits.count > 1 && [move(i - 1), move(i + 1)],
					button(h, { label: words.remove(i), size: "sm", tone: "danger", emphasis: "ghost", disabled: !limits.remove, onPress: options.onRemove(row.id) }),
				),
			)
		}),
		button(h, { label: words.add, onPress: options.onAdd, disabled: !limits.add }),
		options.footer,
	)
}

export const RepeatingFields = repeatingFields(Button, false)
