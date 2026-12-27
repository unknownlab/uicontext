const DAY = 86_400_000
const dayKeys = new Map<string, Intl.DateTimeFormat>()

/** A Gregorian ISO date independent of the host's default ordering and separators. */
export const dayKey = (iso: string, timeZone?: string): string => {
	const key = timeZone ?? ""
	let format = dayKeys.get(key)
	if (format === undefined) {
		format = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
		dayKeys.set(key, format)
	}
	const parts = format.formatToParts(new Date(iso))
	const get = (kind: "year" | "month" | "day") => parts.find((p) => p.type === kind)?.value ?? ""
	return `${get("year").padStart(4, "0")}-${get("month").padStart(2, "0")}-${get("day").padStart(2, "0")}`
}

export interface DayOptions {
	/** The instant it is now, ISO: days are counted back from its day. */
	readonly now: string
	/** The reader's IANA time zone, such as "Europe/London": it decides which day an instant falls on. */
	readonly timeZone?: string | undefined
	/** Writes weekdays and dates in this language. */
	readonly locale?: string | undefined
}

const labelFor = (iso: string, options: DayOptions, today: string, day: string) => {
	const days = Math.round((Date.parse(today) - Date.parse(day)) / DAY)
	if (days === 0) return "Today"
	if (days === 1) return "Yesterday"
	if (days === -1) return "Tomorrow"
	const zone = options.timeZone === undefined ? {} : { timeZone: options.timeZone }
	if (days > 1 && days < 7) return new Intl.DateTimeFormat(options.locale, { ...zone, weekday: "long" }).format(new Date(iso))
	const sameYear = day.slice(0, 4) === today.slice(0, 4)
	return new Intl.DateTimeFormat(options.locale, { ...zone, day: "numeric", month: "long", ...(sameYear ? {} : { year: "numeric" }) }).format(new Date(iso))
}

export const dayLabel = (iso: string, options: DayOptions): string => labelFor(iso, options, dayKey(options.now, options.timeZone), dayKey(iso, options.timeZone))

/** One pass even when each entry is a different day. Preserve first appearance and item order. */
export const groupByDay = <A>(items: ReadonlyArray<A>, dateOf: (item: A) => string, options: DayOptions): ReadonlyArray<{ readonly key: string; readonly label: string; readonly items: ReadonlyArray<A> }> => {
	if (items.length === 0) return []
	const today = dayKey(options.now, options.timeZone)
	const groups = new Map<string, { key: string; label: string; items: Array<A> }>()
	for (const item of items) {
		const iso = dateOf(item)
		const key = dayKey(iso, options.timeZone)
		const same = groups.get(key)
		if (same) same.items.push(item)
		else groups.set(key, { key, label: labelFor(iso, options, today, key), items: [item] })
	}
	return [...groups.values()]
}
