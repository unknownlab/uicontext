import type { Html } from "effect/ui/html"
import { LogViewer, type LogLine } from "../../../../src/LogViewer.ts"

// In a terminal, install log-viewer-tui. Build logIndex(lines, levels, query) on feed or
// filter changes. Pass the pane's width, height, index, empty text and cursor to LogViewer.
// Route focused navigation through moveLog(index, cursor, key, height); null follows the tail.
export const BuildLog = <M>(h: Html.H<M>, lines: ReadonlyArray<LogLine>, running: boolean) =>
	LogViewer(h, { props: { label: "Build log", lines, live: running } })
