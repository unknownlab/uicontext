import { Schema } from "effect"

export const LogLevel = /* @__PURE__ */ Schema.Literals(["debug", "info", "warn", "error"])
export type LogLevel = typeof LogLevel.Type

export const LogLine = /* @__PURE__ */ Schema.Struct({
	id: Schema.String,
	/** When it was written, ISO: "2026-12-05T09:14:03.218Z". */
	time: Schema.String,
	level: LogLevel,
	/** What wrote it: "api", "worker-2", "build". */
	source: Schema.optional(Schema.String),
	/** The line itself. Newlines inside it (a stack trace) are kept. */
	message: Schema.String,
})
export type LogLine = typeof LogLine.Type

export const levels: ReadonlyArray<LogLevel> = ["error", "warn", "info", "debug"]
export const levelTags: Record<LogLevel, string> = { error: "ERR", warn: "WRN", info: "INF", debug: "DBG" }

/** The lines that pass the levels and the filter, in order. */
export const filterLog = (lines: ReadonlyArray<LogLine>, shown: ReadonlyArray<LogLevel>, query: string): ReadonlyArray<LogLine> => {
	const q = query.trim().toLowerCase()
	const on = new Set(shown)
	return lines.filter((line) => on.has(line.level) && (q === "" || line.message.toLowerCase().includes(q) || (line.source ?? "").toLowerCase().includes(q)))
}

/** How many lines each level holds. */
export const levelCounts = (lines: ReadonlyArray<LogLine>): Record<LogLevel, number> => {
	const counts: Record<LogLevel, number> = { error: 0, warn: 0, info: 0, debug: 0 }
	for (const line of lines) counts[line.level]++
	return counts
}

const clocks = new Map<string, Intl.DateTimeFormat>()
/** "09:14:03.218": a line's time of day, in the zone given. */
export const logTime = (iso: string, timeZone?: string, locale?: string): string => {
	const key = `${timeZone ?? ""}|${locale ?? ""}`
	let clock = clocks.get(key)
	if (clock === undefined) {
		clock = new Intl.DateTimeFormat(locale ?? "en-GB", { ...(timeZone === undefined ? {} : { timeZone }), hour: "2-digit", minute: "2-digit", second: "2-digit", fractionalSecondDigits: 3, hourCycle: "h23" })
		clocks.set(key, clock)
	}
	const ms = Date.parse(iso)
	return Number.isNaN(ms) ? iso : clock.format(ms)
}

/** Index once per immutable feed and filter, not on every keystroke moving through the results. */
export const logIndex = (lines: ReadonlyArray<LogLine>, shown: ReadonlyArray<LogLevel> = levels, query = "") => {
	const matches = filterLog(lines, shown, query)
	return { matches, positions: new Map(matches.map((line, i) => [line.id, i])), counts: levelCounts(lines) }
}
export type LogIndex = ReturnType<typeof logIndex>

/** null follows the tail. A paused reader whose line aged out resumes at the oldest retained match. */
export const logWindow = (index: LogIndex, cursor: string | null, height: number) => {
	const size = Math.max(1, Math.floor(height))
	const at = cursor === null ? index.matches.length - 1 : index.positions.get(cursor) ?? 0
	const start = Math.max(0, Math.min(at - Math.floor(size / 2), index.matches.length - size))
	return { at, start, rows: index.matches.slice(start, start + size) }
}

/** Route navigation from the owner's focused pane. End is the explicit request to follow again. */
export const moveLog = (index: LogIndex, cursor: string | null, key: string, height: number) => {
	const last = index.matches.length - 1
	const at = cursor === null ? last : index.positions.get(cursor) ?? 0
	const page = Math.max(1, Math.floor(height))
	if (key === "end") return null
	if (key === "home") return index.matches[0]?.id ?? cursor
	const by = key === "up" ? -1 : key === "down" ? 1 : key === "pageup" ? -page : key === "pagedown" ? page : 0
	if (!by || (cursor === null && by > 0)) return cursor
	return index.matches[Math.max(0, Math.min(last, at + by))]?.id ?? cursor
}
