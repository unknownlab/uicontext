import type { OpenTui } from "@effect/ui-opentui"
import { levelTags, type LogIndex, logTime, logWindow } from "../LogViewer.core.ts"
import { tone } from "./tone.ts"

export { logIndex, moveLog, type LogLine, type LogLevel } from "../LogViewer.core.ts"

export interface LogViewerOptions<M> {
	readonly index: LogIndex
	/** null follows new lines. Pass this pane's keys to moveLog with the same height. */
	readonly cursor: string | null
	readonly width: number
	readonly height: number
	readonly empty: string
	readonly timeZone?: string | undefined
	readonly locale?: string | undefined
	readonly onSelect?: ((id: string) => M) | undefined
}

/** A bounded pane, not a global key listener. Keep the original multiline message in the index
 * for inspection; a stack trace or a control character must not consume the next row. */
export const LogViewer = <M>(h: OpenTui.H<M>, options: LogViewerOptions<M>) => {
	const { index, cursor, height, width } = options
	const { rows, start, at } = logWindow(index, cursor, height)
	return h.box.style({ width, height, flexDirection: "column", overflow: "hidden" }).children(
		!rows.length && h.text.style({ fg: tone.muted, truncate: true, wrapMode: "none" }).children(options.empty),
		...rows.map((line, i) => {
			const active = cursor !== null && start + i === at
			const fg = active ? tone.selectedFg : line.level === "error" ? tone.danger : line.level === "warn" ? tone.warning : line.level === "debug" ? tone.muted : tone.fg
			const clock = width >= 60 ? `${logTime(line.time, options.timeZone, options.locale)} ` : ""
			const source = width >= 36 && line.source ? `${line.source} ` : ""
			const text = `${clock}${levelTags[line.level]} ${source}${line.message}`.replace(/\r?\n/gu, " ↵ ").replace(/\p{Cc}/gu, " ")
			const row = h.box.key(line.id).style({ height: 1, ...(active ? { backgroundColor: tone.accent } : {}) }).children(
				h.text.style({ fg, wrapMode: "none", truncate: true, maxWidth: width }).children(text))
			return options.onSelect ? row.on("mousedown", ({ button }) => button === 0 ? options.onSelect?.(line.id) : undefined) : row
		}),
	)
}
