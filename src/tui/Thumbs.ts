import type { OpenTui } from "@effect/ui-opentui"
import { pressThumb, type Thumb } from "../domain/Thumb.ts"
import { thumbsLabels } from "../locale/en/thumbs.ts"
import { labels } from "../locale/labels.ts"
import { type Cursor, type Orientation, actionStrip, position } from "./Actions.ts"
import { Toggle, type ToggleItem } from "./Toggle.ts"

const { t } = labels(thumbsLabels)

export const thumbItems = <M>(options: {
	readonly rating: Thumb | null | undefined
	readonly onRate: (rating: Thumb | null) => M
	readonly disabled?: boolean
	readonly orientation?: Orientation
}) => (["up", "down"] as const).map((id, index) => ({
	id, ...position(index, options.orientation), label: thumbsLabels[id === "up" ? "thumbs.helpful" : "thumbs.notHelpful"],
	pressed: options.rating === id, disabled: !!options.disabled, activate: () => options.onRate(pressThumb(options.rating, id)),
}))

export const Thumbs = <M>(h: OpenTui.H<M>, at: Cursor<M>, items: readonly ToggleItem<M>[]) =>
	actionStrip(h, at, items, (item) => Toggle(h, at, { ...item, label: t(h, item.id === "up" ? "thumbs.helpful" : "thumbs.notHelpful") }))
