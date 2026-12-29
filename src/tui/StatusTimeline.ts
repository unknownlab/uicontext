import type { OpenTui } from "@effect/ui-opentui"
import { type StatusHistory, timelineRows } from "../StatusTimeline.core.ts"
import { tone, windowAround } from "./tone.ts"

/** Follow the current or failed event until the owner scrolls to another step. */
export const StatusTimeline = <M>(h: OpenTui.H<M>, options: StatusHistory, visible: number, index?: number) => {
	const rows = timelineRows(h, options)
	const active = rows.findIndex((row) => row.state === "current" || row.state === "failed")
	const at = Math.max(0, Math.min(rows.length - 1, index ?? (active < 0 ? rows.length - 1 : active)))
	const { start, end } = windowAround(rows.length, at, Math.max(1, visible))
	const detail = rows[at]?.description
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.muted }).children(options.label),
		rows.slice(start, end).map((row) => h.text.key(row.id).style({ height: 1, wrapMode: "none", truncate: true,
			fg: row.state === "failed" ? tone.danger : row.state === "upcoming" ? tone.muted : row.state === "current" ? tone.accent : tone.fg })
			.children(row.caption, row.detail ? ` · ${row.detail}` : "")),
		detail !== undefined && h.text.style({ fg: tone.fg }).children(detail))
}
