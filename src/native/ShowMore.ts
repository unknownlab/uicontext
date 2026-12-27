import type * as Native from "@effect/ui-native/Native"
import { moreState, type MoreOptions } from "../domain/More.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

export interface ShowMoreOptions<M> extends MoreOptions<M> {
	readonly align?: "split" | "center" | undefined
}

export const ShowMore = <M>(h: Native.H<M>, options: ShowMoreOptions<M>) => {
	const { all, status, loading, label, busyLabel } = moreState(h, options)
	const theme = themeOf(h)
	return h.view.style({ flexDirection: options.align === "center" ? "column" : "row", alignItems: "center", flexWrap: "wrap", gap: theme.space.sm, justifyContent: "space-between" }).children(
		h.text.prop("role", "status").prop("accessibilityLiveRegion", "polite").style({ ...theme.type.meta, flexShrink: 1, color: theme.color.muted }).children(status),
		!all && Button(h, { label, busy: loading, busyLabel, onPress: options.onMore }),
	)
}
