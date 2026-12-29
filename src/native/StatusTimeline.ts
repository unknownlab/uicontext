import type * as Native from "@effect/ui-native/Native"
import { type StatusHistory, timelineRows } from "../StatusTimeline.core.ts"
import { a11yState } from "./AccessibilityState.ts"
import { themeOf } from "./Theme.ts"

export const StatusTimeline = <M>(h: Native.H<M>, options: StatusHistory) => {
	const theme = themeOf(h)
	const dense = options.density === "compact"
	return h.view.prop("role", "list").prop("accessibilityLabel", options.label).style({ gap: dense ? theme.space.xs : theme.space.md }).children(
		timelineRows(h, options).map((row) => h.view.key(row.id).style({ gap: theme.space.xxs }).children(
			h.view.style({ flexDirection: dense ? "row" : "column", flexWrap: "wrap", gap: theme.space.xs }).children(
				h.text.prop("role", row.state === "failed" ? "alert" : row.state === "current" ? "status" : undefined)
					.prop("accessibilityState", a11yState({ busy: row.busy })).style({ ...theme.type.control, flexGrow: 1, flexShrink: 1,
						color: row.state === "failed" ? theme.color.danger : row.state === "upcoming" ? theme.color.muted : theme.color.fg }).children(row.caption),
				!!row.detail && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(row.detail)),
			row.description !== undefined && h.text.style({ ...theme.type.body, color: theme.color.fg }).children(row.description))))
}
