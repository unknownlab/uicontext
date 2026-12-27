import type * as Native from "@effect/ui-native/Native"
import { formatCount } from "../domain/Format.ts"
import { labels, localeRead } from "../locale/labels.ts"
import { repeatingFieldsLabels } from "../locale/en/repeatingFields.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

const { t } = labels(repeatingFieldsLabels)
export interface RepeatingFieldsOptions<M, Row extends { readonly id: string }, R = never> {
	readonly id: string
	readonly legend: string
	readonly description?: string | undefined
	readonly rows: ReadonlyArray<Row>
	readonly noun: string
	readonly min?: number | undefined
	readonly max?: number | undefined
	readonly row: (row: Row, index: number) => Native.NoTextInput<M, R>
	readonly onAdd: M
	readonly onRemove: (id: string) => M
	readonly onMove?: ((id: string, to: number) => M) | undefined
	readonly footer?: Native.NoTextInput<M, R> | undefined
	/** Locks structural changes. Set disabled on the supplied fields separately. */
	readonly disabled?: boolean | undefined
}

/** Each card owns its fields by row ID, not position. A move is a request to the caller, never
 * a local reorder. The explicit actions work with VoiceOver and do not compete with scrolling. */
export const RepeatingFields = <M, Row extends { readonly id: string }, R = never>(h: Native.H<M>, options: RepeatingFieldsOptions<M, Row, R>) => {
	const theme = themeOf(h)
	const { id, noun, rows, min = 0, max, disabled, onMove } = options
	const count = rows.length
	const full = max !== undefined && count >= max
	const locale = localeRead(h)?.locale
	const status = max === undefined ? formatCount(count, noun, undefined, locale) : t(h, "repeatingFields.countOfMax", { count, max })
	return h.view.prop("testID", id).style({ gap: theme.space.md }).children(
		h.text.prop("role", "heading").style({ ...theme.type.section, color: theme.color.fg }).children(options.legend),
		options.description !== undefined && h.text.style({ ...theme.type.body, color: theme.color.muted }).children(options.description),
		h.text.prop("accessibilityLiveRegion", "polite").style({ ...theme.type.meta, color: theme.color.muted }).children(status),
		rows.map((row, i) => {
			const position = `${noun} ${i + 1}`
			const move = (to: number) => {
				const allowed = !disabled && to >= 0 && to < count
				const up = to < i
				return Button(h, { label: up ? "↑" : "↓", accessibilityLabel: `Move ${position} ${up ? "up" : "down"}`,
					onPress: allowed ? onMove?.(row.id, to) : undefined, disabled: !allowed, size: "sm" })
			}
			return h.view.key(row.id).prop("testID", `${id}-${row.id}`).style({ gap: theme.space.md, padding: theme.space.md, backgroundColor: theme.color.panel,
				borderColor: theme.color.line, borderWidth: theme.stroke.hairline, borderRadius: theme.corner.card }).children(
				options.row(row, i),
				h.view.style({ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: theme.space.sm }).children(
					onMove !== undefined && count > 1 && [move(i - 1), move(i + 1)],
					Button(h, { label: t(h, "repeatingFields.removePosition", { position }), size: "sm", tone: "danger", emphasis: "ghost",
						disabled: disabled || count <= min, onPress: options.onRemove(row.id) }),
				),
			)
		}),
		Button(h, { label: t(h, "repeatingFields.addNoun", { noun }), onPress: options.onAdd, disabled: disabled || full }),
		options.footer,
	)
}
