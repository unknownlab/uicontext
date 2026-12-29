import type * as Native from "@effect/ui-native/Native"
import { bottomOf, fitColumns, type GridCard, type GridLayout, type GridPlace, layoutOf, readingOrder, sameLayout, stepCard } from "../DashboardGrid.core.ts"
import { labels } from "../locale/labels.ts"
import { dashboardGridLabels } from "../locale/en/dashboardGrid.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

const { t } = labels(dashboardGridLabels)
export interface DashboardOptions<M, R = never> {
	readonly label: string
	readonly cards: readonly (GridCard & { readonly label: string; readonly content: (place: GridPlace) => Native.NoTextInput<M, R> })[]
	readonly layout: GridLayout
	readonly onChange: (layout: GridLayout) => M
	readonly editing?: boolean
	readonly columns?: number
	readonly rowHeight?: number
	/** The host passes the measured pane width, not the full window. */
	readonly width: number
}

/** A narrow reflow is a projection. Never persist its reduced column count as the user's layout. */
export const dashboardGrid = (button: typeof Button, minimum: number) => <M, R = never>(h: Native.H<M>, options: DashboardOptions<M, R>) => {
	const theme = themeOf(h)
	const columns = Math.max(1, Math.floor(options.columns ?? 4))
	const count = Math.max(1, Math.min(columns, Math.floor(options.width / minimum)))
	const saved = layoutOf(options.cards, options.layout, columns)
	const layout = count === columns ? readingOrder(saved) : fitColumns(saved, count)
	const rowHeight = options.rowHeight ?? 152
	const cards = new Map(options.cards.map((card) => [card.id, card]))
	return h.view.prop("role", "group").prop("accessibilityLabel", options.label).children(
		h.view.style({ height: bottomOf(layout) * rowHeight, width: "100%" }).children(layout.map((place) => {
			const card = cards.get(place.id)
			if (!card) return null
			return h.view.key(card.id).prop("role", "group").prop("accessibilityLabel", card.label).style({ position: "absolute",
				start: `${100 * place.column / count}%`, top: place.row * rowHeight, width: `${100 * place.width / count}%`, height: place.height * rowHeight,
				padding: theme.space.xs, overflow: "hidden" }).children(card.content(place))
		})),
		options.editing && (count < columns ? h.text.prop("role", "status").style({ ...theme.type.body, color: theme.color.muted }).children(t(h, "dashboardGrid.narrow"))
			: layout.map((place) => {
				const card = cards.get(place.id)
				if (!card) return null
				const label = card.label
				return h.view.key(`edit:${place.id}`).style({ gap: theme.space.xs, paddingVertical: theme.space.sm }).children(
					h.text.prop("accessibilityLiveRegion", "polite").style({ ...theme.type.control, color: theme.color.fg }).children(
						t(h, "dashboardGrid.place", { label, column: place.column + 1, row: place.row + 1 }), ` · ${place.width}×${place.height}`),
					[false, true].map((sizing) => {
						const action = t(h, sizing ? "dashboardGrid.resize" : "dashboardGrid.move", { label })
						return h.view.key(action).style({ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: theme.space.xs }).children(
							h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(action),
							([["←", -1, 0], ["→", 1, 0], ["↑", 0, -1], ["↓", 0, 1]] as const).map(([sign, x, y]) => {
								const next = stepCard(saved, card, [x, y], sizing, columns)
								const disabled = sameLayout(next, saved)
								return button(h, { label: sign, accessibilityLabel: `${action} ${sign}`, emphasis: "soft", disabled,
									onPress: disabled ? undefined : options.onChange(next) }).key(sign)
							}))
					}))
			})),
	)
}

export const DashboardGrid = dashboardGrid(Button, 176)
