import type * as Native from "@effect/ui-native/Native"
import { moreState } from "../../domain/More.ts"
import type { ShowMoreOptions } from "../ShowMore.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

export const DesktopShowMore = <M>(h: Native.H<M>, options: ShowMoreOptions<M>) => {
	const { all, status, loading, label, busyLabel } = moreState(h, options)
	const theme = themeOf(h)
	return h.view.style({ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: theme.space.sm, justifyContent: options.align === "center" ? "center" : "space-between" }).children(
		h.text.prop("role", "status").prop("accessibilityLiveRegion", "polite").style({ ...theme.type.meta, flexShrink: 1, color: theme.color.muted }).children(status),
		!all && DesktopButton(h, { label, disabled: loading, busy: loading, busyLabel, onPress: options.onMore }),
	)
}
