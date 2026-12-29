/** How the number reads, as `Intl.NumberFormat` options. */
export interface Format {
	readonly localeMatcher?: "lookup" | "best fit" | undefined
	readonly numberingSystem?: string | undefined
	readonly style?: "decimal" | "percent" | "currency" | "unit" | undefined
	readonly currency?: string | undefined
	readonly currencyDisplay?: "code" | "symbol" | "narrowSymbol" | "name" | undefined
	readonly currencySign?: "standard" | "accounting" | undefined
	readonly unit?: string | undefined
	readonly unitDisplay?: "short" | "long" | "narrow" | undefined
	readonly notation?: "standard" | "scientific" | "engineering" | "compact" | undefined
	readonly compactDisplay?: "short" | "long" | undefined
	readonly signDisplay?: "auto" | "never" | "always" | "exceptZero" | "negative" | undefined
	readonly useGrouping?: boolean | "always" | "auto" | "min2" | "true" | "false" | undefined
	readonly minimumIntegerDigits?: number | undefined
	readonly minimumFractionDigits?: number | undefined
	readonly maximumFractionDigits?: number | undefined
	readonly minimumSignificantDigits?: number | undefined
	readonly maximumSignificantDigits?: number | undefined
	readonly roundingPriority?: "auto" | "morePrecision" | "lessPrecision" | undefined
	readonly roundingIncrement?: number | undefined
	readonly roundingMode?: "ceil" | "floor" | "expand" | "trunc" | "halfCeil" | "halfFloor" | "halfExpand" | "halfTrunc" | "halfEven" | undefined
	readonly trailingZeroDisplay?: "auto" | "stripIfInteger" | undefined
}

const formats = new Map<string, Intl.NumberFormat>()
const formatter = (locale: string | undefined, format: Format | undefined) => {
	const key = JSON.stringify([locale, format])
	let found = formats.get(key)
	if (found === undefined) formats.set(key, (found = new Intl.NumberFormat(locale, format as unknown as Intl.NumberFormatOptions)))
	return found
}

/** The number in its format, as the field shows it when it isn't being typed in. */
export const formatted = (value: number | null, locale?: string, format?: Format) => (value === null ? "" : formatter(locale, format).format(value))

/** What someone typed as a number in the locale: "1.234,5" in de-DE is 1234.5; a percent is a fraction. */
export const parsed = (text: string, locale?: string, format?: Format): number | null => {
	const parts = formatter(locale, { useGrouping: true }).formatToParts(-12345.6)
	const decimal = parts.find((p) => p.type === "decimal")?.value ?? "."
	const group = parts.find((p) => p.type === "group")?.value ?? ","
	const cleaned = text
		.replaceAll(group === " " || group === " " ? /[\s  ]/gu : group, "")
		.replace(decimal, ".")
		.replace(/[−‒–]/gu, "-")
		.replace(/[^\d.-]/gu, "")
	if (cleaned === "" || cleaned === "-" || cleaned === ".") return null
	const n = Number(cleaned)
	if (!Number.isFinite(n)) return null
	return format?.style === "percent" ? n / 100 : n
}

export const clamp = (n: number, min: number | undefined, max: number | undefined) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n))

/** `value` moved by `by` and held to the range, without float dust: 0.1 + 0.2 is 0.3. */
export const stepped = (value: number | null, by: number, min?: number, max?: number) => {
	const from = value ?? (by > 0 ? (min ?? 0) - by : (max ?? 0) - by)
	const digits = Math.max(decimals(from), decimals(by))
	return clamp(Number((from + by).toFixed(digits)), min, max)
}
const decimals = (n: number) => (Number.isInteger(n) ? 0 : (String(n).split(".")[1]?.length ?? 0))
