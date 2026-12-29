import type { OpenTui } from "@effect/ui-opentui"
import { favoriteButtonLabels } from "../locale/en/favoriteButton.ts"
import { labels } from "../locale/labels.ts"
import { type Action, type Cursor, actionRow } from "./Actions.ts"

const { t } = labels(favoriteButtonLabels)

export interface FavoriteItem<M> extends Action<M> {
	readonly on: boolean
	readonly onPress: M
}

/** Use the subject as label. Both the star and the action follow the accepted value. */
export const FavoriteButton = <M>(h: OpenTui.H<M>, at: Cursor<M>, item: FavoriteItem<M>) => {
	const name = t(h, item.on ? "favoriteButton.remove" : "favoriteButton.add")
	return actionRow(h, at, item, `${item.on ? "★" : "☆"} ${name}: ${item.label}`)
}
